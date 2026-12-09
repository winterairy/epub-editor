import { useEffect, useRef } from "react";
import DOMPurify from "dompurify";
import { formatHtml } from "./lib/format-html";
import type { Command } from "../../shared/commands";
import { Button } from "./components/ui/button";
import { TooltipProvider } from "./components/ui/tooltip";
import { TitleBar } from "./components/workbench/TitleBar";
import { uniqueName, type Doc, type DocKind } from "./lib/documents";
import { initialDocs, sampleWorkspace } from "./lib/sample-book";
import { useWorkspace } from "./lib/useWorkspace";
import type { Workspace } from "./lib/workspace-storage";
import { ConnectedActivityBar } from "./connect/ConnectedActivityBar";
import { ConnectedBottomPanel } from "./connect/ConnectedBottomPanel";
import { ConnectedDialogs } from "./connect/ConnectedDialogs";
import { ConnectedEditor } from "./connect/ConnectedEditor";
import { ConnectedSidebar } from "./connect/ConnectedSidebar";
import { ConnectedStatusBar } from "./connect/ConnectedStatusBar";
import { reviewDemoState } from "./state/review-demo-state";
import { workbenchState } from "./state/workbench-state";

// 화면 상태는 state/의 Zustand 상태에, 화면은 connect/의 연결 컴포넌트에 있다(design.md 13.3.2).
// 이 파일에 남은 것: 책의 내용(useWorkspace)과 그것을 바꾸는 항목 동작(단위 4에서 project 상태와 item-actions로),
// 명령 분배와 수신(조각 8에서 commands/로).
const workbench = () => workbenchState.getState();
const reviewDemo = () => reviewDemoState.getState();

export function App({ recovered }: { recovered?: Workspace }) {
  const { workspace, setDocs, setBook, setOrder, setStructureDirty, commit,
    isBusy: storageBusy, isSaving, error: storageError, retry } = useWorkspace(() => recovered ?? sampleWorkspace());
  const { docs, trash, book, bookId, order: documentOrder, structureDirty } = workspace;
  const imageInput = useRef<HTMLInputElement>(null);
  const importGeneration = useRef(0);
  const commandRef = useRef<(command: Command) => void>(() => {});
  const dirty = structureDirty || docs.some((doc) => doc.text !== doc.saved);
  const updateText = (id: string, text: string) =>
    setDocs((current) =>
      current.map((doc) => (doc.id === id ? { ...doc, text } : doc)),
    );
  // 코드 편집기가 열 때 줄을 나눈 글을 반영한다. 연 순간 미저장 변경이 없었으면 저장본도 맞춘다.
  const normalizeText = (id: string, text: string, wasSaved: boolean) =>
    setDocs((current) =>
      current.map((item) =>
        item.id === id ? { ...item, text, saved: wasSaved ? text : item.saved } : item,
      ),
    );
  useEffect(
    () => window.desktop?.onCommand((command) => commandRef.current(command)),
    [],
  );
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const command =
        event.key.toLowerCase() === "s"
          ? "save"
          : event.key.toLowerCase() === "b"
            ? "sidebar"
            : event.key.toLowerCase() === "j"
              ? "panel"
              : null;
      if (command) {
        event.preventDefault();
        commandRef.current(command);
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
  function addDocument(kind: DocKind, afterId?: string, duplicate = false) {
    if (kind === "image" && !duplicate) {
      imageInput.current?.click();
      return;
    }
    const source = docs.find((doc) => doc.id === afterId && doc.kind === kind);
    if (duplicate && !source) return;
    let name: string;
    if (duplicate && source) {
      name = uniqueName(source.name, docs, true);
    } else if (kind === "html") {
      let number = 1;
      while (docs.some((doc) => doc.name === `${number}장.xhtml`)) number++;
      name = `${number}장.xhtml`;
    } else {
      name = uniqueName(kind === "css" ? "스타일.css" : "파일.txt", docs);
    }
    const doc: Doc = {
      id: crypto.randomUUID(), name, kind,
      text: duplicate && source ? source.text : kind === "html" ? "<h1>새 페이지</h1><p></p>" : kind === "css" ? "/* 책 스타일 */\n" : "",
      saved: "",
    };
    const next = [...docs];
    const lastItem = docs.filter((item) => item.kind === kind).at(-1);
    const insertAt = source ? docs.indexOf(source) + 1 : lastItem ? docs.indexOf(lastItem) + 1 : docs.length;
    next.splice(insertAt, 0, doc);
    const previousId = next[insertAt - 1]?.id;
    setOrder((current) => {
      const order = [...current];
      order.splice(previousId ? order.indexOf(previousId) + 1 : 0, 0, doc.id);
      return order;
    });
    setDocs(next);
    setStructureDirty(true);
    workbench().openDoc(doc.id);
    if (!duplicate) workbench().setMode("rich");
    workbench().setNotice(`${name} ${duplicate ? "복제" : "추가"} · 로컬에 자동 보관됩니다.`);
  }
  async function importImages(files: File[]) {
    if (!files.length) return;
    const generation = importGeneration.current;
    try {
      if (files.some((file) => file.size > 20 * 1024 * 1024) || files.reduce((total, file) => total + file.size, 0) > 50 * 1024 * 1024)
        throw new Error("이미지는 파일당 20MB, 한 번에 총 50MB까지 추가할 수 있습니다.");
      const images = await Promise.all(files.map(async (file) => {
        if (!["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif", "image/bmp"].includes(file.type))
          throw new Error("PNG, JPEG, GIF, WebP, AVIF, BMP 이미지를 선택하세요.");
        const text = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error(`${file.name}을 읽지 못했습니다.`));
          reader.readAsDataURL(file);
        });
        return { name: file.name, text };
      }));
      if (generation !== importGeneration.current) return;
      let lastId: string | undefined;
      if (!await commit((current) => {
        if (generation !== importGeneration.current) return current;
        const next = [...current.docs];
        const importedIds: string[] = [];
        for (const image of images) {
          const id = crypto.randomUUID();
          next.push({ ...image, id, name: uniqueName(image.name, next), kind: "image", saved: "" });
          importedIds.push(id);
          lastId = id;
        }
        return { ...current, docs: next, order: [...current.order, ...importedIds], structureDirty: true };
      })) return;
      if (!lastId) return;
      workbench().openDoc(lastId);
      workbench().setNotice(`이미지 ${images.length}개 추가 · 로컬에 자동 보관됩니다.`);
    } catch (error) {
      if (generation === importGeneration.current)
        workbench().setNotice(error instanceof Error ? error.message : "이미지를 읽지 못했습니다.");
    }
  }
  async function deleteDocument(id: string) {
    const index = docs.findIndex((doc) => doc.id === id);
    if (index < 0) return;
    const next = docs.filter((doc) => doc.id !== id);
    const { tabs, activeId: currentId } = workbench();
    const nextTabs = tabs.filter((tab) => tab !== id);
    if (!await commit((current) => ({
      ...current, docs: next, structureDirty: true,
      trash: [...current.trash, { ...docs[index], originBookId: bookId, originTitle: book.title, originalOrder: [...documentOrder] }],
    }))) return;
    let activeId = currentId;
    if (id === activeId) {
      const kind = docs[index].kind;
      const siblings = next.filter((doc) => doc.kind === kind);
      const siblingIndex = docs.slice(0, index).filter((doc) => doc.kind === kind).length;
      activeId = siblings[Math.min(siblingIndex, siblings.length - 1)]?.id ?? nextTabs.at(-1) ?? "";
      if (activeId && !nextTabs.includes(activeId)) nextTabs.push(activeId);
    }
    workbench().setTabs(nextTabs, activeId);
    workbench().setNotice(`${docs[index].name}을 휴지통으로 이동했습니다. 휴지통에서 복원할 수 있습니다.`);
  }
  async function restoreDocument(id: string) {
    const doc = trash.find((item) => item.id === id);
    if (!doc) return;
    const name = uniqueName(doc.name, docs);
    const { originBookId, originTitle, originalOrder, ...restored } = doc;
    const order = originBookId === bookId ? documentOrder : [...documentOrder, id];
    const positions = new Map(order.map((item, index) => [item, index]));
    const next = [...docs, { ...restored, name }].sort((a, b) => positions.get(a.id)! - positions.get(b.id)!);
    if (!await commit((current) => ({ ...current, docs: next, order, structureDirty: true,
      trash: current.trash.filter((item) => item.id !== id),
    }))) return;
    workbench().openDoc(id);
    workbench().setNotice(`${originBookId === bookId ? "" : `${originTitle}의 항목을 현재 책으로 `}${name === doc.name ? `${name} 복원` : `${doc.name} 복원 · 이름이 겹쳐 ${name}으로 복원했습니다.`}`);
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.sidebar [aria-current="page"]')?.focus());
  }
  async function purgeTrash(id?: string) {
    const removedIds = new Set(trash.filter((doc) => id === undefined || doc.id === id).map((doc) => doc.id));
    if (!await commit((current) => ({ ...current,
      trash: current.trash.filter((doc) => !removedIds.has(doc.id)),
      order: current.order.filter((docId) => !removedIds.has(docId)), structureDirty: true,
    }))) return;
    workbench().setNotice(id ? "휴지통 항목을 영구 삭제했습니다." : "휴지통을 비웠습니다.");
  }
  function command(command: Command) {
    const state = workbench();
    if (
      command === "new" ||
      command === "open" ||
      command === "import" ||
      command === "settings" ||
      command === "export" ||
      command === "help"
    ) {
      state.openDialog(command, {
        title: command === "settings" ? book.title : "",
        author: book.author,
        language: book.language,
      });
    } else if (command === "save") {
      setDocs((current) => current.map((doc) => ({ ...doc, saved: doc.text })));
      setStructureDirty(false);
      state.setNotice("저장 동작 데모 · PC에는 파일을 쓰지 않았습니다.");
    } else if (command === "sidebar") state.toggleSidebar();
    else if (command === "panel") state.togglePanel();
    else if (command === "preview") state.togglePreview();
    else if (command === "search" || command === "templates") state.showActivity(command);
    else if (command === "code" || command === "rich") {
      const active = docs.find((doc) => doc.id === state.activeId);
      if (active && active.kind !== "html" && command === "rich") {
        state.setNotice("일반 편집은 책 페이지에서 사용할 수 있습니다.");
        return;
      }
      if (command === "rich")
        state.setNotice(
          "프로토타입: 기본 문서 요소만 지원합니다. 임의 XHTML 보존은 후속 구현입니다.",
        );
      state.setMode(command);
    } else if (command === "validate") {
      reviewDemo().runValidation();
      state.openPanel("validation");
    } else if (command === "changes") state.openPanel("changes");
  }
  commandRef.current = command;
  async function newBook() {
    importGeneration.current++;
    const { draft } = workbench();
    const title = draft.title.trim() || "새로운 책";
    const text = formatHtml(`<h1>${DOMPurify.sanitize(title, { ALLOWED_TAGS: [] })}</h1><p>${draft.template === "빈 책" ? "첫 문장을 작성해 보세요." : "템플릿으로 이야기를 시작해 보세요."}</p>`);
    const newDocs = [{ ...initialDocs[0], id: crypto.randomUUID(), text, saved: text }, { ...initialDocs[2], id: crypto.randomUUID() }];
    if (!await commit((current) => ({ ...current, docs: newDocs, order: newDocs.map((doc) => doc.id),
      bookId: crypto.randomUUID(), book: { title, author: "나의 이름", language: "ko" }, structureDirty: false,
    }))) return;
    workbench().setTabs([newDocs[0].id], newDocs[0].id);
    workbench().setMode("rich");
    reviewDemo().reset();
    workbench().closeDialog();
    workbench().setNotice(`${draft.template}으로 새 책 생성 데모`);
  }
  function demoExport() {
    reviewDemo().recordExport(docs);
    workbench().setNotice(
      `${reviewDemo().format} 내보내기 흐름을 확인했습니다. 실제 파일은 생성하지 않았습니다.`,
    );
    workbench().openPanel("history");
    workbench().closeDialog();
  }
  function openSample(notice: string) {
    workbench().openDoc("chapter1");
    workbench().setNotice(notice);
  }
  return (
    <TooltipProvider delayDuration={300}>
    {storageError && <div className="storage-error" role="alert">
      <span>로컬 보관에 실패했습니다. 휴지통 작업은 저장 성공 시에만 완료됩니다. 저장 공간과 권한을 확인하고 다시 시도하세요.</span>
      <Button onClick={() => void retry()} disabled={storageBusy}>보관 다시 시도</Button>
    </div>}
    <div className="studio" inert={storageBusy || undefined} aria-busy={storageBusy}>
      <input ref={imageInput} type="file" hidden multiple accept="image/png,image/jpeg,image/gif,image/webp,image/avif,image/bmp"
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          void importImages(files);
        }} />
      <TitleBar bookTitle={book.title} showMenu={!window.desktop} onCommand={command} />
      <div className="workbench">
        <ConnectedActivityBar onSettings={() => command("settings")} />
        <ConnectedSidebar title={book.title} bookId={bookId} docs={docs} trash={trash}
          onAdd={addDocument}
          onDuplicate={(id) => {
            const doc = docs.find((item) => item.id === id);
            if (doc) addDocument(doc.kind, id, true);
          }}
          onDelete={deleteDocument} onRestore={restoreDocument} onPurge={purgeTrash}
          onSettings={() => command("settings")}
          onChooseTemplate={(template) => {
            command("new");
            workbench().setDraft({ template });
          }} />
        <ConnectedEditor docs={docs} initialText={initialDocs[0].text}
          onTextChange={updateText} onNormalize={normalizeText} onCommand={command}>
          <ConnectedBottomPanel docs={docs}
            onOpenSample={() => openSample("샘플 안내의 본문 파일로 이동했습니다.")} />
        </ConnectedEditor>
      </div>
      <ConnectedStatusBar docs={docs} dirty={dirty} storageFailed={Boolean(storageError)} storageSaving={isSaving || storageBusy} />
      <ConnectedDialogs
        bookTitle={book.title}
        docs={docs}
        hasBookEdits={dirty || trash.length > 0}
        onCreate={newBook}
        onApply={() => {
          const { draft } = workbench();
          setBook((current) => ({ ...current, title: draft.title.trim() || current.title, author: draft.author, language: draft.language }));
          workbench().closeDialog();
          workbench().setNotice("책 정보 변경 데모 · OPF 저장은 후속 구현");
        }}
        onExport={demoExport}
        onReviewChanges={() => {
          workbench().closeDialog();
          workbench().openPanel("changes");
        }}
        onOpenSample={() => {
          workbench().openDoc("chapter1");
          workbench().closeDialog();
          workbench().setNotice("현재 샘플 프로젝트를 열었습니다.");
        }}
        onImport={() => workbench().setNotice("DOCX 가져오기 화면 데모입니다. 파일은 읽지 않았습니다.")}
      />
    </div>
    </TooltipProvider>
  );
}
