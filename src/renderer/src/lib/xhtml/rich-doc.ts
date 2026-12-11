import { getSchema } from "@tiptap/core";
import { DOMParser as PMDOMParser, type Mark, type Node as PMNode, type Schema } from "@tiptap/pm/model";
import { BLOCK_ELEMENTS, CONTAINER_ELEMENTS } from "../../../../shared/rich-support";
import { IMPLICIT_ATTR, richExtensions, type XAttrs } from "./schema";

// 본문(<body>)과 일반 편집 문서 사이의 변환(design.md 7.2). 화면에 편집기를 띄우지 않고도 쓴다(판별의 왕복 검사).

export const XHTML_NS = "http://www.w3.org/1999/xhtml";
let cachedSchema: Schema | null = null;
export const richSchema = () => (cachedSchema ??= getSchema(richExtensions()));

/** 블록을 담는 요소. 바로 아래의 글·인라인 요소 묶음을 암시적 문단으로 감싼다. */
const WRAPS = new Set(["body", "li", "blockquote", ...CONTAINER_ELEMENTS]);
const isBlock = (node: ChildNode) => node.nodeType === 1 && BLOCK_ELEMENTS.has((node as Element).localName);

function wrapImplicit(element: Element): void {
  if (WRAPS.has(element.localName)) {
    let run: ChildNode[] = [];
    const flush = (before: ChildNode | null) => {
      if (run.some((node) => node.nodeType === 1 || (node.textContent ?? "").trim() !== "")) {
        const p = element.ownerDocument.createElementNS(XHTML_NS, "p");
        p.setAttribute(IMPLICIT_ATTR, "");
        element.insertBefore(p, before);
        for (const node of run) p.appendChild(node);
      }
      run = [];
    };
    for (const child of Array.from(element.childNodes)) {
      if (isBlock(child)) flush(child);
      else run.push(child);
    }
    flush(null);
  }
  for (const child of Array.from(element.children)) if (child.localName !== "pre") wrapImplicit(child);
}

/** XML로 읽은 <body>를 일반 편집 문서로 바꾼다. 원본 DOM은 건드리지 않는다. */
export function bodyToDoc(body: Element, schema = richSchema()): PMNode {
  const copy = body.cloneNode(true) as Element;
  wrapImplicit(copy);
  return PMDOMParser.fromSchema(schema).parse(copy);
}

// ---- 직렬화: 문서를 XHTML 문자열로 직접 쓴다(getHTML은 HTML이라 쓰지 않음) ----

const escapeText = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/ /g, "&#160;");
const escapeAttr = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;").replace(/ /g, "&#160;");
const attrsText = (attrs: XAttrs) => (attrs ?? []).map(([name, value]) => ` ${name}="${escapeAttr(value)}"`).join("");

function markTag(mark: Mark): string {
  const tag = mark.attrs.tag as string | null;
  switch (mark.type.name) {
    case "bold": return tag ?? "strong";
    case "italic": return tag ?? "em";
    case "underline": return "u";
    case "strike": return "s";
    case "code": return "code";
    case "link": return "a";
    default: return mark.type.name;
  }
}
function markAttrs(mark: Mark): XAttrs {
  const xattrs = mark.attrs.xattrs as XAttrs;
  if (xattrs || mark.type.name !== "link" || !mark.attrs.href) return xattrs;
  return [["href", mark.attrs.href as string]];
}

function inline(parent: PMNode): string {
  let out = "";
  const open: Mark[] = [];
  parent.forEach((child) => {
    let keep = 0;
    while (keep < open.length && keep < child.marks.length && open[keep].eq(child.marks[keep])) keep++;
    while (open.length > keep) out += `</${markTag(open.pop()!)}>`;
    for (const mark of child.marks.slice(keep)) {
      out += `<${markTag(mark)}${attrsText(markAttrs(mark))}>`;
      open.push(mark);
    }
    out += child.isText ? escapeText(child.text ?? "") : node(child);
  });
  while (open.length) out += `</${markTag(open.pop()!)}>`;
  return out;
}

function blocks(parent: PMNode): string {
  let out = "";
  parent.forEach((child, _offset, index) => {
    // 암시적 문단은 태그 없이 쓴다. 편집으로 암시적 문단 둘이 나란히 놓이면 글이 붙지 않게 둘 다 <p>로 쓴다.
    const implicit = (item: PMNode | null) => item?.type.name === "paragraph" && item.attrs.implicit === true;
    if (implicit(child) && !implicit(index > 0 ? parent.child(index - 1) : null) && !implicit(index + 1 < parent.childCount ? parent.child(index + 1) : null))
      out += inline(child);
    else out += node(child);
  });
  return out;
}

function node(item: PMNode): string {
  const attrs = attrsText(item.attrs.xattrs as XAttrs);
  const wrap = (tag: string, inner: string) => `<${tag}${attrs}>${inner}</${tag}>`;
  switch (item.type.name) {
    case "paragraph": return wrap("p", inline(item));
    case "heading": return wrap(`h${item.attrs.level as number}`, inline(item));
    case "bulletList": return wrap("ul", blocks(item));
    case "orderedList": return wrap("ol", blocks(item));
    case "listItem": return wrap("li", blocks(item));
    case "blockquote": return wrap("blockquote", blocks(item));
    case "container": return wrap(item.attrs.tag as string, blocks(item));
    case "horizontalRule": return `<hr${attrs}/>`;
    case "hardBreak": return `<br${attrs}/>`;
    case "image": return `<img${attrs}/>`;
    case "codeBlock": {
      const code = item.attrs.code as { xattrs: XAttrs } | null;
      const text = escapeText(item.textContent);
      return wrap("pre", code ? `<code${attrsText(code.xattrs)}>${text}</code>` : text);
    }
    default: return inline(item);
  }
}

/** 일반 편집 문서를 <body> 안쪽 XHTML로 쓴다(줄 정렬 전). */
export const docToXhtml = (doc: PMNode) => blocks(doc);
