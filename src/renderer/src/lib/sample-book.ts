import { formatHtml } from "./format-html";
import type { Doc } from "./documents";
import type { Workspace } from "./workspace-storage";

// 보관된 작업이 없을 때 여는 샘플 책. 단위 4에서 프로젝트 폴더 열기로 바뀐다.
export const initialDocs: Doc[] = [
  {
    id: "chapter1",
    name: "1장.xhtml",
    kind: "html",
    text: "<h1>새로운 책</h1><p>모든 이야기는 작은 문장에서 시작됩니다.</p><h2>첫 번째 장</h2><p>이곳에 당신의 이야기를 써보세요. 일반 편집과 코드 편집을 오가며 책을 만들어갈 수 있습니다.</p>",
    saved: "",
  },
  {
    id: "chapter2",
    name: "2장.xhtml",
    kind: "html",
    text: "<h1>이야기의 다음 페이지</h1><p>다음 장의 내용을 작성해 보세요.</p>",
    saved: "",
  },
  {
    id: "style",
    name: "스타일.css",
    kind: "css",
    text: "body {\n  font-family: serif;\n  line-height: 1.8;\n}\n\nh1 { margin-bottom: 1.5em; }",
    saved: "",
  },
].map((doc) => {
  const text = doc.kind === "html" ? formatHtml(doc.text) : doc.text;
  return { ...doc, text, saved: text };
}) as Doc[];

export function sampleWorkspace(): Workspace {
  return {
    version: 1, bookId: crypto.randomUUID(), docs: initialDocs, trash: [],
    order: initialDocs.map((doc) => doc.id), structureDirty: false,
    book: { title: "이야기의 시작", author: "나의 이름", language: "ko" },
  };
}

// 시작할 때 열어 둘 탭. 복구한 작업이면 첫 문서 하나, 샘플이면 1장과 스타일.
export function initialTabs(recovered?: Workspace): { tabs: string[]; activeId: string } {
  if (recovered) return { tabs: recovered.docs.slice(0, 1).map((doc) => doc.id), activeId: recovered.docs[0]?.id ?? "" };
  return { tabs: ["chapter1", "style"], activeId: "chapter1" };
}
