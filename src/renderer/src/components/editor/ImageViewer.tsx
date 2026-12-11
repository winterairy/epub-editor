import type { Doc } from "../../lib/documents";

// 이미지 보기.
export function ImageViewer({ doc }: { doc: Doc }) {
  return (
    <div className="image-viewer">
      {doc.imageUrl ? <img src={doc.imageUrl} alt={doc.name} /> : <p className="muted">이미지를 읽는 중…</p>}
      <p>{doc.name}</p>
    </div>
  );
}
