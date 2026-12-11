import { StatusBar } from "../components/workbench/StatusBar";
import { isDirty, useProject } from "../state/project-state";
import { useWorkbench } from "../state/workbench-state";

// 상태바에 안내 문구·편집 모드·활성 파일과 열린 책의 미저장·복구본 상태를 잇는다.
export function ConnectedStatusBar() {
  const notice = useWorkbench((s) => s.notice);
  const mode = useWorkbench((s) => s.mode);
  const activeId = useWorkbench((s) => s.activeId);
  const open = useProject((s) => s.open !== null);
  const dirty = useProject(isDirty);
  const recoveryFailed = useProject((s) => s.recoveryFailed);
  const busy = useProject((s) => s.busy);
  const active = useProject((s) => s.docs.find((doc) => doc.id === activeId));
  return <StatusBar open={open} dirty={dirty} notice={notice} recoveryFailed={recoveryFailed} busy={busy} active={active} mode={mode} />;
}
