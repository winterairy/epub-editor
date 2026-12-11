import { formatXhtml } from "./xhtml/format-xhtml";
import type { Doc } from "./documents";

export type ChangedDoc = Doc & { deleted: boolean };

// 줄 나눔만 다른 책 페이지는 변경으로 보지 않도록 정렬한 내용으로 비교한다.
export const diffText = (doc?: Doc) => (doc?.kind === "html" ? formatXhtml(doc.text) : doc?.text ?? "");

// 기준본(마지막 내보내기)과 비교해 추가·수정·삭제된 항목을 돌려준다.
export function changedDocs(docs: Doc[], base: Record<string, Doc>): ChangedDoc[] {
  return [
    ...docs.filter((doc) => !base[doc.id] || diffText(base[doc.id]) !== diffText(doc) || base[doc.id]?.name !== doc.name).map((doc) => ({ ...doc, deleted: false })),
    ...Object.values(base).filter((doc) => !docs.some((current) => current.id === doc.id)).map((doc) => ({ ...doc, text: "", deleted: true })),
  ];
}
