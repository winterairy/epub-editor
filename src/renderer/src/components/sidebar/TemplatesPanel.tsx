import { BookOpenIcon } from "@heroicons/react/24/outline";
import { Button } from "../ui/button";

const templates = ["빈 책", "소설", "에세이"];

// 템플릿 사이드바. 고르면 새 책 대화상자를 그 템플릿으로 연다(받은 콜백이 한다).
export function TemplatesPanel({ onChoose }: { onChoose: (template: string) => void }) {
  return (
    <div className="template-list">
      {templates.map((name) => (
        <Button variant="ghost" key={name} onClick={() => onChoose(name)}>
          <BookOpenIcon className="size-6" aria-hidden="true" />
          <b>{name}</b>
          <small>새 책에 적용 · 데모</small>
        </Button>
      ))}
    </div>
  );
}
