// XML 토큰 스캐너(design.md 2.6, 3.1). 주석·CDATA·처리 지시문·DOCTYPE·따옴표를 구분하고
// 토큰마다 원문에서의 시작·끝 위치를 돌려준다. 문서를 다시 직렬화하지 않고 위치로 자르거나 끼워 넣기 위해 쓴다.
// 엔티티를 펼치지 않는다(DTD의 엔티티 정의를 읽지 않음). Node·DOM API를 쓰지 않는다.

export type XmlAttr = {
  name: string;
  /** 따옴표 안의 원문(엔티티를 풀지 않음). */
  raw: string;
  /** 속성 전체(이름부터 닫는 따옴표까지)의 위치. */
  start: number;
  end: number;
  /** 값(따옴표 안쪽)의 위치. */
  valueStart: number;
  valueEnd: number;
};

export type XmlToken =
  | { type: "text"; start: number; end: number }
  | { type: "start"; name: string; attrs: XmlAttr[]; selfClosing: boolean; start: number; end: number }
  | { type: "end"; name: string; start: number; end: number }
  | { type: "comment" | "cdata" | "pi" | "doctype"; start: number; end: number };

export type XmlScanError = { message: string; at: number };

const NAME = /[A-Za-z_:À-￿][\w.:\-·À-￿]*/y;
const SPACE = /\s*/y;

function readName(source: string, at: number): string | null {
  NAME.lastIndex = at;
  const match = NAME.exec(source);
  return match ? match[0] : null;
}

function skipSpace(source: string, at: number): number {
  SPACE.lastIndex = at;
  SPACE.exec(source);
  return SPACE.lastIndex;
}

/** 문서 전체를 토큰으로 나눈다. 형식이 깨졌으면 처음 만난 오류를 돌려준다(태그 짝은 보지 않음). */
export function scanXml(source: string): { tokens: XmlToken[] } | { error: XmlScanError } {
  const tokens: XmlToken[] = [];
  let at = 0;
  const fail = (message: string, where = at) => ({ error: { message, at: where } });
  while (at < source.length) {
    const lt = source.indexOf("<", at);
    if (lt < 0) {
      tokens.push({ type: "text", start: at, end: source.length });
      break;
    }
    if (lt > at) tokens.push({ type: "text", start: at, end: lt });
    at = lt;
    if (source.startsWith("<!--", at)) {
      const close = source.indexOf("-->", at + 4);
      if (close < 0) return fail("닫히지 않은 주석");
      tokens.push({ type: "comment", start: at, end: close + 3 });
      at = close + 3;
    } else if (source.startsWith("<![CDATA[", at)) {
      const close = source.indexOf("]]>", at + 9);
      if (close < 0) return fail("닫히지 않은 CDATA");
      tokens.push({ type: "cdata", start: at, end: close + 3 });
      at = close + 3;
    } else if (source.startsWith("<?", at)) {
      const close = source.indexOf("?>", at + 2);
      if (close < 0) return fail("닫히지 않은 처리 지시문");
      tokens.push({ type: "pi", start: at, end: close + 2 });
      at = close + 2;
    } else if (source.startsWith("<!DOCTYPE", at) || source.startsWith("<!doctype", at)) {
      // 내부 부분집합([ ... ])과 따옴표 안의 '>'를 건너뛴다.
      let i = at + 9;
      let depth = 0;
      let quote: string | null = null;
      for (; i < source.length; i++) {
        const c = source[i];
        if (quote) {
          if (c === quote) quote = null;
        } else if (c === '"' || c === "'") quote = c;
        else if (c === "[") depth++;
        else if (c === "]") depth--;
        else if (c === ">" && depth <= 0) break;
      }
      if (i >= source.length) return fail("닫히지 않은 DOCTYPE");
      tokens.push({ type: "doctype", start: at, end: i + 1 });
      at = i + 1;
    } else if (source.startsWith("</", at)) {
      const name = readName(source, at + 2);
      if (!name) return fail("닫는 태그의 이름이 없음");
      const after = skipSpace(source, at + 2 + name.length);
      if (source[after] !== ">") return fail("닫는 태그가 '>'로 끝나지 않음", after);
      tokens.push({ type: "end", name, start: at, end: after + 1 });
      at = after + 1;
    } else {
      const name = readName(source, at + 1);
      if (!name) return fail("태그 이름이 없는 '<'");
      let i = at + 1 + name.length;
      const attrs: XmlAttr[] = [];
      let selfClosing = false;
      for (;;) {
        const next = skipSpace(source, i);
        if (source.startsWith("/>", next)) {
          selfClosing = true;
          i = next + 2;
          break;
        }
        if (source[next] === ">") {
          i = next + 1;
          break;
        }
        if (next === i) return fail("속성 앞에 공백이 없음", next);
        const attrName = readName(source, next);
        if (!attrName) return fail("잘못된 속성", next);
        let j = skipSpace(source, next + attrName.length);
        if (source[j] !== "=") return fail("속성에 값이 없음", j);
        j = skipSpace(source, j + 1);
        const quote = source[j];
        if (quote !== '"' && quote !== "'") return fail("속성 값에 따옴표가 없음", j);
        const close = source.indexOf(quote, j + 1);
        if (close < 0) return fail("닫히지 않은 속성 값", j);
        const raw = source.slice(j + 1, close);
        if (raw.includes("<")) return fail("속성 값 안의 '<'", j);
        if (attrs.some((attr) => attr.name === attrName)) return fail("같은 속성이 두 번 나옴", next);
        attrs.push({ name: attrName, raw, start: next, end: close + 1, valueStart: j + 1, valueEnd: close });
        i = close + 1;
      }
      tokens.push({ type: "start", name, attrs, selfClosing, start: at, end: i });
      at = i;
    }
  }
  return { tokens };
}

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** XML 기본 엔티티와 문자 참조를 푼다. 모르는 엔티티는 원문 그대로 둔다. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[A-Za-z][\w.-]*);/g, (whole, body: string) => {
    if (body.startsWith("#x")) return safeCodePoint(parseInt(body.slice(2), 16)) ?? whole;
    if (body.startsWith("#")) return safeCodePoint(parseInt(body.slice(1), 10)) ?? whole;
    return NAMED[body] ?? whole;
  });
}

function safeCodePoint(code: number): string | null {
  return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : null;
}

/** 글을 XML 본문이나 속성 값에 넣을 수 있게 바꾼다. */
export function escapeXml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export type XmlElement = {
  /** 접두사를 포함한 이름(예 `dc:title`). */
  name: string;
  localName: string;
  namespace: string | null;
  /** 접두사를 포함한 이름 → 엔티티를 푼 값. */
  attrs: Map<string, string>;
  /** 여는 태그의 토큰(속성 위치 포함). */
  open: Extract<XmlToken, { type: "start" }>;
  /** 닫는 태그의 토큰. 스스로 닫는 요소면 null. */
  close: Extract<XmlToken, { type: "end" }> | null;
  /** 요소 전체(여는 태그 시작 ~ 닫는 태그 끝)의 위치. */
  start: number;
  end: number;
  children: XmlElement[];
  parent: XmlElement | null;
  /** 자식 요소를 포함해 안쪽의 글(엔티티와 CDATA를 풂). */
  text: () => string;
};

/**
 * 태그 짝과 이름공간까지 확인해 요소 트리를 만든다. 뿌리 요소는 하나여야 하고 그 밖에는 공백·주석·처리 지시문·DOCTYPE만 올 수 있다.
 */
export function parseXml(source: string): { root: XmlElement; tokens: XmlToken[] } | { error: XmlScanError } {
  const scanned = scanXml(source);
  if ("error" in scanned) return scanned;
  const { tokens } = scanned;
  const stack: { element: XmlElement; ns: Map<string, string | null> }[] = [];
  let root: XmlElement | null = null;
  const fail = (message: string, at: number) => ({ error: { message, at } });
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    if (token.type === "start") {
      const parentNs = stack.at(-1)?.ns ?? new Map<string, string | null>([["xml", "http://www.w3.org/XML/1998/namespace"]]);
      const ns = new Map(parentNs);
      const attrs = new Map<string, string>();
      for (const attr of token.attrs) {
        const value = decodeEntities(attr.raw);
        attrs.set(attr.name, value);
        if (attr.name === "xmlns") ns.set("", value || null);
        else if (attr.name.startsWith("xmlns:")) ns.set(attr.name.slice(6), value);
      }
      const colon = token.name.indexOf(":");
      const prefix = colon < 0 ? "" : token.name.slice(0, colon);
      if (prefix && !ns.has(prefix)) return fail(`선언되지 않은 접두사 '${prefix}'`, token.start);
      const parent = stack.at(-1)?.element ?? null;
      if (!parent && root) return fail("뿌리 요소가 둘 이상", token.start);
      const element: XmlElement = {
        name: token.name,
        localName: colon < 0 ? token.name : token.name.slice(colon + 1),
        namespace: ns.get(prefix) ?? null,
        attrs,
        open: token,
        close: null,
        start: token.start,
        end: token.end,
        children: [],
        parent,
        text: () => innerText(source, tokens, element),
      };
      if (parent) parent.children.push(element);
      else root = element;
      if (!token.selfClosing) stack.push({ element, ns });
    } else if (token.type === "end") {
      const top = stack.pop();
      if (!top) return fail(`짝이 없는 닫는 태그 '${token.name}'`, token.start);
      if (top.element.name !== token.name)
        return fail(`'${top.element.name}'를 '${token.name}'로 닫음`, token.start);
      top.element.close = token;
      top.element.end = token.end;
    } else if (token.type === "text" || token.type === "cdata") {
      if (!stack.length && (token.type === "cdata" || source.slice(token.start, token.end).trim()))
        return fail("뿌리 요소 밖의 글", token.start);
    }
  }
  if (stack.length) return fail(`닫히지 않은 요소 '${stack.at(-1)!.element.name}'`, source.length);
  if (!root) return fail("뿌리 요소가 없음", 0);
  return { root, tokens };
}

function innerText(source: string, tokens: XmlToken[], element: XmlElement): string {
  if (!element.close) return "";
  let text = "";
  for (const token of tokens) {
    if (token.start < element.open.end || token.end > element.close.start) continue;
    if (token.type === "text") text += decodeEntities(source.slice(token.start, token.end));
    else if (token.type === "cdata") text += source.slice(token.start + 9, token.end - 3);
  }
  return text;
}

/** 자손 요소 가운데 이름공간과 로컬 이름이 맞는 것을 문서 순서로 모은다. */
export function findAll(element: XmlElement, namespace: string | null, localName: string): XmlElement[] {
  const found: XmlElement[] = [];
  const visit = (node: XmlElement) => {
    for (const child of node.children) {
      if (child.localName === localName && child.namespace === namespace) found.push(child);
      visit(child);
    }
  };
  visit(element);
  return found;
}

/** 바로 아래 자식 가운데 이름이 맞는 첫 요소. */
export function childOf(element: XmlElement, namespace: string | null, localName: string): XmlElement | null {
  return element.children.find((child) => child.localName === localName && child.namespace === namespace) ?? null;
}
