import { useEffect, useState } from "react";
import { BottomPanel } from "../components/panel/BottomPanel";
import { ChangesPanel } from "../components/panel/ChangesPanel";
import { HistoryPanel } from "../components/panel/HistoryPanel";
import { ValidationPanel } from "../components/panel/ValidationPanel";
import { changedDocs } from "../lib/diff-docs";
import { useProject } from "../state/project-state";
import { useReviewDemo } from "../state/review-demo-state";
import { PANEL_HEIGHT, useWorkbench } from "../state/workbench-state";

// 창 높이. 패널 높이의 상한 계산에만 쓰므로 이 영역의 지역 상태로 둔다(13.3.2).
function useViewportHeight() {
  const [height, setHeight] = useState(window.innerHeight);
  useEffect(() => {
    const listener = () => setHeight(window.innerHeight);
    window.addEventListener("resize", listener);
    return () => window.removeEventListener("resize", listener);
  }, []);
  return height;
}

// 하단 패널에 배치 상태와 데모 상태를 잇는다.
export function ConnectedBottomPanel() {
  const docs = useProject((s) => s.docs);
  const openDoc = useWorkbench((s) => s.openDoc);
  const firstBody = useProject((s) => s.docs.find((doc) => doc.role === "body")?.id);
  const panel = useWorkbench((s) => s.panel);
  const open = useWorkbench((s) => s.panelOpen);
  const panelHeight = useWorkbench((s) => s.panelHeight);
  const openPanel = useWorkbench((s) => s.openPanel);
  const showPanel = useWorkbench((s) => s.showPanel);
  const setPanelOpen = useWorkbench((s) => s.setPanelOpen);
  const togglePanel = useWorkbench((s) => s.togglePanel);
  const setPanelHeight = useWorkbench((s) => s.setPanelHeight);
  const baseline = useReviewDemo((s) => s.baseline);
  const history = useReviewDemo((s) => s.history);
  const validated = useReviewDemo((s) => s.validated);
  const runValidation = useReviewDemo((s) => s.runValidation);
  const viewportHeight = useViewportHeight();
  const maxHeight = Math.max(PANEL_HEIGHT.min, Math.min(420, viewportHeight - 280));
  const height = Math.min(maxHeight, panelHeight);
  const base = baseline ?? {};
  const changed = changedDocs(docs, base);
  return (
    <BottomPanel
      panel={panel}
      open={open}
      height={height}
      minHeight={PANEL_HEIGHT.min}
      maxHeight={maxHeight}
      changedCount={changed.length}
      onOpen={openPanel}
      onShow={showPanel}
      onCollapse={() => setPanelOpen(false)}
      onToggle={togglePanel}
      onResize={(next) => setPanelHeight(next, maxHeight)}
    >
      {panel === "changes" && <ChangesPanel hasBaseline={Boolean(baseline)} base={base} changed={changed} />}
      {panel === "validation" && <ValidationPanel validated={validated} onRun={runValidation} onOpenSample={() => { if (firstBody) openDoc(firstBody); }} />}
      {panel === "history" && <HistoryPanel history={history} />}
    </BottomPanel>
  );
}
