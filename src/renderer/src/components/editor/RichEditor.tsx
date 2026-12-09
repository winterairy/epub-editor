import { EditorContent } from "@tiptap/react";
import type { Editor } from "@tiptap/core";
import { FormatToolbar } from "./FormatToolbar";

// 일반 편집. 편집기 인스턴스는 받기만 한다(수명은 바깥이 정한다. design.md 13.7).
export function RichEditor({ editor }: { editor: Editor | null }) {
  return (
    <>
      <FormatToolbar editor={editor} />
      <EditorContent editor={editor} />
    </>
  );
}
