import type { Activity } from "../components/workbench/ActivityBar";
import { Sidebar } from "../components/sidebar/Sidebar";
import { SIDEBAR_WIDTH, useWorkbench } from "../state/workbench-state";

// 사이드바에 배치 상태를 잇는다. 활동별 내용은 아직 App이 그린다(조각 5에서 이리로 옮긴다).
export function ConnectedSidebar({ children }: { children: (activity: Activity) => React.ReactNode }) {
  const open = useWorkbench((s) => s.sidebarOpen);
  const activity = useWorkbench((s) => s.activity);
  const width = useWorkbench((s) => s.sidebarWidth);
  const closeSidebar = useWorkbench((s) => s.closeSidebar);
  const setSidebarWidth = useWorkbench((s) => s.setSidebarWidth);
  if (!open) return null;
  return (
    <Sidebar
      activity={activity}
      width={width}
      minWidth={SIDEBAR_WIDTH.min}
      maxWidth={SIDEBAR_WIDTH.max}
      onClose={closeSidebar}
      onResize={setSidebarWidth}
    >
      {children(activity)}
    </Sidebar>
  );
}
