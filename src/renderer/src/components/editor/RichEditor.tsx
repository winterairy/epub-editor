import { EditorContent } from "@tiptap/react";
import type { Editor } from "@tiptap/core";
import { FormatToolbar } from "./FormatToolbar";
import type { LinkTargets } from "./LinkDialog";

// 일반 편집. 편집기 인스턴스는 받기만 한다(수명은 바깥이 정한다. design.md 13.7).
export function RichEditor({ editor, linkTargets }: { editor: Editor | null; linkTargets: LinkTargets }) {
  return (
    <>
      <FormatToolbar editor={editor} linkTargets={linkTargets} />
      <EditorContent editor={editor} />
    </>
  );
}
