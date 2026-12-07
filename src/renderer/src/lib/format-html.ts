// 블록 태그마다 줄을 나누고 들여쓴다. 태그 사이의 공백만 바꾸며 태그와 글자는 원문 그대로 둔다.
const blocks = new Set([
  "address", "article", "aside", "blockquote", "body", "dd", "details", "div", "dl", "dt",
  "figcaption", "figure", "footer", "h1", "h2", "h3", "h4", "h5", "h6", "head", "header", "hr",
  "html", "li", "link", "main", "meta", "nav", "ol", "p", "pre", "script", "section", "style",
  "summary", "table", "tbody", "td", "textarea", "tfoot", "th", "thead", "title", "tr", "ul",
]);
const voids = new Set(["hr", "link", "meta"]);
// 안쪽 공백이 의미를 가지므로 통째로 보존하는 요소.
const raw = new Set(["pre", "script", "style", "textarea"]);
const token = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<[!?][^>]*>|<\/?[a-zA-Z](?:"[^"]*"|'[^']*'|[^'">])*>/g;

export function formatHtml(source: string): string {
  const lines: string[] = [];
  // 열려 있는 블록 요소. written은 여는 태그가 이미 한 줄로 출력되었는지를 뜻한다.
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
  let index = 0;
  for (let match = token.exec(source); match; match = token.exec(source)) {
    addText(source.slice(index, match.index));
    index = token.lastIndex;
    const tag = match[0];
    const name = /^<\/?([a-zA-Z][^\s/>]*)/.exec(tag)?.[1].toLowerCase();
    if (!name) {
      // 주석은 글의 일부로 두고, DOCTYPE과 XML 선언은 별도의 줄로 둔다.
      if (tag.startsWith("<!--")) addText(tag);
      else {
        flush();
        write(tag);
      }
    } else if (!blocks.has(name)) addText(tag);
    else if (tag.startsWith("</")) {
      const top = open[open.length - 1];
      const position = open.map((element) => element.name).lastIndexOf(name);
      if (top?.name === name && !top.written) {
        // 안에 블록이 없는 요소는 여는 태그부터 닫는 태그까지 한 줄에 둔다.
        open.pop();
        write((buffer + tag).trim());
        buffer = "";
      } else if (position < 0) {
        buffer += tag;
        flush();
      } else {
        flush();
        open.length = position;
        write(tag);
      }
    } else {
      flush();
      if (raw.has(name)) {
        const close = new RegExp(`</${name}\\s*>`, "i").exec(source.slice(index));
        const end = close ? index + close.index + close[0].length : source.length;
        write(tag + source.slice(index, end));
        token.lastIndex = index = end;
      } else if (voids.has(name) || tag.endsWith("/>")) write(tag);
      else {
        buffer = tag;
        open.push({ name, written: false });
      }
    }
  }
  addText(source.slice(index));
  flush();
  return lines.join("\n");
}
