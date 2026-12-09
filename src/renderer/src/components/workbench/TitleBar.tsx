import { BookOpenIcon } from "@heroicons/react/24/outline";
import type { Command } from "../../../../shared/commands";
import { StudioMenubar } from "../StudioMenubar";

// 앱 이름, 대체 메뉴(네이티브 메뉴가 없을 때), 책 제목. 브라우저 UI 모드면 그 사실을 표시한다(design.md 8절).
export function TitleBar({ bookTitle, showMenu, browserMode, onCommand }: {
  bookTitle: string | null;
  showMenu: boolean;
  browserMode: boolean;
  onCommand: (command: Command) => void;
}) {
  return (
    <header className="titlebar">
      <span className="brand">
        <BookOpenIcon className="size-5" aria-hidden="true" /> <b>EPUB STUDIO</b>
      </span>
      {showMenu && <StudioMenubar onCommand={onCommand} />}
      <span className="book-title">{bookTitle === null ? "열린 책 없음" : `${bookTitle || "제목 없는 책"} — 작업실`}</span>
      {browserMode && <span className="prototype-badge">브라우저 개발 모드</span>}
    </header>
  );
}
