import type { Editor } from "@tiptap/core";
import type { Mark } from "@tiptap/pm/model";
import type { XAttrs } from "./schema";

// 일반 편집의 링크 넣기·고치기·지우기(TASK-03). 원래 있던 <a>의 다른 속성(class, id 등)은 순서까지 그대로 두고 href만 바꾼다.

/** 받는 주소: 웹(http·https), 메일(mailto), 책 안의 상대 경로(#조각 포함). javascript: 같은 다른 스킴은 받지 않는다. */
export function isAllowedHref(href: string): boolean {
  const value = href.trim();
  if (!value || /\s/.test(value)) return false;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(value)?.[1].toLowerCase();
  return scheme === undefined || scheme === "http" || scheme === "https" || scheme === "mailto";
}

/** 선택 위치의 링크. 커서가 링크의 바로 앞이나 뒤에 닿아 있어도 그 링크로 본다(짧은 주석 번호 등을 누르기 쉽게). */
function linkAt(editor: Editor): Mark | null {
  const { $from, empty } = editor.state.selection;
  const isLink = (mark: Mark) => mark.type.name === "link";
  const candidates = empty ? [...$from.marks(), ...($from.nodeBefore?.marks ?? []), ...($from.nodeAfter?.marks ?? [])] : $from.marksAcross(editor.state.selection.$to) ?? [];
  return candidates.find(isLink) ?? null;
}

/** 선택 위치의 링크 주소. 링크 밖이면 null. */
export function currentLinkHref(editor: Editor): string | null {
  const mark = linkAt(editor);
  if (!mark) return null;
  const xattrs = mark.attrs.xattrs as XAttrs;
  return xattrs?.find(([name]) => name === "href")?.[1] ?? (mark.attrs.href as string | null) ?? "";
}

/** href만 바꾼 속성 목록. href가 없던 <a>면 끝에 더한다. */
function withHref(xattrs: XAttrs, href: string): XAttrs {
  if (!xattrs) return null;
  return xattrs.some(([name]) => name === "href")
    ? xattrs.map(([name, value]) => [name, name === "href" ? href : value] as [string, string])
    : [...xattrs, ["href", href]];
}

/**
 * 링크를 건다. 링크 안이면 그 링크 전체의 주소를 바꾸고, 글을 골랐으면 그 글에 걸고,
 * 아무것도 고르지 않았으면 text(없으면 주소)를 넣고 건다.
 */
export function applyLink(editor: Editor, href: string, text?: string): void {
  const chain = editor.chain().focus();
  const existing = linkAt(editor);
  if (existing) {
    const xattrs = existing.attrs.xattrs as XAttrs;
    chain.extendMarkRange("link", existing.attrs).updateAttributes("link", { href, xattrs: withHref(xattrs, href) }).run();
    return;
  }
  if (editor.state.selection.empty) {
    const label = text?.trim() || href;
    chain.insertContent({ type: "text", text: label, marks: [{ type: "link", attrs: { href } }] }).run();
    return;
  }
  chain.setMark("link", { href }).run();
}

/** 선택 위치의 링크를 없앤다. 글은 남는다. */
export function removeLink(editor: Editor): void {
  const existing = linkAt(editor);
  if (existing) editor.chain().focus().extendMarkRange("link", existing.attrs).unsetMark("link").run();
}
