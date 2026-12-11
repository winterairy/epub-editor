import type { Editor } from "@tiptap/core";
import type { Mark } from "@tiptap/pm/model";
import { EMPTY_EXTRA, readExtra, writeExtra, type ExtraAttrs } from "./attrs";
import type { XAttrs } from "./schema";

// "속성 달기"(TASK-03): 고른 글이나 문단에 id·class·종류를 단다. 글을 골랐으면 <span>, 커서만 있으면 그 문단(제목 등)에 단다.
// 커서가 <span> 안이나 바로 앞뒤에 있으면 그 <span>을 고친다.

export type AttrTarget = { kind: "span"; mark: Mark | null } | { kind: "block"; name: string; pos: number };

export function attrTarget(editor: Editor): AttrTarget {
  const { $from, $to, empty } = editor.state.selection;
  const marks = empty ? [...$from.marks(), ...($from.nodeBefore?.marks ?? []), ...($from.nodeAfter?.marks ?? [])] : $from.marksAcross($to) ?? [];
  const span = marks.find((mark) => mark.type.name === "span") ?? null;
  if (span || !empty) return { kind: "span", mark: span };
  return { kind: "block", name: $from.parent.type.name, pos: $from.before() };
}

export function currentAttrs(editor: Editor, target: AttrTarget): ExtraAttrs {
  if (target.kind === "span") return target.mark ? readExtra(target.mark.attrs.xattrs as XAttrs) : EMPTY_EXTRA;
  return readExtra(editor.state.doc.nodeAt(target.pos)?.attrs.xattrs as XAttrs);
}

/** 단다. 값을 모두 비우면 지우고, 남는 속성이 없는 <span>은 없앤다(글은 남음). */
export function applyAttrs(editor: Editor, target: AttrTarget, extra: ExtraAttrs): void {
  const chain = editor.chain().focus();
  if (target.kind === "block") {
    const node = editor.state.doc.nodeAt(target.pos);
    if (!node) return;
    // 태그 없이 쓰던 암시적 문단에 속성을 달면 <p>로 쓴다.
    chain.command(({ tr }) => {
      tr.setNodeMarkup(target.pos, undefined, { ...node.attrs, xattrs: writeExtra(node.attrs.xattrs as XAttrs, extra), ...(node.type.name === "paragraph" ? { implicit: false } : {}) });
      return true;
    }).run();
    return;
  }
  const xattrs = writeExtra(target.mark ? (target.mark.attrs.xattrs as XAttrs) : null, extra);
  if (target.mark) {
    const range = chain.extendMarkRange("span", target.mark.attrs);
    (xattrs ? range.updateAttributes("span", { xattrs }) : range.unsetMark("span")).run();
  } else if (xattrs) chain.setMark("span", { xattrs }).run();
}
