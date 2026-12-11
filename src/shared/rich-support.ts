// 일반 편집 지원 표(F-23, D-13, design.md 7.3). 표본 결과로 등급을 옮기게 되면 이 표만 고친다.

/** 서식 도구로 만들고 바꿀 수 있는 요소. */
export const EDIT_ELEMENTS = new Set([
  "p", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "blockquote", "hr", "br",
  "strong", "b", "em", "i", "u", "s", "code", "pre",
]);
/** 만들 수는 없지만 있어도 일반 편집을 막지 않는 요소. 요소·중첩·속성을 그대로 둔다. */
export const PRESERVE_ELEMENTS = new Set([
  "div", "section", "article", "aside", "header", "footer", "figure", "figcaption",
  "span", "img", "a", "sup", "sub", "small",
]);
/** 블록을 담는 묶음 요소. 편집기에서는 container 노드 하나로 받는다. */
export const CONTAINER_ELEMENTS = ["div", "section", "article", "aside", "header", "footer", "figure", "figcaption"] as const;
/** 블록 요소(줄 정렬과 공백 비교의 경계). */
export const BLOCK_ELEMENTS = new Set([
  "body", "p", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "blockquote", "hr", "pre", ...CONTAINER_ELEMENTS,
]);

const COMMON_ATTRS = new Set(["class", "id", "lang", "xml:lang", "dir", "title", "epub:type", "style", "role"]);
const ELEMENT_ATTRS: Record<string, Set<string>> = {
  a: new Set(["href"]),
  img: new Set(["src", "alt", "width", "height"]),
  ol: new Set(["start"]),
};

/** 일반 편집에서 보존하는 속성인지. */
export function isAllowedAttribute(element: string, name: string): boolean {
  return COMMON_ATTRS.has(name) || /^data-[\w.-]+$/.test(name) || /^aria-[a-z]+$/.test(name) || Boolean(ELEMENT_ATTRS[element]?.has(name));
}

export const isRichElement = (name: string) => EDIT_ELEMENTS.has(name) || PRESERVE_ELEMENTS.has(name);
