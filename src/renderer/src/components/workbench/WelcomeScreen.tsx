import { DocumentPlusIcon } from "@heroicons/react/24/outline";
import { Button } from "../ui/button";

// 책은 열려 있지만 열린 파일이 없을 때 편집 영역 자리. 책 안에서 할 일만 보여 준다(새 책·최근 프로젝트는 파일 메뉴).
export function WelcomeScreen({ onAddPage }: { onAddPage: () => void }) {
  return (
    <div className="welcome">
      <p>책 탐색기에서 파일을 고르세요.</p>
      <Button variant="ghost" onClick={onAddPage}><DocumentPlusIcon aria-hidden="true" /> 새 페이지 만들기</Button>
      <dl className="welcome-keys">
        <dt>저장</dt><dd>Ctrl+S</dd>
        <dt>책 전체 검색</dt><dd>Ctrl+Shift+F</dd>
        <dt>사이드바 표시/숨기기</dt><dd>Ctrl+B</dd>
      </dl>
    </div>
  );
}
