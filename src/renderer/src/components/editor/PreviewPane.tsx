import DOMPurify from "dompurify";
import type { Doc } from "../../lib/documents";
import { bodyHtml } from "../../lib/xhtml-body";

// 책 미리보기 데모. 정리한 HTML만 보여 주고 사용자 CSS는 적용하지 않는다.
// 정리 결과는 화면에 그리는 데만 쓰고 파일에는 넣지 않는다(design.md 7.7). 이미지는 본문 파일 기준 경로로 프로젝트의 이미지에 잇는다.
export function PreviewPane({ doc, resolveImage }: { doc: Doc; resolveImage: (src: string) => string | undefined }) {
  let html = "<p>본문 장을 선택하면 미리보기를 표시합니다.</p>";
  if (doc.kind === "html") {
    const fragment = DOMPurify.sanitize(bodyHtml(doc.text), {
      RETURN_DOM_FRAGMENT: true,
      FORBID_TAGS: ["style", "link", "base", "form", "iframe", "object", "embed", "audio", "video", "source"],
      FORBID_ATTR: ["style", "srcset"],
    });
    for (const image of Array.from(fragment.querySelectorAll("img"))) image.setAttribute("src", resolveImage(image.getAttribute("src") ?? "") ?? "");
    const holder = document.createElement("div");
    holder.append(fragment);
    html = holder.innerHTML;
  }
  return (
    <aside className="preview-pane" aria-label="책 미리보기">
      <div className="preview-heading">
        책 미리보기 <span>본문 데모</span>
      </div>
      <article dangerouslySetInnerHTML={{ __html: html }} />
      <p className="preview-note">
        실제 EPUB 페이지 배치와 CSS 적용은 후속 구현
      </p>
    </aside>
  );
}
