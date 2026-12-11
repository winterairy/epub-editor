import { Extension, Mark, Node, mergeAttributes, type AnyExtension } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { CONTAINER_ELEMENTS } from "../../../../shared/rich-support";

// 일반 편집의 스키마(design.md 7.2). 원문의 속성은 모든 노드·마크의 xattrs에 순서대로 통째로 담고, 파일에 쓸 때 그대로 쓴다.

export type XAttrs = [string, string][] | null;
/** 파싱 전에 붙이는 "암시적 문단" 표시. 파일에 쓰지 않는다. */
export const IMPLICIT_ATTR = "data-epub-studio-implicit";
/** 화면의 DOM에 실제로 붙이는 속성. 나머지(style 등)는 값만 들고 있다가 파일에 쓴다. */
const VISIBLE = new Set(["class", "id", "lang", "dir", "title"]);

const NODE_TYPES = ["paragraph", "heading", "bulletList", "orderedList", "listItem", "blockquote", "horizontalRule", "hardBreak", "codeBlock", "container", "image"];
const MARK_TYPES = ["bold", "italic", "underline", "strike", "code", "link", "span", "sup", "sub", "small"];

/** 이미지 src(원문 그대로)를 화면에 보일 주소로 바꾸는 함수. 편집기를 쓰는 쪽이 정한다. */
let imageResolver: (src: string) => string | undefined = () => undefined;
export function setImageResolver(resolver: (src: string) => string | undefined): void {
  imageResolver = resolver;
}

const readAttrs = (element: HTMLElement): XAttrs => {
  const list = Array.from(element.attributes).filter((attr) => attr.name !== IMPLICIT_ATTR).map((attr) => [attr.name, attr.value] as [string, string]);
  return list.length ? list : null;
};
const attrOf = (attrs: XAttrs, name: string) => attrs?.find(([key]) => key === name)?.[1];

const Preserve = Extension.create({
  name: "preserveAttributes",
  addGlobalAttributes() {
    return [
      {
        types: [...NODE_TYPES, ...MARK_TYPES],
        attributes: {
          xattrs: {
            default: null,
            parseHTML: readAttrs,
            renderHTML: (attributes) => Object.fromEntries(((attributes.xattrs as XAttrs) ?? []).filter(([name]) => VISIBLE.has(name))),
          },
        },
      },
      // <b>·<i>로 적혀 있었으면 그대로 쓴다. 서식 버튼이 새로 만드는 것은 strong, em.
      { types: ["bold", "italic"], attributes: { tag: { default: null, parseHTML: (element) => element.tagName.toLowerCase(), renderHTML: () => ({}) } } },
      { types: ["paragraph"], attributes: { implicit: { default: false, parseHTML: (element) => element.hasAttribute(IMPLICIT_ATTR), renderHTML: () => ({}) } } },
      // <pre>에 <code>가 있었는지와 그 속성.
      {
        types: ["codeBlock"],
        attributes: {
          code: {
            default: null,
            parseHTML: (element) => {
              const code = element.firstElementChild?.tagName.toLowerCase() === "code" && element.childNodes.length === 1 ? element.firstElementChild as HTMLElement : null;
              return code ? { xattrs: readAttrs(code) } : null;
            },
            renderHTML: () => ({}),
          },
        },
      },
    ];
  },
});

/** div·section·figure 같은 묶음 요소. 서식 도구로 만들 수는 없다. */
const Container = Node.create({
  name: "container",
  group: "block",
  content: "block*",
  defining: true,
  addAttributes: () => ({ tag: { default: "div", parseHTML: (element) => element.tagName.toLowerCase(), renderHTML: () => ({}) } }),
  parseHTML: () => CONTAINER_ELEMENTS.map((tag) => ({ tag })),
  renderHTML: ({ node, HTMLAttributes }) => [node.attrs.tag as string, mergeAttributes(HTMLAttributes, { "data-container": node.attrs.tag }), 0],
});

/** 이미지. 화면에는 resolver가 준 주소로 보이고, 파일에는 원래 src가 남는다. 바꾸기는 TASK-07. */
const Image = Node.create({
  name: "image",
  group: "inline",
  inline: true,
  atom: true,
  draggable: false,
  parseHTML: () => [{ tag: "img" }],
  renderHTML: ({ node, HTMLAttributes }) => {
    const xattrs = node.attrs.xattrs as XAttrs;
    const src = attrOf(xattrs, "src") ?? "";
    return ["img", mergeAttributes(HTMLAttributes, { src: imageResolver(src) ?? "", alt: attrOf(xattrs, "alt") ?? "" })];
  },
});

// 마크는 글자마다 순서 없는 집합이라 중첩 순서를 스키마 순서로 다시 정한다(7.3). 보존 인라인은 서식 요소의 바깥에 오는 경우가
// 흔하므로 우선순위를 높여 바깥에 쓴다. 원문 순서가 다르면 왕복 검사에서 걸려 그 파일은 코드 편집 전용이 된다.
const simpleMark = (name: string, tag: string) =>
  Mark.create({ name, priority: 101, excludes: "", parseHTML: () => [{ tag }], renderHTML: ({ HTMLAttributes }) => [tag, HTMLAttributes, 0] });

/** 일반 편집기와 판별(화면 없이 왕복)이 함께 쓰는 확장 목록. */
export function richExtensions(): AnyExtension[] {
  return [
    StarterKit.configure({
      trailingNode: false,
      link: { openOnClick: false, autolink: false, linkOnPaste: false },
      heading: { levels: [1, 2, 3, 4, 5, 6] },
    }),
    Preserve,
    Container,
    Image,
    simpleMark("span", "span"),
    simpleMark("sup", "sup"),
    simpleMark("sub", "sub"),
    simpleMark("small", "small"),
  ];
}
