import { scanXml, type XmlToken } from "../../../../shared/xml-scan";

// 줄 정렬(design.md 7.5, AC-04-27). 블록 태그 사이와 블록의 양 끝에서만 공백을 넣거나 뺀다.
// 글 안의 공백과 줄바꿈, 태그, 속성, 순서는 바꾸지 않는다. 두 번 돌려도 결과가 같다.
// XML 규칙만 쓴다: />로 끝나면 빈 요소, 아니면 닫는 태그가 있다. 이름은 대소문자를 구분하고 접두사 붙은 요소는 인라인으로 본다.

const BLOCKS = new Set([
  "address", "article", "aside", "blockquote", "body", "dd", "details", "div", "dl", "dt",
  "figcaption", "figure", "footer", "h1", "h2", "h3", "h4", "h5", "h6", "head", "header", "hr",
  "html", "li", "link", "main", "meta", "nav", "ol", "p", "pre", "script", "section", "style",
  "summary", "table", "tbody", "td", "textarea", "tfoot", "th", "thead", "title", "tr", "ul",
]);
/** 안쪽 공백이 뜻을 가지므로 통째로 두는 요소. xml:space="preserve"가 붙은 요소도 같다. */
const RAW = new Set(["pre", "script", "style", "textarea"]);

type Start = Extract<XmlToken, { type: "start" }>;
const isRaw = (token: Start, source: string) =>
  RAW.has(token.name) || token.attrs.some((attr) => attr.name === "xml:space" && source.slice(attr.valueStart, attr.valueEnd) === "preserve");

/** source를 정렬한다. eol은 줄 끝. XML 토큰으로 나눌 수 없으면 원문 그대로 돌려준다. */
export function formatXhtml(source: string, eol = "\n"): string {
  const scanned = scanXml(source);
  if ("error" in scanned) return source;
  const { tokens } = scanned;
  const lines: string[] = [];
  // 열려 있는 블록 요소. written은 여는 태그가 이미 한 줄로 나갔는지.
  const open: { name: string; written: boolean }[] = [];
  let buffer = "";
  const depth = () => open.filter((element) => element.written).length;
  const write = (text: string, level = depth()) => lines.push("  ".repeat(level) + text);
  const flush = () => {
    const text = buffer.trim();
    buffer = "";
    if (text) write(text);
    for (const element of open) element.written = true;
  };
  const addText = (text: string) => {
    if (buffer || text.trim()) buffer += text;
  };
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    const raw = source.slice(token.start, token.end);
    // XML 선언과 DOCTYPE은 따로 한 줄. 주석·CDATA·처리 지시문은 글의 일부로 둔다.
    if (token.type === "doctype" || (token.type === "pi" && raw.startsWith("<?xml") && /^<\?xml\s/.test(raw))) {
      flush();
      write(raw);
    } else if (token.type !== "start" && token.type !== "end") addText(raw);
    else if (!BLOCKS.has(token.name)) addText(raw);
    else if (token.type === "end") {
      const top = open.at(-1);
      const position = open.map((element) => element.name).lastIndexOf(token.name);
      if (top?.name === token.name && !top.written) {
        // 안에 블록이 없는 요소는 여는 태그부터 닫는 태그까지 한 줄에 둔다.
        open.pop();
        write((buffer + raw).trim());
        buffer = "";
      } else if (position < 0) {
        buffer += raw;
        flush();
      } else {
        flush();
        open.length = position;
        write(raw);
      }
    } else {
      flush();
      if (token.selfClosing) write(raw);
      else if (isRaw(token, source)) {
        // 짝이 맞는 닫는 태그까지 원문 그대로.
        let nested = 0;
        let end = index + 1;
        for (; end < tokens.length; end++) {
          const next = tokens[end];
          if (next.type === "start" && next.name === token.name && !next.selfClosing) nested++;
          if (next.type === "end" && next.name === token.name && nested-- === 0) break;
        }
        const last = tokens[Math.min(end, tokens.length - 1)];
        write(source.slice(token.start, last.end));
        index = end;
      } else {
        buffer = raw;
        open.push({ name: token.name, written: false });
      }
    }
  }
  flush();
  return lines.join(eol);
}
