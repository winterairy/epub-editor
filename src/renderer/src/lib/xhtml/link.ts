import type { Editor } from "@tiptap/core";
import type { Mark } from "@tiptap/pm/model";
import { readExtra, setXAttr, writeExtra, type ExtraAttrs } from "./attrs";
import type { XAttrs } from "./schema";

// 일반 편집의 링크 넣기·고치기·지우기(TASK-03). 원래 있던 <a>의 다른 속성은 순서까지 그대로 두고 바꾼 값만 고친다.

export type LinkValues = ExtraAttrs & { href: string };

/** 받는 주소: 웹(http·https), 메일(mailto), 책 안의 상대 경로(#조각 포함). javascript: 같은 다른 스킴은 받지 않는다. */
export function isAllowedHref(href: string): boolean {
  const value = href.trim();
  if (!value || /\s/.test(value)) return false;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(value)?.[1].toLowerCase();
  return scheme === undefined || scheme === "http" || scheme === "https" || scheme === "mailto";
}

/** 선택 위치의 링크. 커서가 링크의 바로 앞이나 뒤에 닿아 있어도 그 링크로 본다(짧은 주석 번호 등을 누르기 쉽게). */
function linkAt(editor: Editor): Mark | null {
  const { $from, $to, empty } = editor.state.selection;
  const candidates = empty ? [...$from.marks(), ...($from.nodeBefore?.marks ?? []), ...($from.nodeAfter?.marks ?? [])] : $from.marksAcross($to) ?? [];
  return candidates.find((mark) => mark.type.name === "link") ?? null;
}

/** 선택 위치의 링크 값. 링크 밖이면 null. */
export function currentLink(editor: Editor): LinkValues | null {
  const mark = linkAt(editor);
  if (!mark) return null;
  const xattrs = mark.attrs.xattrs as XAttrs;
  return { ...readExtra(xattrs), href: xattrs?.find(([name]) => name === "href")?.[1] ?? (mark.attrs.href as string | null) ?? "" };
}

/**
 * 링크를 건다. 링크 안이면 그 링크 전체를 고치고, 글을 골랐으면 그 글에 걸고,
 * 아무것도 고르지 않았으면 text(없으면 주소)를 넣고 건다.
 */
export function applyLink(editor: Editor, values: LinkValues, text?: string): void {
  const chain = editor.chain().focus();
  const existing = linkAt(editor);
  const base: XAttrs = existing ? (existing.attrs.xattrs as XAttrs) : [["href", values.href]];
  const xattrs = writeExtra(setXAttr(base, "href", values.href), values);
  const attrs = { href: values.href, xattrs };
  if (existing) chain.extendMarkRange("link", existing.attrs).updateAttributes("link", attrs).run();
  else if (editor.state.selection.empty)
    chain.insertContent({ type: "text", text: text?.trim() || values.href, marks: [{ type: "link", attrs }] }).run();
  else chain.setMark("link", attrs).run();
}

/** 선택 위치의 링크를 없앤다. 글은 남는다. */
export function removeLink(editor: Editor): void {
  const existing = linkAt(editor);
  if (existing) editor.chain().focus().extendMarkRange("link", existing.attrs).unsetMark("link").run();
}
