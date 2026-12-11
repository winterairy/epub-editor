import type { Editor } from "@tiptap/core";
import type { Doc } from "../../lib/documents";
import { TabsContent } from "../ui/tabs";
import { CodeEditor } from "./CodeEditor";
import { EditorToolbar } from "./EditorToolbar";
import { ImageViewer } from "./ImageViewer";
import { PreviewPane } from "./PreviewPane";
import { RichEditor } from "./RichEditor";
import type { LinkTargets } from "./LinkDialog";
import type { NoteTools } from "./NoteDialog";

// 활성 파일의 작업 공간: 위쪽 줄, 파일 종류와 모드에 맞는 편집기, 미리보기.
export function EditorArea({ doc, mode, blockedReason, previewOpen, editor, linkTargets, notes, onNotice, resolveImage, onMode, onPreview, onExport, onCodeChange }: {
  doc: Doc;
  mode: "rich" | "code";
  /** 일반 편집을 막은 이유. 있으면 이 파일은 코드 편집 전용이다(AC-04-11, 18). */
  blockedReason: string | null;
  previewOpen: boolean;
  editor: Editor | null;
  /** 링크 대화상자의 "책 안의 페이지"와 위치 목록. */
  linkTargets: LinkTargets;
  notes: NoteTools;
  onNotice: (text: string) => void;
  resolveImage: (src: string) => string | undefined;
  onMode: (mode: "rich" | "code") => void;
  onPreview: () => void;
  onExport: () => void;
  onCodeChange: (id: string, text: string) => void;
}) {
  const rich = mode === "rich" && doc.kind === "html";
  return (
    <TabsContent value={doc.id} forceMount className="document-content" aria-label={`${doc.name} 편집 작업 공간`}>
      <EditorToolbar doc={doc} mode={mode} previewOpen={previewOpen} onMode={onMode} onPreview={onPreview} onExport={onExport} />
      {blockedReason && (
        <p role="status" className="code-only-note">
          <b>코드 편집 전용</b> · {blockedReason} 이 부분을 코드 편집에서 고치면 일반 편집으로 바꿀 수 있습니다.
        </p>
      )}
      <div className="editing-split">
        <section
          className={`editor-area ${rich ? "rich" : ""}`}
          aria-label="편집 작업 공간"
        >
          {doc.kind === "image" ? (
            <ImageViewer doc={doc} />
          ) : rich ? (
            <RichEditor editor={editor} linkTargets={linkTargets} notes={notes} onNotice={onNotice} />
          ) : (
            <CodeEditor
              key={`${doc.id}:${mode}`}
              doc={doc}
              onChange={(text) => onCodeChange(doc.id, text)}
            />
          )}
        </section>
        {previewOpen && <PreviewPane doc={doc} resolveImage={resolveImage} />}
      </div>
    </TabsContent>
  );
}
