import { BookOpenIcon } from "@heroicons/react/24/outline";
import type { Command } from "../../../../shared/commands";
import { StudioMenubar } from "../StudioMenubar";

// 창 맨 위 줄: 앱 이름, 앱 메뉴, 책 제목. Electron에서는 Windows 제목 표시줄 대신 쓰며 오른쪽에 창 버튼이 겹쳐 그려진다.
// 브라우저 UI 모드면 그 사실을 표시한다(design.md 8절).
export function TitleBar({ bookTitle, browserMode, onCommand }: {
  bookTitle: string | null;
  browserMode: boolean;
  onCommand: (command: Command) => void;
}) {
  return (
    <header className="titlebar">
      <span className="brand">
        <BookOpenIcon className="size-5" aria-hidden="true" /> <b>EPUB STUDIO</b>
      </span>
      <StudioMenubar desktop={!browserMode} onCommand={onCommand} />
      <span className="book-title">{bookTitle === null ? "열린 책 없음" : `${bookTitle || "제목 없는 책"} — 작업실`}</span>
      {browserMode && <span className="prototype-badge">브라우저 개발 모드</span>}
    </header>
  );
}
