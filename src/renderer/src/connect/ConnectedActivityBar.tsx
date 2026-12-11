import { ActivityBar } from "../components/workbench/ActivityBar";
import { useWorkbench } from "../state/workbench-state";

// 활동 바에 배치 상태를 잇는다. onSettings는 조각 8에서 commands/의 run으로 바뀐다.
export function ConnectedActivityBar({ onSettings }: { onSettings: () => void }) {
  const activity = useWorkbench((s) => s.activity);
  const sidebarOpen = useWorkbench((s) => s.sidebarOpen);
  const selectActivity = useWorkbench((s) => s.selectActivity);
  return <ActivityBar activity={activity} sidebarOpen={sidebarOpen} onSelect={selectActivity} onSettings={onSettings} />;
}
