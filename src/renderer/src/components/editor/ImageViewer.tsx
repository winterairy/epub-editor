import type { Doc } from "../../lib/documents";

// 이미지 보기.
export function ImageViewer({ doc }: { doc: Doc }) {
  return (
    <div className="image-viewer">
      <img src={doc.text} alt={doc.name} />
      <p>{doc.name}</p>
    </div>
  );
}
