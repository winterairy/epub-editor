import DOMPurify from "dompurify";
import type { Doc } from "../../lib/documents";
import { bodyHtml } from "../../lib/xhtml-body";

// 책 미리보기 데모. 정리한 HTML만 보여 주고 사용자 CSS는 적용하지 않는다.
export function PreviewPane({ doc }: { doc: Doc }) {
  return (
    <aside className="preview-pane" aria-label="책 미리보기">
      <div className="preview-heading">
        책 미리보기 <span>본문 데모</span>
      </div>
      <article
        dangerouslySetInnerHTML={{
          __html: DOMPurify.sanitize(
            doc.kind === "html"
              ? bodyHtml(doc.text)
              : "<p>본문 장을 선택하면 미리보기를 표시합니다.</p>",
          ),
        }}
      />
      <p className="preview-note">
        실제 EPUB 페이지 배치와 CSS 적용은 후속 구현
      </p>
    </aside>
  );
}
