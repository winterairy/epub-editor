import { BookOpenIcon } from "@heroicons/react/24/outline";
import type { Command } from "../../../../shared/commands";
import { StudioMenubar } from "../StudioMenubar";

// 앱 이름, 대체 메뉴(네이티브 메뉴가 없을 때), 책 제목.
export function TitleBar({ bookTitle, showMenu, onCommand }: {
  bookTitle: string;
  showMenu: boolean;
  onCommand: (command: Command) => void;
}) {
  return (
    <header className="titlebar">
      <span className="brand">
        <BookOpenIcon className="size-5" aria-hidden="true" /> <b>EPUB STUDIO</b>
      </span>
      {showMenu && <StudioMenubar onCommand={onCommand} />}
      <span className="book-title">{bookTitle} — 작업실</span>
      <span className="prototype-badge">UI PROTOTYPE</span>
    </header>
  );
}
