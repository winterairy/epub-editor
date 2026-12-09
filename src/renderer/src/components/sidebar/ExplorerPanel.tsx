import type { Doc, DocKind } from "../../lib/documents";
import type { TrashDoc } from "../../lib/workspace-storage";
import { ResourceExplorer } from "../ResourceExplorer";
import { Button } from "../ui/button";

// 책 탐색기 사이드바: 항목 목록과 휴지통, 책 정보 설정 버튼.
export function ExplorerPanel({ title, bookId, docs, trash, activeId, onOpen, onAdd, onDuplicate, onDelete, onRestore, onPurge, onSettings }: {
  title: string;
  bookId: string;
  docs: Doc[];
  trash: TrashDoc[];
  activeId: string;
  onOpen: (id: string) => void;
  onAdd: (kind: DocKind, afterId?: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onRestore: (id: string) => void;
  onPurge: (id?: string) => void;
  onSettings: () => void;
}) {
  return (
    <>
      <ResourceExplorer title={title} bookId={bookId} docs={docs} trash={trash} activeId={activeId}
        onOpen={onOpen} onAdd={onAdd} onDuplicate={onDuplicate} onDelete={onDelete} onRestore={onRestore} onPurge={onPurge} />
      <Button variant="ghost" className="sidebar-action" onClick={onSettings}>
        책 정보 설정
      </Button>
    </>
  );
}
