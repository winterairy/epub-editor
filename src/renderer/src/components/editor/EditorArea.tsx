import type { Editor } from "@tiptap/core";
import type { Doc } from "../../lib/documents";
import { TabsContent } from "../ui/tabs";
import { CodeEditor } from "./CodeEditor";
import { EditorToolbar } from "./EditorToolbar";
import { ImageViewer } from "./ImageViewer";
import { PreviewPane } from "./PreviewPane";
import { RichEditor } from "./RichEditor";

// 활성 파일의 작업 공간: 위쪽 줄, 파일 종류와 모드에 맞는 편집기, 미리보기.
export function EditorArea({ doc, mode, previewOpen, editor, onMode, onPreview, onExport, onCodeChange, onNormalize }: {
  doc: Doc;
  mode: "rich" | "code";
  previewOpen: boolean;
  editor: Editor | null;
  onMode: (mode: "rich" | "code") => void;
  onPreview: () => void;
  onExport: () => void;
  onCodeChange: (id: string, text: string) => void;
  onNormalize: (id: string, text: string, wasSaved: boolean) => void;
}) {
  const rich = mode === "rich" && doc.kind === "html";
  return (
    <TabsContent value={doc.id} forceMount className="document-content" aria-label={`${doc.name} 편집 작업 공간`}>
      <EditorToolbar doc={doc} mode={mode} previewOpen={previewOpen} onMode={onMode} onPreview={onPreview} onExport={onExport} />
      <div className="editing-split">
        <section
          className={`editor-area ${rich ? "rich" : ""}`}
          aria-label="편집 작업 공간"
        >
          {doc.kind === "image" ? (
            <ImageViewer doc={doc} />
          ) : rich ? (
            <RichEditor editor={editor} />
          ) : (
            <CodeEditor
              key={`${doc.id}:${mode}`}
              doc={doc}
              onChange={(text) => onCodeChange(doc.id, text)}
              onNormalize={(text, wasSaved) => onNormalize(doc.id, text, wasSaved)}
            />
          )}
        </section>
        {previewOpen && <PreviewPane doc={doc} />}
      </div>
    </TabsContent>
  );
}
