import { useEffect, useRef } from "react";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { Command } from "../../../shared/commands";
import { EditorArea } from "../components/editor/EditorArea";
import { FileTabs } from "../components/editor/FileTabs";
import { Tabs } from "../components/ui/tabs";
import { WelcomeScreen } from "../components/workbench/WelcomeScreen";
import type { Doc } from "../lib/documents";
import { formatHtml } from "../lib/format-html";
import { useWorkbench, workbenchState } from "../state/workbench-state";

// 가운데 열(파일 탭, 편집 영역, 하단 패널)에 탭·모드·미리보기 상태를 잇는다.
// Tiptap 편집기는 앱이 켜져 있는 동안 하나만 살도록 항상 떠 있는 이 컴포넌트가 만든다(design.md 13.7).
// docs와 글 반영 콜백은 책의 내용을 가진 App이 넘긴다(단위 4에서 project 상태로 바뀐다).
export function ConnectedEditor({ docs, initialText, onTextChange, onNormalize, onCommand, children }: {
  docs: Doc[];
  // 편집기를 처음 만들 때의 내용.
  initialText: string;
  onTextChange: (id: string, text: string) => void;
  onNormalize: (id: string, text: string, wasSaved: boolean) => void;
  onCommand: (command: Command) => void;
  // 하단 패널. 파일 탭의 Tabs 안에 있어야 지금의 배치가 유지된다.
  children: React.ReactNode;
}) {
  const tabIds = useWorkbench((s) => s.tabs);
  const activeId = useWorkbench((s) => s.activeId);
  const mode = useWorkbench((s) => s.mode);
  const previewOpen = useWorkbench((s) => s.previewOpen);
  const setActiveId = useWorkbench((s) => s.setActiveId);
  const closeTab = useWorkbench((s) => s.closeTab);
  const docsRef = useRef(docs);
  docsRef.current = docs;
  const onTextChangeRef = useRef(onTextChange);
  onTextChangeRef.current = onTextChange;
  const editor = useEditor({
    extensions: [StarterKit],
    content: initialText,
    editorProps: { attributes: { "aria-label": "본문 편집", role: "textbox" } },
    onUpdate: ({ editor }) =>
      onTextChangeRef.current(workbenchState.getState().activeId, formatHtml(editor.getHTML())),
  });
  // 파일이나 모드가 바뀔 때만 편집기에 내용을 넣는다. 입력 중에는 다시 넣지 않는다.
  useEffect(() => {
    const doc = docsRef.current.find((doc) => doc.id === activeId);
    if (doc?.kind === "html" && mode === "rich")
      editor?.commands.setContent(doc.text, { emitUpdate: false });
  }, [activeId, mode, editor]);
  const active = docs.find((doc) => doc.id === activeId);
  const tabs = tabIds.map((id) => docs.find((doc) => doc.id === id)!);
  return (
    <Tabs value={activeId} onValueChange={setActiveId} className="main-column">
      <FileTabs tabs={tabs} activeId={activeId} onClose={closeTab} />
      {active ? (
        <EditorArea
          doc={active}
          mode={mode}
          previewOpen={previewOpen}
          editor={editor}
          onMode={onCommand}
          onPreview={() => onCommand("preview")}
          onExport={() => onCommand("export")}
          onCodeChange={onTextChange}
          onNormalize={onNormalize}
        />
      ) : (
        <WelcomeScreen onCommand={onCommand} />
      )}
      {children}
    </Tabs>
  );
}
