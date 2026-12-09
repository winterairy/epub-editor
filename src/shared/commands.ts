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
] as const;
export type Command = (typeof commands)[number];
export function isCommand(value: unknown): value is Command {
  return (
    typeof value === "string" && (commands as readonly string[]).includes(value)
  );
}
