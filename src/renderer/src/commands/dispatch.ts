import type { Command } from "../../../shared/commands";
import { browserReserved, menu, shortcutOf } from "../../../shared/menu";
import { projectState } from "../state/project-state";
import { reviewDemoState } from "../state/review-demo-state";
import { workbenchState } from "../state/workbench-state";
import { projectStore } from "../store";
import { AUTO_NOTES } from "../components/StudioDialogs";
import { openNotesTidy } from "../connect/ConnectedNotesTidy";
import { answerCloseRequest, deleteCurrentProject, openProjectFolder, showRecent, startNewBook } from "./open-book";
import { richCheckFor } from "../lib/xhtml/rich-cache";
import { richReasonText } from "./errors";
import { openEpub } from "./open-epub";
import { saveBook } from "./save";

// 명령 분배(design.md 13.5의 조각 8): 메뉴·단축키·버튼의 명령을 상태와 동작에 잇는다.

const workbench = () => workbenchState.getState();
const project = () => projectState.getState();
/** 열린 책이 있어야 하는 명령(AC-01-32). 책이 없으면 아무것도 하지 않는다. */
const needsBook = new Set<Command>(["tidyNotes", "deleteProject", "save", "export", "settings", "rich", "code", "validate", "changes", "preview", "search"]);

export function runCommand(command: Command): void {
  const state = workbench();
  if (needsBook.has(command) && !project().open) {
    if (command !== "save") state.setNotice("먼저 책을 만들거나 여세요.");
    return;
  }
  if (command === "new") void startNewBook();
  else if (command === "openProject") void openProjectFolder();
  else if (command === "open") void showRecent();
  else if (command === "openEpub") void openEpub();
  else if (command === "import" || command === "export" || command === "help") {
    const book = project().book;
    state.openDialog(command, { title: book.title, author: book.author, language: book.language });
  } else if (command === "settings") {
    const book = project().book;
    state.openDialog("settings", { title: book.title, author: book.author, language: book.language, notesPage: project().notesPage ?? AUTO_NOTES });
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
    // 코드 편집 전용인 본문 파일은 내용을 건드리지 않고 이유만 알린다(AC-04-14). 판별은 지금 내용으로 한다(AC-04-15).
    const check = command === "rich" && active?.kind === "html" ? richCheckFor(active, project().docs) : null;
    if (check && !check.ok) {
      state.setNotice(`이 파일은 코드 편집으로만 고칠 수 있습니다. ${richReasonText(check.reasons[0])}`);
      return;
    }
    state.setMode(command);
  } else if (command === "validate") {
    reviewDemoState.getState().runValidation();
    state.openPanel("validation");
  } else if (command === "changes") state.openPanel("changes");
  else if (command === "quit") window.close();
  else if (command === "deleteProject") void deleteCurrentProject();
  else if (command === "tidyNotes") openNotesTidy();
}

/** Alt만 눌렀다 떼거나 F10을 누르면 앱 메뉴의 첫 항목으로 포커스를 옮긴다(Windows 메뉴 관례). */
function focusMenu(): void {
  document.querySelector<HTMLElement>('[aria-label="앱 메뉴"] [data-slot="menubar-trigger"]')?.focus();
}

/** 키보드 단축키, 메뉴 명령, 창 닫기 요청을 받는다. 끊는 함수를 돌려준다. */
export function listenForCommands(): () => void {
  const store = projectStore();
  const desktop = store.kind !== "browser";
  const keys = new Map<string, Command>();
  for (const group of menu) for (const item of group.items)
    if (item.shortcut && (desktop || !browserReserved.has(item.shortcut))) keys.set(item.shortcut, item.command);
  let altAlone = false;
  // 캡처 단계에서 받아 코드 편집기(Monaco)나 일반 편집기가 같은 키를 먼저 쓰지 못하게 한다(AC-14-32).
  const onKey = (event: KeyboardEvent) => {
    altAlone = event.key === "Alt" && !event.ctrlKey && !event.shiftKey && !event.metaKey;
    if (event.key === "F10" && !event.ctrlKey && !event.altKey && !event.shiftKey) {
      event.preventDefault();
      focusMenu();
      return;
    }
    const shortcut = shortcutOf(event);
    const command = shortcut ? keys.get(shortcut) : undefined;
    if (!command || event.repeat) return;
    event.preventDefault();
    event.stopPropagation();
    runCommand(command);
  };
  const onKeyUp = (event: KeyboardEvent) => {
    if (event.key === "Alt" && altAlone) {
      event.preventDefault();
      focusMenu();
    }
    altAlone = false;
  };
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("keyup", onKeyUp, true);
  const offClose = store.onCloseRequested(() => void answerCloseRequest());
  return () => {
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("keyup", onKeyUp, true);
    offClose();
  };
}
