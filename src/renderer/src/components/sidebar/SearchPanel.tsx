import type { Doc } from "../../lib/documents";
import { plainText } from "../../lib/plain-text";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

// 책 전체 검색. 파일 단위로 찾고, 결과를 누르면 그 파일을 연다.
export function SearchPanel({ query, docs, onQueryChange, onOpen }: {
  query: string;
  docs: Doc[];
  onQueryChange: (query: string) => void;
  onOpen: (id: string) => void;
}) {
  const results = query
    ? docs.filter((doc) => doc.kind !== "image" && plainText(doc.text).includes(query))
    : [];
  return (
    <>
      <Input
        autoFocus
        aria-label="책 전체 검색어"
        placeholder="책에서 찾기…"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
      />
      <p className="muted sidebar-note">본문과 스타일에서 찾습니다</p>
      {results.map((doc) => (
        <Button variant="ghost"
          className="search-result"
          key={doc.id}
          onClick={() => onOpen(doc.id)}
        >
          {doc.name}
          <small>{plainText(doc.text).slice(0, 80)}</small>
        </Button>
      ))}
      {query && !results.length && <p className="sidebar-note">검색 결과가 없습니다.</p>}
    </>
  );
}
