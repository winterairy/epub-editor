import { test, expect } from "@playwright/test";
import { checkComponent, checkRelPath, findCollision, folderNameFromTitle, relativeHref, resolveHref } from "../src/shared/paths";

// design.md 3.5의 경로 규칙. OS와 무관한 순수 함수라 Windows 조건을 여기서 검증한다(AC-01-23, AC-14-19·20의 규칙 부분).

test("프로젝트 밖을 가리키는 경로를 거부한다", () => {
  for (const path of ["", "/etc/passwd", "\\x", "a\\b", "C:/x", "c:x", "a/../b", "../a", "./a", "a//b", "a/", "a\u0001b", "file.txt:stream"])
    expect(checkRelPath(path)?.code, path).toBe("PATH_REJECTED");
  expect(checkRelPath("OEBPS/text/chapter-001.xhtml")).toBeNull();
  expect(checkRelPath("본문/1장 원고.xhtml")).toBeNull();
});

test("Windows에서 만들 수 없는 이름을 거부한다", () => {
  for (const name of ["a<b", "a>b", 'a"b', "a|b", "a?b", "a*b"]) expect(checkComponent(name)?.detail, name).toBe("FORBIDDEN_CHAR");
  for (const name of ["CON", "con.txt", "Nul.xhtml", "COM1", "lpt9.css", "CONIN$", "conout$.x"]) expect(checkComponent(name)?.detail, name).toBe("RESERVED_NAME");
  for (const name of ["a.", "a ", "folder. "]) expect(checkComponent(name)?.detail, name).toBe("TRAILING_DOT_OR_SPACE");
  for (const name of ["CONSOLE", "com10", "nulls.txt", ".hidden"]) expect(checkComponent(name), name).toBeNull();
  expect(checkComponent("a/b")?.code).toBe("PATH_REJECTED");
});

test("구성요소 255자와 전체 247자 한도를 지킨다", () => {
  expect(checkComponent("가".repeat(255))).toBeNull();
  expect(checkComponent("가".repeat(256))?.detail).toBe("COMPONENT");
  const root = "C:\\Users\\작가\\책".length;
  const fits = "a".repeat(247 - root - 1);
  expect(checkRelPath(fits, root)).toBeNull();
  expect(checkRelPath(`${fits}b`, root)?.detail).toBe("TOTAL");
});

test("경로 목록의 충돌을 정해진 순서로 찾는다", () => {
  expect(findCollision(["a.xhtml", "b.xhtml"])).toBeNull();
  expect(findCollision(["a.xhtml", "a.xhtml", "A.xhtml"])).toEqual({ kind: "DUPLICATE", paths: ["a.xhtml"] });
  expect(findCollision(["Text/a.xhtml", "text/A.xhtml"])).toEqual({ kind: "CASE", paths: ["Text/a.xhtml", "text/A.xhtml"] });
  expect(findCollision(["images", "images/a.png"])).toEqual({ kind: "FILE_AND_FOLDER", paths: ["images", "images/a.png"] });
  expect(findCollision(["IMAGES", "images/a.png"])?.kind).toBe("FILE_AND_FOLDER");
});

test("책 제목에서 안전한 폴더 이름을 만든다 (AC-01-03)", () => {
  expect(folderNameFromTitle("")).toBe("새로운 책");
  expect(folderNameFromTitle("   ")).toBe("새로운 책");
  expect(folderNameFromTitle('제목: 부제/두 번째 "책"?')).toBe("제목_ 부제_두 번째 _책__");
  expect(folderNameFromTitle("CON")).toBe("CON_");
  expect(folderNameFromTitle("aux.책")).toBe("aux_.책");
  expect(folderNameFromTitle(" 끝에 마침표... ")).toBe("끝에 마침표");
  expect(folderNameFromTitle("가".repeat(100))).toHaveLength(80);
  expect(folderNameFromTitle(`${"가".repeat(79)} 나`)).toBe("가".repeat(79));
  for (const title of ["", "CON", 'a<>:"/\\|?*b', "...", "가".repeat(300), "nul.txt"])
    expect(checkComponent(folderNameFromTitle(title)), title).toBeNull();
});

test("OPF의 href를 프로젝트 기준 경로로 바꾼다", () => {
  expect(resolveHref("OEBPS/content.opf", "text/chapter%20one.xhtml#p1")).toEqual({ kind: "path", path: "OEBPS/text/chapter one.xhtml" });
  expect(resolveHref("OEBPS/content.opf", "../images/a.png")).toEqual({ kind: "path", path: "images/a.png" });
  expect(resolveHref("content.opf", "./a/./b.css")).toEqual({ kind: "path", path: "a/b.css" });
  expect(resolveHref("OEBPS/content.opf", "../../x.png")).toEqual({ kind: "outside" });
  expect(resolveHref("OEBPS/content.opf", "/abs.png")).toEqual({ kind: "outside" });
  expect(resolveHref("OEBPS/content.opf", "https://example.com/a.png")).toEqual({ kind: "remote" });
  expect(resolveHref("OEBPS/content.opf", "C:/x.png")).toEqual({ kind: "remote" });
  expect(resolveHref("OEBPS/content.opf", "%E0%A4%A")).toEqual({ kind: "invalid" });
  expect(relativeHref("OEBPS/content.opf", "OEBPS/text/1 장.xhtml")).toBe("text/1%20%EC%9E%A5.xhtml");
  expect(relativeHref("OEBPS/text/a.xhtml", "OEBPS/styles/s.css")).toBe("../styles/s.css");
  for (const [from, to] of [["OEBPS/content.opf", "OEBPS/text/1 장.xhtml"], ["a/b/c.xhtml", "d.css"], ["x.opf", "x/y.png"]])
    expect(resolveHref(from, relativeHref(from, to))).toEqual({ kind: "path", path: to });
});
