import { BookOpenIcon } from "@heroicons/react/24/outline";
import type { Command } from "../../../../shared/commands";
import { Button } from "../ui/button";

// 열린 파일이 없을 때 편집 영역 자리에 보이는 시작 화면.
export function WelcomeScreen({ onCommand }: { onCommand: (command: Command) => void }) {
  return (
    <div className="welcome">
      <BookOpenIcon className="empty-icon size-10" aria-hidden="true" />
      <h1>당신의 이야기를 책으로</h1>
      <p>새 책을 시작하거나 탐색기에서 장을 선택하세요.</p>
      <Button variant="ghost" onClick={() => onCommand("new")}>새 책 만들기</Button>
      <Button variant="ghost" onClick={() => onCommand("open")}>최근 프로젝트</Button>
      <Button variant="ghost" onClick={() => onCommand("import")}>DOCX 가져오기</Button>
    </div>
  );
}
