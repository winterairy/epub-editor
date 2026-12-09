import { StatusBar } from "../components/workbench/StatusBar";
import type { Doc } from "../lib/documents";
import { useWorkbench } from "../state/workbench-state";

// 상태바에 안내 문구·편집 모드·활성 파일을 잇는다. 미저장·보관 상태는 App이 넘긴다(단위 4에서 project 상태로 바뀐다).
export function ConnectedStatusBar({ docs, dirty, storageFailed, storageSaving }: {
  docs: Doc[];
  dirty: boolean;
  storageFailed: boolean;
  storageSaving: boolean;
}) {
  const notice = useWorkbench((s) => s.notice);
  const mode = useWorkbench((s) => s.mode);
  const activeId = useWorkbench((s) => s.activeId);
  const active = docs.find((doc) => doc.id === activeId);
  return <StatusBar dirty={dirty} notice={notice} storageFailed={storageFailed} storageSaving={storageSaving} active={active} mode={mode} />;
}
