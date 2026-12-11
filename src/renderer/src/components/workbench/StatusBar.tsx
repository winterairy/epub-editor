import type { Doc } from "../../lib/documents";
import { plainText } from "../../lib/plain-text";
import { bodyHtml } from "../../lib/xhtml-body";

// 미저장 여부와 안내 문구, 복구본 보관 상태(AC-01-37), 활성 파일의 글자 수와 편집 모드.
export function StatusBar({ open, dirty, notice, recoveryFailed, busy, active, mode }: {
  open: boolean;
  dirty: boolean;
  notice: string;
  recoveryFailed: boolean;
  busy: boolean;
  active?: Pick<Doc, "kind" | "text">;
  mode: "rich" | "code";
}) {
  return (
    <footer className="statusbar">
      <span role="status">
        {!open ? "열린 책 없음" : dirty ? "● 저장하지 않은 변경" : "✓ 저장됨"}{notice ? ` · ${notice}` : ""}
      </span>
      <div>
        <span role="status" aria-label="복구본 보관 상태" className={recoveryFailed ? "status-warning" : undefined}>
          {busy ? "처리 중…" : recoveryFailed ? "복구본 보관 실패" : ""}
        </span>
        <span>
          {active?.kind === "html"
            ? `${plainText(bodyHtml(active.text)).length}자`
            : active?.kind === "css" ? "CSS" : active?.kind === "image" ? "이미지" : ""}
        </span>
        <span>
          {active?.kind === "image" ? "이미지 보기" : active && (active.kind !== "html" || mode === "code")
            ? "코드 편집" : "일반 편집"}
        </span>
      </div>
    </footer>
  );
}
