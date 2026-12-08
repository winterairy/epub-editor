import type { Doc } from "../../lib/documents";
import { plainText } from "../../lib/plain-text";

// 미저장 여부와 안내 문구, 로컬 보관 상태, 활성 파일의 글자 수와 편집 모드.
export function StatusBar({ dirty, notice, storageFailed, storageSaving, active, mode }: {
  dirty: boolean;
  notice: string;
  storageFailed: boolean;
  storageSaving: boolean;
  active?: Pick<Doc, "kind" | "text">;
  mode: "rich" | "code";
}) {
  return (
    <footer className="statusbar">
      <span role="status">
        {dirty ? "● 저장하지 않은 변경 · 데모" : "✓ 샘플 상태"} · {notice}
      </span>
      <div>
        <span role="status" aria-label="로컬 보관 상태">{storageFailed ? "로컬 보관 실패" : storageSaving ? "로컬 보관 중…" : "로컬 보관 완료"}</span>
        <span>
          {active?.kind === "html"
            ? `${plainText(active.text).length}자`
            : active?.kind === "css" ? "CSS" : active?.kind === "image" ? "이미지" : active ? `${active.text.length}자` : ""}
        </span>
        <span>
          {active?.kind === "image" ? "이미지 보기" : active && (active.kind !== "html" || mode === "code")
            ? "코드 편집" : "일반 편집"}
        </span>
      </div>
    </footer>
  );
}
