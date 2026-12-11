import type { Command } from "./commands";

// 앱 메뉴와 단축키의 유일한 정의. Electron과 브라우저 UI 모드 모두 앱 안쪽 메뉴로 그린다(네이티브 메뉴는 쓰지 않음).

type MenuItem = { label: string; command: Command; shortcut?: string; desktopOnly?: boolean; separatorBefore?: boolean };

export const menu: { label: string; items: MenuItem[] }[] = [
  { label: "파일", items: [
    { label: "새 책…", command: "new", shortcut: "Ctrl+N" },
    { label: "프로젝트 열기…", command: "openProject", shortcut: "Ctrl+O" },
    { label: "EPUB 열기…", command: "openEpub", shortcut: "Ctrl+Shift+O" },
    { label: "최근 프로젝트…", command: "open" },
    { label: "DOCX 가져오기…", command: "import" },
    { label: "저장", command: "save", shortcut: "Ctrl+S", separatorBefore: true },
    { label: "EPUB/PDF 내보내기…", command: "export" },
    { label: "이 프로젝트 삭제…", command: "deleteProject", separatorBefore: true },
    { label: "종료", command: "quit", desktopOnly: true, separatorBefore: true },
  ] },
  { label: "편집", items: [{ label: "책 전체 검색", command: "search", shortcut: "Ctrl+Shift+F" }] },
  { label: "보기", items: [
    { label: "일반 편집", command: "rich" },
    { label: "코드 편집", command: "code" },
    { label: "사이드바 표시/숨기기", command: "sidebar", shortcut: "Ctrl+B", separatorBefore: true },
    { label: "하단 패널 표시/숨기기", command: "panel", shortcut: "Ctrl+J" },
    { label: "미리보기 표시/숨기기", command: "preview" },
  ] },
  { label: "책", items: [{ label: "메타데이터·표지·목차", command: "settings" }, { label: "템플릿·스타일", command: "templates" }] },
  { label: "도구", items: [{ label: "책 검증 (데모)", command: "validate" }, { label: "변경 내용 확인", command: "changes" }, { label: "주석 정리…", command: "tidyNotes" }] },
  { label: "도움말", items: [{ label: "사용 안내·앱 정보", command: "help" }] },
];

/** 브라우저가 먼저 가져가 웹 페이지가 받을 수 없는 단축키(design.md 4.3). 브라우저 UI 모드에서는 표시하지 않는다. */
export const browserReserved = new Set(["Ctrl+N", "Ctrl+O", "Ctrl+Shift+O"]);

/** 키 입력을 "Ctrl+Shift+O" 꼴로 바꾼다. Ctrl 없는 입력은 null. */
export function shortcutOf(event: { ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean; key: string }): string | null {
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.length !== 1) return null;
  return `Ctrl+${event.shiftKey ? "Shift+" : ""}${event.key.toUpperCase()}`;
}
