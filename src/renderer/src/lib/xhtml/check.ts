import type { Node as PMNode } from "@tiptap/pm/model";
import { resolveHref } from "../../../../shared/paths";
import { BLOCK_ELEMENTS, isAllowedAttribute, isRichElement } from "../../../../shared/rich-support";
import { scanXml, type XmlToken } from "../../../../shared/xml-scan";
import { joinBody, splitBody, type BodyParts } from "../xhtml-body";
import { bodyToDoc, docToXhtml } from "./rich-doc";

// 일반 편집 가능 여부 판별(F-21, design.md 7.4). 앞 단계가 실패하면 뒤는 하지 않는다.
// 마지막 단계는 실제로 한 번 왕복시켜 비교한다. 그래서 스키마에 빈틈이 있어도 결과는 내용 손실이 아니라 차단이다(7.1의 3).

export type ReasonCode = "XML_ERROR" | "NO_BODY" | "BLOCKED_ELEMENT" | "BLOCKED_ATTRIBUTE" | "BLOCKED_NODE" | "WHITESPACE_CSS" | "ROUNDTRIP_MISMATCH" | "OUTSIDE_SPINE";
export type Reason = { code: ReasonCode; line: number | null; column: number | null; name?: string; path?: string; detail?: string };
export type CssFile = { path: string; text: string };
export type RichCheck =
  | { ok: true; doc: PMNode; parts: BodyParts; /** 편집하지 않았을 때의 직렬화 결과(R0, 7.6). */ baseline: string }
  | { ok: false; reasons: Reason[] };

const fail = (reason: Reason): RichCheck => ({ ok: false, reasons: [reason] });

function position(text: string, offset: number): { line: number; column: number } {
  const before = text.slice(0, offset);
  const line = before.split("\n").length;
  return { line, column: offset - before.lastIndexOf("\n") };
}

export function parseXhtml(text: string): { doc: Document } | { error: Reason } {
  const doc = new DOMParser().parseFromString(text, "application/xhtml+xml");
  const error = doc.getElementsByTagName("parsererror")[0];
  if (!error) return { doc };
  const message = error.textContent ?? "";
  const at = /line (\d+) at column (\d+)/.exec(message);
  const detail = /:\s*(.+?)\s*(?:Below is a rendering|$)/s.exec(message.replace(/^This page contains the following errors:/, ""))?.[1] ?? message;
  return { error: { code: "XML_ERROR", line: at ? Number(at[1]) : null, column: at ? Number(at[2]) : null, detail } };
}

/** 본문 파일의 <head>가 연결한 스타일시트의 프로젝트 기준 경로. */
export function linkedCss(path: string, doc: Document): string[] {
  return Array.from(doc.getElementsByTagName("link"))
    .filter((link) => /(^|\s)stylesheet(\s|$)/i.test(link.getAttribute("rel") ?? ""))
    .map((link) => resolveHref(path, link.getAttribute("href") ?? ""))
    .flatMap((target) => (target.kind === "path" ? [target.path] : []));
}

const PRESERVED_SPACE = /^(pre|pre-wrap|pre-line|break-spaces)\b/;
const PRESERVED_COLLAPSE = /^(preserve|preserve-breaks|break-spaces|preserve-spaces)\b/;
/** 공백의 뜻이나 표시 방식을 바꾸는 선언이면 그 CSS 속성 이름(7.5). */
function whitespaceProperty(style: CSSStyleDeclaration, element: Element): "white-space" | "display" | null {
  const name = element.localName;
  if (name !== "pre" && (PRESERVED_SPACE.test(style.getPropertyValue("white-space")) || PRESERVED_COLLAPSE.test(style.getPropertyValue("white-space-collapse"))))
    return "white-space";
  if (BLOCK_ELEMENTS.has(name) && name !== "body" && style.getPropertyValue("display").startsWith("inline")) return "display";
  return null;
}

function styleRules(sheet: CSSStyleSheet): CSSStyleRule[] {
  const out: CSSStyleRule[] = [];
  const walk = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSStyleRule) out.push(rule);
      if ("cssRules" in rule) walk((rule as CSSGroupingRule).cssRules);
    }
  };
  walk(sheet.cssRules);
  return out;
}

/** CSS 원문에서 규칙의 선택자 위치. base는 source가 whole에서 시작하는 위치. 찾지 못하면 null(R-17). */
function rulePosition(source: string, selector: string, base = 0, whole = source) {
  const at = source.indexOf(selector.split(",")[0].trim());
  return at >= 0 ? position(whole, base + at) : { line: null, column: null };
}

function checkSheet(css: string, body: Element): { property: "white-space" | "display"; selector: string } | "UNREADABLE" | null {
  const sheet = new CSSStyleSheet();
  try {
    sheet.replaceSync(css);
  } catch {
    return "UNREADABLE";
  }
  for (const rule of styleRules(sheet)) {
    let matched: Element[];
    try {
      matched = Array.from(body.querySelectorAll(rule.selectorText));
      if (body.matches(rule.selectorText)) matched.push(body);
    } catch {
      // 해석하지 못하는 선택자(리더 전용 문법 등)는 안전한 쪽으로 막는다.
      if (PRESERVED_SPACE.test(rule.style.getPropertyValue("white-space")) || rule.style.getPropertyValue("display").startsWith("inline"))
        return { property: PRESERVED_SPACE.test(rule.style.getPropertyValue("white-space")) ? "white-space" : "display", selector: rule.selectorText };
      continue;
    }
    for (const element of matched) {
      const property = whitespaceProperty(rule.style, element);
      if (property) return { property, selector: rule.selectorText };
    }
  }
  return null;
}

/** 두 <body>를 요소 이름, 속성 목록과 순서, 글자로 비교한다. 공백은 연속한 것을 하나로 보고 블록 경계의 공백은 무시한다. */
function firstDifference(a: Element, b: Element): Element | null {
  if (a.localName !== b.localName || a.namespaceURI !== b.namespaceURI) return a;
  const attrs = (element: Element) => Array.from(element.attributes).map((attr) => `${attr.name}=${attr.value}`).join("\u0000");
  if (attrs(a) !== attrs(b)) return a;
  const left = children(a);
  const right = children(b);
  for (let index = 0; index < Math.max(left.length, right.length); index++) {
    const x = left[index];
    const y = right[index];
    if (!x || !y) return (x && typeof x !== "string" ? x : null) ?? a;
    if (typeof x === "string" || typeof y === "string") {
      if (x !== y) return a;
      continue;
    }
    const inner = firstDifference(x, y);
    if (inner) return inner;
  }
  return null;
}

function children(element: Element): (Element | string)[] {
  const pre = element.closest("pre") !== null;
  const out: (Element | string)[] = [];
  for (const node of Array.from(element.childNodes)) {
    if (node.nodeType === 1) out.push(node as Element);
    else if (node.nodeType === 3 || node.nodeType === 4) {
      const text = node.nodeValue ?? "";
      if (typeof out.at(-1) === "string") out[out.length - 1] += text;
      else out.push(text);
    }
  }
  if (pre) return out;
  const blockParent = BLOCK_ELEMENTS.has(element.localName);
  return out
    .map((item, index) => {
      if (typeof item !== "string") return item;
      let text = item.replace(/[ \t\r\n]+/g, " ");
      const prev = out[index - 1];
      const next = out[index + 1];
      if ((prev === undefined && blockParent) || (prev !== undefined && typeof prev !== "string" && BLOCK_ELEMENTS.has(prev.localName))) text = text.trimStart();
      if ((next === undefined && blockParent) || (next !== undefined && typeof next !== "string" && BLOCK_ELEMENTS.has(next.localName))) text = text.trimEnd();
      return text;
    })
    .filter((item) => item !== "");
}

type Prepared = {
  text: string; doc: Document; body: Element; parts: BodyParts; cssFiles: CssFile[];
  /** 본문 안의 토큰(원문 위치 포함). */
  inside: XmlToken[];
  /** 본문 안 요소의 여는 태그 위치. */
  startOf: (element: Element) => { line: number | null; column: number | null };
};

/** 판별 1·2단계: XML로 읽고 <body> 경계를 찾는다. 연결 CSS도 모은다. */
function prepare(text: string, path: string, readCss: (path: string) => string | undefined): Prepared | Reason {
  const parsed = parseXhtml(text);
  if ("error" in parsed) return parsed.error;
  const cssFiles: CssFile[] = linkedCss(path, parsed.doc).flatMap((cssPath) => {
    const css = readCss(cssPath);
    return css === undefined ? [] : [{ path: cssPath, text: css }];
  });
  const parts = splitBody(text);
  const body = parsed.doc.getElementsByTagNameNS("http://www.w3.org/1999/xhtml", "body")[0];
  if (!parts || !body) return { code: "NO_BODY", line: null, column: null };
  const scanned = scanXml(text);
  if ("error" in scanned) return { code: "XML_ERROR", line: null, column: null, detail: scanned.error.message };
  const bodyStart = parts.before.length;
  const bodyEnd = bodyStart + parts.inner.length;
  const inside = scanned.tokens.filter((token) => token.start >= bodyStart && token.end <= bodyEnd);
  const starts = inside.filter((token): token is Extract<XmlToken, { type: "start" }> => token.type === "start");
  const elements = Array.from(body.getElementsByTagName("*"));
  const startOf = (element: Element) => {
    const token = starts[elements.indexOf(element)];
    return token ? position(text, token.start) : { line: null, column: null };
  };
  return { text, doc: parsed.doc, body, parts, cssFiles, inside, startOf };
}

/** 판별 4단계: 공백의 뜻을 바꾸는 CSS(연결된 CSS, <head>의 <style>, 요소의 style 속성). */
function whitespaceReason({ text, doc, body, cssFiles, startOf }: Prepared): Reason | null {
  for (const file of cssFiles) {
    const hit = checkSheet(file.text, body);
    if (hit === "UNREADABLE") continue;
    if (hit) return { code: "WHITESPACE_CSS", ...rulePosition(file.text, hit.selector), name: hit.property, detail: "LINKED_CSS", path: file.path };
  }
  for (const style of Array.from(doc.getElementsByTagNameNS("http://www.w3.org/1999/xhtml", "style"))) {
    const hit = checkSheet(style.textContent ?? "", body);
    if (hit && hit !== "UNREADABLE") {
      const at = text.indexOf("<style");
      const found = rulePosition(text.slice(at), hit.selector, at, text);
      return { code: "WHITESPACE_CSS", ...(found.line ? found : at >= 0 ? position(text, at) : found), name: hit.property, detail: "HEAD_STYLE" };
    }
  }
  const probe = document.createElement("div");
  for (const element of Array.from(body.getElementsByTagName("*"))) {
    const value = element.getAttribute("style");
    if (value === null) continue;
    probe.style.cssText = value;
    const property = whitespaceProperty(probe.style, element);
    if (property) return { code: "WHITESPACE_CSS", ...startOf(element), name: property, detail: "STYLE_ATTR" };
  }
  return null;
}

/**
 * 코드 편집의 "문서 정렬"을 할 수 있는지(7.5). XML 오류가 있거나 공백의 뜻을 바꾸는 CSS가 걸리면 그 이유를 돌려준다.
 * 정렬은 <body> 안쪽에만 한다.
 */
export function formatBlockReason(text: string, path = "", readCss: (path: string) => string | undefined = () => undefined): Reason | null {
  const prepared = prepare(text, path, readCss);
  return "code" in prepared ? prepared : whitespaceReason(prepared);
}

/**
 * 본문 파일을 일반 편집으로 열 수 있는지 판별한다. path는 그 파일의 프로젝트 기준 경로(연결 CSS를 찾는 데 씀),
 * readCss는 프로젝트 안 CSS 파일의 지금 내용(편집 중 포함)을 준다. 프로젝트에 없는 CSS는 undefined.
 */
export function checkRichEditable(text: string, path = "", readCss: (path: string) => string | undefined = () => undefined): RichCheck {
  // 1·2. XML로 읽기, <body> 경계
  const prepared = prepare(text, path, readCss);
  if ("code" in prepared) return fail(prepared);
  const { body, parts, inside, startOf } = prepared;
  // 3. 지원 표 대조. 본문 안의 토큰만 본다.
  for (const token of inside) {
    const at = position(text, token.start);
    if (token.type === "comment" || token.type === "cdata" || token.type === "pi")
      return fail({ code: "BLOCKED_NODE", ...at, name: token.type });
    if (token.type !== "start") continue;
    if (!isRichElement(token.name)) return fail({ code: "BLOCKED_ELEMENT", ...at, name: token.name });
    const attr = token.attrs.find((item) => !isAllowedAttribute(token.name, item.name));
    if (attr) return fail({ code: "BLOCKED_ATTRIBUTE", ...at, name: attr.name });
  }
  // 4. 공백의 뜻을 바꾸는 CSS
  const whitespace = whitespaceReason(prepared);
  if (whitespace) return fail(whitespace);
  // 5. 왕복 검사: 일반 편집 문서로 읽고 → 직렬화하고 → 저장될 문서를 다시 읽어 원문과 비교
  let doc: PMNode;
  let baseline: string;
  let rewritten: Document;
  try {
    doc = bodyToDoc(body);
    baseline = docToXhtml(doc);
    const again = parseXhtml(joinBody(parts, baseline));
    if ("error" in again) return fail({ code: "ROUNDTRIP_MISMATCH", line: null, column: null });
    rewritten = again.doc;
  } catch {
    return fail({ code: "ROUNDTRIP_MISMATCH", line: null, column: null });
  }
  const other = rewritten.getElementsByTagNameNS("http://www.w3.org/1999/xhtml", "body")[0];
  const diff = other ? firstDifference(body, other) : body;
  if (diff) {
    // 서식 요소가 span 등을 감싸 순서가 바뀐 경우.
    const nesting = diff.closest("span, a, sup, sub, small, strong, b, em, i, u, s, code") !== null;
    return fail({ code: "ROUNDTRIP_MISMATCH", ...(diff === body ? { line: null, column: null } : startOf(diff)), ...(nesting ? { detail: "INLINE_NESTING" } : {}) });
  }
  return { ok: true, doc, parts, baseline };
}
