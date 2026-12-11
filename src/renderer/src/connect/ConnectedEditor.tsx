import { useEffect } from "react";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { EditorArea } from "../components/editor/EditorArea";
import { FileTabs } from "../components/editor/FileTabs";
import { Tabs } from "../components/ui/tabs";
import { WelcomeScreen } from "../components/workbench/WelcomeScreen";
import { runCommand } from "../commands/dispatch";
import { ensureImage } from "../commands/items";
import type { Doc } from "../lib/documents";
import { joinBody, splitBody } from "../lib/xhtml-body";
import { projectState, useProject } from "../state/project-state";
import { useWorkbench, workbenchState } from "../state/workbench-state";

// 가운데 열(파일 탭, 편집 영역, 하단 패널)에 탭·모드·미리보기 상태와 열린 책의 파일을 잇는다.
// Tiptap 편집기는 앱이 켜져 있는 동안 하나만 살도록 항상 떠 있는 이 컴포넌트가 만든다(design.md 13.7).
// 일반 편집은 본문 파일의 <body> 안쪽만 다루고, 나머지는 글자 그대로 둔다(lib/xhtml-body).
export function ConnectedEditor({ children }: {
  // 하단 패널. 파일 탭의 Tabs 안에 있어야 지금의 배치가 유지된다.
  children: React.ReactNode;
}) {
  const tabIds = useWorkbench((s) => s.tabs);
  const activeId = useWorkbench((s) => s.activeId);
  const mode = useWorkbench((s) => s.mode);
  const previewOpen = useWorkbench((s) => s.previewOpen);
  const setActiveId = useWorkbench((s) => s.setActiveId);
  const closeTab = useWorkbench((s) => s.closeTab);
  const docs = useProject((s) => s.docs);
  // 책이 바뀌거나 복구로 내용이 통째로 바뀌면 같은 경로의 파일이어도 내용을 다시 넣는다.
  const revision = useProject((s) => s.revision);
  const setText = useProject((s) => s.setText);
  const editor = useEditor({
    extensions: [StarterKit],
    content: "",
    editorProps: { attributes: { "aria-label": "본문 편집", role: "textbox" } },
    onUpdate: ({ editor }) => {
      const id = workbenchState.getState().activeId;
      const doc = projectState.getState().docs.find((item) => item.id === id);
      const parts = doc && splitBody(doc.text);
      if (parts) projectState.getState().setText(id, joinBody(parts, editor.getHTML()));
    },
  });
  const active = docs.find((doc) => doc.id === activeId);
  const richDoc = active?.kind === "html" && mode === "rich" ? active : undefined;
  const splittable = richDoc ? splitBody(richDoc.text) !== null : true;
  // 파일이나 모드가 바뀔 때만 편집기에 내용을 넣는다. 입력 중에는 다시 넣지 않는다.
  useEffect(() => {
    const doc = projectState.getState().docs.find((item) => item.id === activeId);
    if (doc?.kind === "html" && mode === "rich" && editor) {
      const parts = splitBody(doc.text);
      if (parts) editor.commands.setContent(parts.inner, { emitUpdate: false });
    }
  }, [activeId, mode, editor, revision]);
  // <body>를 찾지 못한 문서는 일반 편집으로 열지 않는다(코드 편집으로 연다).
  useEffect(() => {
    if (!splittable) {
      workbenchState.getState().setMode("code");
      workbenchState.getState().setNotice("본문(<body>)을 찾지 못해 코드 편집으로 열었습니다.");
    }
  }, [splittable]);
  useEffect(() => {
    if (active?.kind === "image" && !active.imageUrl) void ensureImage(active.id);
  }, [active]);
  const tabs = tabIds.map((id) => docs.find((doc) => doc.id === id)).filter((doc): doc is Doc => Boolean(doc));
  return (
    <Tabs value={activeId} onValueChange={setActiveId} className="main-column">
      <FileTabs tabs={tabs} activeId={activeId} onClose={closeTab} />
      {active ? (
        <EditorArea
          key={revision}
          doc={active}
          mode={splittable ? mode : "code"}
          previewOpen={previewOpen}
          editor={editor}
          onMode={runCommand}
          onPreview={() => runCommand("preview")}
          onExport={() => runCommand("export")}
          onCodeChange={setText}
        />
      ) : (
        <WelcomeScreen onCommand={runCommand} />
      )}
      {children}
    </Tabs>
  );
}
