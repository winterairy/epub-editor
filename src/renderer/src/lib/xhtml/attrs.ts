import type { Node as PMNode } from "@tiptap/pm/model";
import type { XAttrs } from "./schema";

// 일반 편집에서 요소에 다는 id·class·종류(epub:type). 원문의 속성 목록(xattrs)에서 해당 값만 그 자리에서 바꾼다.

export type ExtraAttrs = { id: string; className: string; epubType: string };
export const EMPTY_EXTRA: ExtraAttrs = { id: "", className: "", epubType: "" };
const NAMES = { id: "id", className: "class", epubType: "epub:type" } as const;

export const getXAttr = (xattrs: XAttrs, name: string) => xattrs?.find(([key]) => key === name)?.[1];

/** name의 값을 바꾼다. 있던 자리를 지키고, 없으면 끝에 더하고, 빈 값이면 지운다. 남는 속성이 없으면 null. */
export function setXAttr(xattrs: XAttrs, name: string, value: string): XAttrs {
  const list = xattrs ?? [];
  const next: [string, string][] = !value
    ? list.filter(([key]) => key !== name)
    : list.some(([key]) => key === name)
      ? list.map(([key, old]) => [key, key === name ? value : old])
      : [...list, [name, value]];
  return next.length ? next : null;
}

export const readExtra = (xattrs: XAttrs): ExtraAttrs => ({
  id: getXAttr(xattrs, "id") ?? "", className: getXAttr(xattrs, "class") ?? "", epubType: getXAttr(xattrs, "epub:type") ?? "",
});

export function writeExtra(xattrs: XAttrs, extra: ExtraAttrs): XAttrs {
  let next = xattrs;
  for (const key of Object.keys(NAMES) as (keyof ExtraAttrs)[]) {
    const value = key === "className" ? extra[key].trim().split(/\s+/).filter(Boolean).join(" ") : extra[key].trim();
    next = setXAttr(next, NAMES[key], value);
  }
  return next;
}

/** XML의 id로 쓸 수 있는 이름(글자나 _로 시작, 글자·숫자·_·-·.). */
export const isValidId = (id: string) => /^[\p{L}_][\p{L}\p{N}_.-]*$/u.test(id);

/** 문서에 이미 있는 id. 노드와 마크 모두 본다. */
export function idsIn(doc: PMNode): Set<string> {
  const ids = new Set<string>();
  const add = (xattrs: XAttrs) => {
    const id = getXAttr(xattrs, "id");
    if (id) ids.add(id);
  };
  doc.descendants((node) => {
    add(node.attrs.xattrs as XAttrs);
    for (const mark of node.marks) add(mark.attrs.xattrs as XAttrs);
  });
  return ids;
}

/** 새 id가 쓸 수 있는지. 지금 그 요소의 id(own)와 같으면 겹친 것으로 보지 않는다. 문제가 있으면 그 이유. */
export function idProblem(doc: PMNode, id: string, own: string): string | null {
  const value = id.trim();
  if (!value || value === own) return null;
  if (!isValidId(value)) return "id는 글자나 _로 시작하고 글자·숫자·_·-·.만 쓸 수 있습니다.";
  if (idsIn(doc).has(value)) return `이 페이지에 이미 있는 id입니다: ${value}`;
  return null;
}
