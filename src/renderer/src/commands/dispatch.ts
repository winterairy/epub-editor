import type { Command } from "../../../shared/commands";
import { projectState } from "../state/project-state";
import { reviewDemoState } from "../state/review-demo-state";
import { workbenchState } from "../state/workbench-state";
import { projectStore } from "../store";
import { answerCloseRequest, openProjectFolder, showRecent, startNewBook } from "./open-book";
import { saveBook } from "./save";

// 명령 분배(design.md 13.5의 조각 8): 메뉴·단축키·버튼의 명령을 상태와 동작에 잇는다.

const workbench = () => workbenchState.getState();
const project = () => projectState.getState();
/** 열린 책이 있어야 하는 명령(AC-01-32). 책이 없으면 아무것도 하지 않는다. */
const needsBook = new Set<Command>(["save", "export", "settings", "rich", "code", "validate", "changes", "preview", "search"]);

export function runCommand(command: Command): void {
  const state = workbench();
  if (needsBook.has(command) && !project().open) {
    if (command !== "save") state.setNotice("먼저 책을 만들거나 여세요.");
    return;
  }
  if (command === "new") void startNewBook();
  else if (command === "openProject") void openProjectFolder();
  else if (command === "open") void showRecent();
  else if (command === "openEpub") state.setNotice("EPUB 열기는 다음 단계(TASK-14)에서 제공합니다. 지금은 풀어 둔 프로젝트 폴더를 열 수 있습니다.");
  else if (command === "import" || command === "export" || command === "help") {
    const book = project().book;
    state.openDialog(command, { title: book.title, author: book.author, language: book.language });
  } else if (command === "settings") {
    const book = project().book;
    state.openDialog("settings", { title: book.title, author: book.author, language: book.language });
  } else if (command === "save") void saveBook();
  else if (command === "sidebar") state.toggleSidebar();
  else if (command === "panel") state.togglePanel();
  else if (command === "preview") state.togglePreview();
  else if (command === "search" || command === "templates") state.showActivity(command);
  else if (command === "code" || command === "rich") {
    const active = project().docs.find((doc) => doc.id === state.activeId);
    if (active && active.kind !== "html" && command === "rich") {
      state.setNotice("일반 편집은 책 페이지에서 사용할 수 있습니다.");
      return;
    }
    if (command === "rich") state.setNotice("일반 편집은 기본 문서 요소만 지원합니다. 지원하지 않는 태그는 코드 편집에서 고치세요.");
    state.setMode(command);
  } else if (command === "validate") {
    reviewDemoState.getState().runValidation();
    state.openPanel("validation");
  } else if (command === "changes") state.openPanel("changes");
}

/** 키보드 단축키, 네이티브 메뉴의 명령, 창 닫기 요청을 받는다. 끊는 함수를 돌려준다. */
export function listenForCommands(): () => void {
  const store = projectStore();
  const keys: Record<string, Command> = { s: "save", b: "sidebar", j: "panel" };
  const onKey = (event: KeyboardEvent) => {
    if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
    const command = keys[event.key.toLowerCase()];
    if (command) {
      event.preventDefault();
      runCommand(command);
    }
  };
  window.addEventListener("keydown", onKey);
  const offCommand = store.onCommand(runCommand);
  const offClose = store.onCloseRequested(() => void answerCloseRequest());
  return () => {
    window.removeEventListener("keydown", onKey);
    offCommand();
    offClose();
  };
}
