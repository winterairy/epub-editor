import { diffLines } from "diff";
import type { Doc } from "../../lib/documents";
import { diffText, type ChangedDoc } from "../../lib/diff-docs";

// 마지막 내보내기(기준본)와 비교한 변경 목록과 줄 비교.
export function ChangesPanel({ hasBaseline, base, changed }: {
  hasBaseline: boolean;
  base: Record<string, Doc>;
  changed: ChangedDoc[];
}) {
  return (
    <>
      <div className="review-header">
        <div>
          <b>
            {hasBaseline ? "마지막 내보내기와 비교" : "첫 내보내기 · 전체 내용 확인"}
          </b>
          <p>
            EPUB와 PDF 중 마지막으로 내보낸 내용과 비교합니다. 비교 기준은
            메모리에만 저장되며, 내보내기는 파일 메뉴나 편집기 위의
            내보내기에서 진행합니다.
          </p>
        </div>
      </div>
      {!changed.length ? (
        <p className="muted">
          마지막 내보내기 이후 변경된 내용이 없습니다.
        </p>
      ) : (
        changed.map((doc) => (
          <details className="diff-file" key={doc.id}>
            <summary>
              {doc.deleted ? "−" : "＋"} {doc.name}{" "}
              <span>
                {doc.deleted ? "삭제" : base[doc.id] === undefined
                  ? "추가"
                  : "수정"}
              </span>
            </summary>
            {doc.kind === "image" ? <p>이미지 {doc.deleted ? "삭제" : base[doc.id] ? "변경" : "추가"}</p> : <pre>
              {diffLines(
                diffText(base[doc.id]),
                diffText(doc),
              ).map((part, index) => (
                <span
                  className={
                    part.added
                      ? "added"
                      : part.removed
                        ? "removed"
                        : ""
                  }
                  key={index}
                >
                  {part.added ? "+ " : part.removed ? "- " : "  "}
                  {part.value}
                </span>
              ))}
            </pre>}
          </details>
        ))
      )}
    </>
  );
}
