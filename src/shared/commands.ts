export const commands = [
  "new",
  // 파일 메뉴의 "최근 프로젝트…": 최근 프로젝트 대화상자를 연다(design.md 4.3, ADR-14).
  "open",
  "openProject",
  "openEpub",
  "import",
  "save",
  "export",
  "search",
  "sidebar",
  "panel",
  "preview",
  "rich",
  "code",
  "settings",
  "templates",
  "validate",
  "changes",
  "help",
  // 도구 메뉴의 "주석 정리…". 본문의 주석 링크와 주석 페이지의 항목을 맞춘다.
  "tidyNotes",
  // 파일 메뉴의 "이 프로젝트 삭제…". 열린 프로젝트 폴더를 휴지통으로 보낸다.
  "deleteProject",
  // 파일 메뉴의 "종료". 창 닫기와 같아서 미저장 질문을 거친다.
  "quit",
] as const;
export type Command = (typeof commands)[number];
