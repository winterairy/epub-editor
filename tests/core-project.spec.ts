import { test, expect } from "@playwright/test";
import { mkdir, readFile, readdir, rename, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createProject } from "../src/core/new-book";
import { openProject } from "../src/core/project";
import { createMemoryFs, memoryFiles } from "../src/core/memory-fs";
import { createNodeFs, createNodeLocation } from "../src/main/node-fs";

// design.md 2·3절, 개발 단위 3. AC-01-02~04, 06, 07, 09~14.

const container = (opfPath: string) =>
  `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="${opfPath}" media-type="application/oebps-package+xml"/></rootfiles></container>`;
const opf = (manifest: string, spine: string, extra = "") => `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="2.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf">
    <dc:title>푼 책</dc:title><dc:creator>작가</dc:creator><dc:language>ko</dc:language><dc:identifier id="uid">isbn-1</dc:identifier>
    <meta name="cover" content="cover"/>${extra}
  </metadata>
  <manifest>${manifest}</manifest>
  <spine toc="ncx">${spine}</spine>
</package>`;

/** 폴더 안 모든 파일의 내용과 수정 시각. 열기 전후 비교용. */
async function snapshot(root: string): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  const walk = async (dir: string, prefix: string) => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) await walk(full, rel);
      else result[rel] = `${(await stat(full)).mtimeMs}:${await readFile(full, "base64")}`;
    }
  };
  await walk(root, "");
  return result;
}

async function writeTree(root: string, files: Record<string, string>) {
  for (const [path, text] of Object.entries(files)) {
    await mkdir(join(root, ...path.split("/").slice(0, -1)), { recursive: true });
    await writeFile(join(root, ...path.split("/")), text);
  }
}

test("새 책은 EPUB 구조이고 앱 전용 파일은 .epub-studio 아래에만 있다 (AC-01-01, 02)", async ({}, info) => {
  const location = info.outputPath("위치 공백");
  await mkdir(location, { recursive: true });
  const result = await createProject(createNodeLocation(location), { title: "  나의 첫 책  ", createdBy: "test" });
  if (!result.ok) throw new Error(result.error.code);
  const root = join(location, "나의 첫 책");
  expect(Object.keys(await snapshot(root)).sort()).toEqual([
    ".epub-studio/project.json", "META-INF/container.xml", "OEBPS/content.opf", "OEBPS/nav.xhtml",
    "OEBPS/styles/style.css", "OEBPS/text/chapter-001.xhtml", "mimetype",
  ]);
  expect(await readFile(join(root, "mimetype"), "utf8")).toBe("application/epub+zip");
  const opfText = await readFile(join(root, "OEBPS", "content.opf"), "utf8");
  expect(opfText).toContain("<dc:title>나의 첫 책</dc:title>");
  expect(opfText).toContain("<dc:language>ko</dc:language>");
  expect(opfText).toContain('<itemref idref="chapter-001"/>');
  const { model } = result.value;
  expect(model.book).toMatchObject({ title: "나의 첫 책", language: "ko", epubVersion: "3", author: "" });
  expect(model.files.filter((file) => file.role === "body").map((file) => [file.path, file.displayName, file.editable]))
    .toEqual([["OEBPS/text/chapter-001.xhtml", "1장", true]]);
  expect(model.files.filter((file) => file.role === "style").map((file) => file.displayName)).toEqual(["스타일"]);
  expect(model.files.find((file) => file.path === "OEBPS/nav.xhtml")).toMatchObject({ role: "xhtml-other", marks: ["nav"] });
  expect(model.spine).toEqual(["OEBPS/text/chapter-001.xhtml"]);
  expect(model.warnings).toEqual([]);
  expect(model.trash).toEqual([]);
  const body = await readFile(join(root, "OEBPS", "text", "chapter-001.xhtml"), "utf8");
  expect(body).toContain('<link rel="stylesheet" type="text/css" href="../styles/style.css"/>');
  expect(body).toContain("<h1>나의 첫 책</h1>");
});

test("제목에 폴더에 쓸 수 없는 문자가 있어도 제목은 그대로이고 폴더는 만들어진다 (AC-01-03)", async ({}, info) => {
  const location = info.outputPath("위치");
  await mkdir(location, { recursive: true });
  for (const [title, folder] of [['제목: "부제" <1>?', '제목_ _부제_ _1__'], ["CON", "CON_"], ["끝에 마침표.", "끝에 마침표"], ["", "새로운 책"]]) {
    const result = await createProject(createNodeLocation(location), { title, createdBy: "test" });
    if (!result.ok) throw new Error(`${title}: ${result.error.code}`);
    expect(result.value.model.book.title).toBe(title || "새로운 책");
    expect((await stat(join(location, folder))).isDirectory(), folder).toBe(true);
  }
  const escaped = await createProject(createNodeLocation(location), { title: "A & B <책>", folderName: "escape", createdBy: "test" });
  expect(escaped.ok && escaped.value.model.book.title).toBe("A & B <책>");
});

test("같은 이름의 폴더가 있으면 덮어쓰지 않고 다른 이름으로 다시 만들 수 있다 (AC-01-04)", async ({}, info) => {
  const location = info.outputPath("위치");
  await writeTree(join(location, "내 책"), { "원고.txt": "지우면 안 됨" });
  const before = await snapshot(join(location, "내 책"));
  const port = createNodeLocation(location);
  const result = await createProject(port, { title: "내 책", createdBy: "test" });
  expect(result).toEqual({ ok: false, error: { code: "FOLDER_EXISTS", path: "내 책" } });
  expect(await snapshot(join(location, "내 책"))).toEqual(before);
  expect((await createProject(port, { title: "내 책", folderName: "내 책 2", createdBy: "test" })).ok).toBe(true);
  expect((await readdir(location)).sort()).toEqual(["내 책", "내 책 2"]);
  expect((await createProject(port, { title: "책", folderName: "../밖", createdBy: "test" })).ok).toBe(false);
});

test("만들기에 실패하면 만들다 만 폴더를 남기지 않는다 (AC-01-06)", async ({}, info) => {
  const location = info.outputPath("위치");
  await mkdir(location, { recursive: true });
  let writes = 0;
  const port = createNodeLocation(location, { io: { open: async (...args: Parameters<typeof import("node:fs/promises").open>) => {
    if (++writes === 4) throw Object.assign(new Error("full"), { code: "ENOSPC" });
    return (await import("node:fs/promises")).open(...args);
  } } });
  const result = await createProject(port, { title: "실패", createdBy: "test" });
  expect(result.ok || result.error.code).toBe("NO_SPACE");
  expect(await readdir(location)).toEqual([]);
});

test("저장된 폴더를 옮기거나 이름을 바꿔 열어도 같은 책이다 (AC-01-07, 09)", async ({}, info) => {
  const location = info.outputPath("위치");
  await mkdir(location, { recursive: true });
  const created = await createProject(createNodeLocation(location), { title: "옮길 책", createdBy: "test" });
  if (!created.ok) throw new Error(created.error.code);
  await mkdir(join(location, "다른 곳"));
  await rename(join(location, "옮길 책"), join(location, "다른 곳", "이름 바꾼 책"));
  const reopened = await openProject(createNodeFs(join(location, "다른 곳", "이름 바꾼 책")));
  if (!reopened.ok) throw new Error(reopened.error.code);
  expect(reopened.value.model).toEqual(created.value.model);
});

test("프로젝트가 아닌 폴더는 이유를 알리고 아무것도 만들지 않는다 (AC-01-10)", async ({}, info) => {
  const empty = info.outputPath("빈 폴더");
  await mkdir(empty, { recursive: true });
  expect(await openProject(createNodeFs(empty))).toEqual({ ok: false, error: { code: "NOT_A_PROJECT" } });
  expect(await readdir(empty)).toEqual([]);
  const other = info.outputPath("다른 폴더");
  await writeTree(other, { "content.opf": opf("", ""), "메모.txt": "그대로" });
  const before = await snapshot(other);
  expect(await openProject(createNodeFs(other))).toEqual({ ok: false, error: { code: "NOT_A_PROJECT" } });
  expect(await snapshot(other)).toEqual(before);
});

test("OPF를 읽을 수 없으면 열지 않는다 (AC-01-11)", async () => {
  const cases: Record<string, string>[] = [
    { "META-INF/container.xml": "<container" },
    { "META-INF/container.xml": container("OEBPS/content.opf") },
    { "META-INF/container.xml": container("OEBPS/content.opf"), "OEBPS/content.opf": "<package><metadata></package>" },
    { "META-INF/container.xml": container("OEBPS/content.opf"), "OEBPS/content.opf": "<other/>" },
    { "META-INF/container.xml": container("../content.opf"), "content.opf": opf("", "") },
  ];
  for (const files of cases) {
    const result = await openProject(createMemoryFs(memoryFiles(files)));
    expect(result.ok || result.error.code, JSON.stringify(files)).toBe("OPF_UNREADABLE");
  }
});

test("순서에 적힌 파일이 없어도 열리고 없는 파일을 알린다 (AC-01-12)", async () => {
  const result = await openProject(createMemoryFs(memoryFiles({
    "META-INF/container.xml": container("content.opf"),
    "content.opf": opf('<item id="a" href="a.xhtml" media-type="application/xhtml+xml"/><item id="b" href="b.xhtml" media-type="application/xhtml+xml"/>', '<itemref idref="a"/><itemref idref="b"/>'),
    "a.xhtml": "<html/>",
  })));
  if (!result.ok) throw new Error(result.error.code);
  expect(result.value.model.warnings).toContainEqual({ code: "MISSING_FILES", paths: ["b.xhtml"] });
  expect(result.value.model.files.find((file) => file.path === "b.xhtml")).toMatchObject({ missing: true, role: "body", editable: false });
  expect(result.value.model.spine).toEqual(["a.xhtml", "b.xhtml"]);
});

test("더 새 버전이 만든 책은 열지 않고 폴더를 바꾸지 않는다 (AC-01-13)", async ({}, info) => {
  const root = info.outputPath("새 버전 책");
  await writeTree(root, {
    "META-INF/container.xml": container("content.opf"), "content.opf": opf("", ""),
    ".epub-studio/project.json": JSON.stringify({ formatVersion: 99, future: true }),
  });
  const before = await snapshot(root);
  expect(await openProject(createNodeFs(root))).toEqual({ ok: false, error: { code: "NEWER_FORMAT", path: ".epub-studio/project.json" } });
  expect(await snapshot(root)).toEqual(before);
  await writeFile(join(root, ".epub-studio", "project.json"), "{broken");
  expect((await openProject(createNodeFs(root)))).toEqual({ ok: false, error: { code: "APP_META_UNREADABLE", path: ".epub-studio/project.json" } });
});

test("직접 푼 EPUB 폴더도 열리고 열기만으로는 아무것도 바뀌지 않는다 (AC-01-14)", async ({}, info) => {
  const root = info.outputPath("직접 푼 책");
  await writeTree(root, {
    mimetype: "application/epub+zip",
    "META-INF/container.xml": container("book/package.opf"),
    "book/package.opf": opf([
      '<item id="c1" href="Text/chapter%2001.xhtml" media-type="application/xhtml+xml"/>',
      '<item id="ap" href="Text/appendix.xhtml" media-type="application/xhtml+xml"/>',
      '<item id="css" href="Styles/main.css" media-type="text/css"/>',
      '<item id="cover" href="Images/cover.jpg" media-type="image/jpeg"/>',
      '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',
      '<item id="font" href="Fonts/a.otf" media-type="font/otf"/>',
      '<item id="web" href="https://example.com/x.css" media-type="text/css"/>',
      '<item id="out" href="../../outside.css" media-type="text/css"/>',
    ].join(""), '<itemref idref="c1"/><itemref idref="ap" linear="no"/>'),
    "book/Text/chapter 01.xhtml": "<html/>", "book/Text/appendix.xhtml": "<html/>", "book/Styles/main.css": "p{}",
    "book/Images/cover.jpg": "jpg", "book/toc.ncx": "<ncx/>", "book/Fonts/a.otf": "otf", "book/notes.txt": "메모",
  });
  const before = await snapshot(root);
  const result = await openProject(createNodeFs(root));
  if (!result.ok) throw new Error(result.error.code);
  expect(await snapshot(root)).toEqual(before);
  const { model } = result.value;
  expect(model.book).toEqual({ title: "푼 책", author: "작가", language: "ko", identifier: "isbn-1", epubVersion: "2" });
  expect(model.opfPath).toBe("book/package.opf");
  const role = Object.fromEntries(model.files.map((file) => [file.path, [file.role, file.displayName, ...file.marks]]));
  expect(role).toEqual({
    "book/Text/chapter 01.xhtml": ["body", "chapter 01.xhtml"],
    "book/Text/appendix.xhtml": ["body", "appendix.xhtml"],
    "META-INF/container.xml": ["unmanaged", "container.xml"],
    "book/Fonts/a.otf": ["unmanaged", "a.otf"],
    "book/Images/cover.jpg": ["image", "cover.jpg", "cover"],
    "book/Styles/main.css": ["style", "main.css"],
    "book/notes.txt": ["unmanaged", "notes.txt"],
    "book/package.opf": ["unmanaged", "package.opf", "opf"],
    "book/toc.ncx": ["unmanaged", "toc.ncx", "ncx"],
    mimetype: ["unmanaged", "mimetype"],
  });
  expect(model.files.find((file) => file.path === "book/Text/appendix.xhtml")?.linear).toBe(false);
  expect(model.spine).toEqual(["book/Text/chapter 01.xhtml", "book/Text/appendix.xhtml"]);
  expect(model.warnings).toEqual([
    { code: "REMOTE_RESOURCE", paths: ["https://example.com/x.css"] },
    { code: "HREF_OUTSIDE", paths: ["../../outside.css"] },
  ]);
});

test("휴지통 항목 가운데 끝나지 않은 삭제는 무시한다 (5.5)", async () => {
  const entry = (id: string, originalPath: string) => ({
    id, originalPath, role: "body", displayName: null, deletedAt: "2026-12-09T00:00:00Z", storedName: "x.xhtml", size: 1, manifest: null, spine: null,
  });
  const result = await openProject(createMemoryFs(memoryFiles({
    "META-INF/container.xml": container("content.opf"),
    "content.opf": opf('<item id="a" href="a.xhtml" media-type="application/xhtml+xml"/>', '<itemref idref="a"/>'),
    "a.xhtml": "<html/>", "b.xhtml": "<html/>",
    ".epub-studio/project.json": JSON.stringify({ formatVersion: 1, createdBy: "t", origin: { kind: "folder" }, displayNames: {}, trash: [
      entry("11111111-1111-4111-8111-111111111111", "a.xhtml"),
      entry("22222222-2222-4222-8222-222222222222", "b.xhtml"),
      entry("33333333-3333-4333-8333-333333333333", "c.xhtml"),
    ] }),
  })));
  if (!result.ok) throw new Error(result.error.code);
  expect(result.value.model.trash.map((item) => item.originalPath)).toEqual(["b.xhtml", "c.xhtml"]);
  expect(result.value.model.files.find((file) => file.path === "b.xhtml")?.role).toBe("unmanaged");
});
