import { BookOpenIcon, DocumentPlusIcon, FolderOpenIcon, ArchiveBoxIcon } from "@heroicons/react/24/outline";
import type { Command } from "../../../../shared/commands";
import type { RecentItem } from "../../../../shared/ipc";
import { Button } from "../ui/button";

// 열린 책이 없을 때의 시작 화면(F-06, AC-01-31). 샘플 책을 자동으로 열지 않는다.
export function StartScreen({ recent, busy, onCommand, onOpenRecent }: {
  recent: RecentItem[];
  busy: boolean;
  onCommand: (command: Command) => void;
  onOpenRecent: (id: string) => void;
}) {
  return (
    <main className="start-screen" aria-label="시작 화면" aria-busy={busy}>
      <div className="start-intro">
        <BookOpenIcon className="empty-icon size-10" aria-hidden="true" />
        <h1>당신의 이야기를 책으로</h1>
        <p className="muted">새 책을 만들거나 프로젝트 폴더를 여세요.</p>
      </div>
      <div className="start-actions">
        <Button variant="outline" disabled={busy} onClick={() => onCommand("new")}><DocumentPlusIcon aria-hidden="true" /> 새 책 만들기</Button>
        <Button variant="outline" disabled={busy} onClick={() => onCommand("openProject")}><FolderOpenIcon aria-hidden="true" /> 프로젝트 열기</Button>
        <Button variant="outline" disabled={busy} onClick={() => onCommand("openEpub")}><ArchiveBoxIcon aria-hidden="true" /> EPUB 열기</Button>
      </div>
      <section className="start-recent" aria-labelledby="start-recent-title">
        <h2 id="start-recent-title">최근 프로젝트</h2>
        <RecentList recent={recent} busy={busy} onOpen={onOpenRecent} />
      </section>
    </main>
  );
}

/** 최근 프로젝트 목록. 시작 화면과 최근 프로젝트 대화상자가 함께 쓴다(AC-01-27~30). */
export function RecentList({ recent, busy, onOpen }: { recent: RecentItem[]; busy: boolean; onOpen: (id: string) => void }) {
  if (!recent.length) return <p className="muted recent-empty">최근에 연 책이 없습니다.</p>;
  return (
    <ul className="recent-list">
      {recent.map((item) => (
        <li key={item.id}>
          <Button variant="ghost" className="recent-card" disabled={busy} onClick={() => onOpen(item.id)}
            aria-label={`${item.title || "제목 없는 책"} 열기${item.exists ? "" : " (폴더 없음)"}`}>
            <BookOpenIcon className="size-5" aria-hidden="true" />
            <span>
              <b>{item.title || "제목 없는 책"}</b>
              <small>{item.displayPath}{item.exists ? "" : " · 폴더를 찾을 수 없음"}</small>
            </span>
          </Button>
        </li>
      ))}
    </ul>
  );
}
