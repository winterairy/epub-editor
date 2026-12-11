import { EditorContent } from "@tiptap/react";
import type { Editor } from "@tiptap/core";
import { FormatToolbar } from "./FormatToolbar";
import type { LinkTargets } from "./LinkDialog";
import type { NoteTools } from "./NoteDialog";

// 일반 편집. 편집기 인스턴스는 받기만 한다(수명은 바깥이 정한다. design.md 13.7).
export function RichEditor({ editor, linkTargets, notes, onNotice }: { editor: Editor | null; linkTargets: LinkTargets; notes: NoteTools; onNotice: (text: string) => void }) {
  return (
    <>
      <FormatToolbar editor={editor} linkTargets={linkTargets} notes={notes} onNotice={onNotice} />
      <EditorContent editor={editor} />
    </>
  );
}
