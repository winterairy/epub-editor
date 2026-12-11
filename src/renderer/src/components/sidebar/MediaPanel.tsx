import { PhotoIcon } from "@heroicons/react/24/outline";
import type { Doc } from "../../lib/documents";
import { Button } from "../ui/button";

// 미디어 사이드바: 이미지 추가와 이미지 목록.
export function MediaPanel({ images, onAdd, onOpen }: {
  images: Doc[];
  onAdd: () => void;
  onOpen: (id: string) => void;
}) {
  return (
    <div className="sidebar-note">
      <PhotoIcon className="empty-icon size-10" aria-hidden="true" />
      <h3>책에 장면을 더하세요</h3>
      <p className="muted">
        이미지와 GIF를 추가하고 확인하세요. 로컬에 자동 보관됩니다.
      </p>
      <Button variant="ghost" onClick={onAdd}>
        이미지 추가…
      </Button>
      {images.map((doc) => (
        <Button key={doc.id} variant="ghost" className="tree-file" onClick={() => onOpen(doc.id)}>
          <PhotoIcon className="size-4" aria-hidden="true" /><span className="page-name">{doc.name}</span>
        </Button>
      ))}
    </div>
  );
}
