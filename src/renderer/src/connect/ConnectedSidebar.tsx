import { Sidebar } from "../components/sidebar/Sidebar";
import { ExplorerPanel } from "../components/sidebar/ExplorerPanel";
import { MediaPanel } from "../components/sidebar/MediaPanel";
import { SearchPanel } from "../components/sidebar/SearchPanel";
import { TemplatesPanel } from "../components/sidebar/TemplatesPanel";
import type { Doc, DocKind } from "../lib/documents";
import type { TrashDoc } from "../lib/workspace-storage";
import { SIDEBAR_WIDTH, useWorkbench } from "../state/workbench-state";

// 사이드바에 배치 상태를 잇고 활동에 맞는 내용을 고른다.
// 책의 내용과 항목 동작은 App이 넘긴다(단위 4에서 project 상태와 item-actions로 바뀐다).
export function ConnectedSidebar({ title, bookId, docs, trash, onAdd, onDuplicate, onDelete, onRestore, onPurge, onSettings, onChooseTemplate }: {
  title: string;
  bookId: string;
  docs: Doc[];
  trash: TrashDoc[];
  onAdd: (kind: DocKind, afterId?: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onRestore: (id: string) => void;
  onPurge: (id?: string) => void;
  onSettings: () => void;
  onChooseTemplate: (template: string) => void;
}) {
  const open = useWorkbench((s) => s.sidebarOpen);
  const activity = useWorkbench((s) => s.activity);
  const width = useWorkbench((s) => s.sidebarWidth);
  const activeId = useWorkbench((s) => s.activeId);
  const searchQuery = useWorkbench((s) => s.searchQuery);
  const closeSidebar = useWorkbench((s) => s.closeSidebar);
  const setSidebarWidth = useWorkbench((s) => s.setSidebarWidth);
  const setSearchQuery = useWorkbench((s) => s.setSearchQuery);
  const openDoc = useWorkbench((s) => s.openDoc);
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
      {activity === "explorer" && (
        <ExplorerPanel title={title} bookId={bookId} docs={docs} trash={trash} activeId={activeId}
          onOpen={openDoc} onAdd={onAdd} onDuplicate={onDuplicate} onDelete={onDelete}
          onRestore={onRestore} onPurge={onPurge} onSettings={onSettings} />
      )}
      {activity === "search" && (
        <SearchPanel query={searchQuery} docs={docs} onQueryChange={setSearchQuery} onOpen={openDoc} />
      )}
      {activity === "media" && (
        <MediaPanel images={docs.filter((doc) => doc.kind === "image")} onAdd={() => onAdd("image")} onOpen={openDoc} />
      )}
      {activity === "templates" && <TemplatesPanel onChoose={onChooseTemplate} />}
    </Sidebar>
  );
}
