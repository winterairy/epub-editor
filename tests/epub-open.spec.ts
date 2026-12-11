import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { zipSync, strToU8 } from "fflate";
import { createBackend, type PickedEpub, type Platform } from "../src/core/backend";
import { inspectEpub } from "../src/core/epub-inspect";
import { createMemoryFs, createMemoryLocation, type MemoryDisk } from "../src/core/memory-fs";
import { recoveryKey } from "../src/core/recovery";
import { readZipDirectory } from "../src/core/zip-read";
import { createNodeFs, createNodeLocation } from "../src/main/node-fs";
import type { AppError, Result } from "../src/shared/ipc";

// design.md 6절(EPUB 열기), 개발 단위 11. AC-14-01~13, 16~28, 30, 31과 D-19.

const CONTAINER = `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`;
const opf = (extraManifest = "") => `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">urn:uuid:1234</dc:identifier><dc:title>옛 이야기</dc:title><dc:language>ko</dc:language>
  </metadata>
  <manifest>
    <item id="c1" href="text/ch1.xhtml" media-type="application/xhtml+xml"/>
    <item id="css" href="styles/book.css" media-type="text/css"/>${extraManifest}
  </manifest>
  <spine><itemref idref="c1"/></spine>
</package>`;
const CHAPTER = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>1</title></head><body><p class="a">첫 장</p></body></html>`;

type Files = Record<string, string | Uint8Array>;
const baseFiles = (): Files => ({
  mimetype: "application/epub+zip",
  "META-INF/container.xml": CONTAINER,
  "OEBPS/content.opf": opf(),
  "OEBPS/text/ch1.xhtml": CHAPTER,
  "OEBPS/styles/book.css": "p { margin: 0; }\n",
});
/** 순서를 지키는 EPUB. mimetype은 저장(압축 안 함)으로 둔다. */
function makeEpub(files: Files = baseFiles()): Uint8Array {
  const entries: Record<string, [Uint8Array, { level: 0 | 6 }]> = {};
  for (const [path, value] of Object.entries(files))
    entries[path] = [typeof value === "string" ? strToU8(value) : value, { level: path === "mimetype" ? 0 : 6 }];
  return zipSync(entries);
}

/** 중앙 디렉터리 항목 위치들(바이트를 고쳐 손상·위조를 만드는 데 쓴다). */
function centralOffsets(bytes: Uint8Array): number[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = bytes.length - 22;
  while (view.getUint32(eocd, true) !== 0x06054b50) eocd--;
  const offsets: number[] = [];
  let at = view.getUint32(eocd + 16, true);
  for (let i = 0; i < view.getUint16(eocd + 10, true); i++) {
    offsets.push(at);
    at += 46 + view.getUint16(at + 28, true) + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return offsets;
}
function patchEntry(bytes: Uint8Array, name: string, patch: (view: DataView, central: number) => void): Uint8Array {
  const copy = bytes.slice();
  const view = new DataView(copy.buffer);
  for (const at of centralOffsets(copy)) {
    const entryName = new TextDecoder().decode(copy.subarray(at + 46, at + 46 + view.getUint16(at + 28, true)));
    if (entryName === name) patch(view, at);
  }
  return copy;
}

const value = <T>(result: Result<T> | null): T => {
  if (!result?.ok) throw new Error(`실패: ${JSON.stringify(result)}`);
  return result.value;
};
const error = (result: Result<unknown> | null): AppError => {
  if (!result || result.ok) throw new Error(`성공해 버림: ${JSON.stringify(result)}`);
  return result.error;
};

function memoryPlatform(disk: MemoryDisk = new Map(), userData = new Map()) {
  const location = createMemoryLocation(disk, "가상");
  let picked: PickedEpub | null = null;
  let reads = 0;
  const platform: Platform = {
    appVersion: "0.1.0",
    caseInsensitive: true,
    userData: createMemoryFs(userData, "사용자 데이터"),
    async openFolder(path) {
      const files = disk.get(path);
      return files ? { fs: createMemoryFs(files, `가상/${path}`), realPath: path } : null;
    },
    location: () => location,
    joinPath: (_parent, name) => name,
    displayPath: (path) => `가상/${path}`,
    pickFolder: async () => "",
    pickImages: async () => null,
    pickEpub: async () => picked,
  };
  const pickEpub = (bytes: Uint8Array, name = "옛 이야기.epub", size = bytes.length) =>
    (picked = { name, parent: "", size, read: async () => (reads++, bytes) });
  return { platform, disk, userData, pickEpub, reads: () => reads };
}

async function openWith(bytes: Uint8Array, options: { folderName?: string; env?: ReturnType<typeof memoryPlatform> } = {}) {
  const env = options.env ?? memoryPlatform();
  env.pickEpub(bytes);
  const backend = createBackend(env.platform);
  const picked = (await backend.epubPick())!;
  const result = await backend.epubOpen({ discardUnsaved: false, epubToken: picked.epubToken, folderName: options.folderName });
  return { env, backend, picked, result };
}

test("EPUB을 풀어 프로젝트로 열고, 원본은 바꾸지 않는다 (AC-14-01~04, 06)", async () => {
  const bytes = makeEpub();
  const before = bytes.slice();
  const { env, picked, result } = await openWith(bytes);
  expect(picked.fileName).toBe("옛 이야기.epub");
  expect(picked.suggestedFolderName).toBe("옛 이야기");
  const snapshot = value(result);
  expect(snapshot.displayPath).toBe("가상/옛 이야기");
  expect(snapshot.book.title).toBe("옛 이야기");
  expect(snapshot.spine).toEqual(["OEBPS/text/ch1.xhtml"]);
  expect(snapshot.recovery).toBeNull();
  expect(snapshot.warnings).toEqual([]);
  const folder = env.disk.get("옛 이야기")!;
  expect(new TextDecoder().decode(folder.get("OEBPS/text/ch1.xhtml")!.bytes)).toBe(CHAPTER);
  expect(JSON.parse(new TextDecoder().decode(folder.get(".epub-studio/project.json")!.bytes)).origin).toEqual({ kind: "epub", fileName: "옛 이야기.epub" });
  expect(bytes).toEqual(before);
  expect(env.reads()).toBe(1);
  const state = await createBackend(env.platform).getState();
  expect(state.recent.map((item) => item.title)).toEqual(["옛 이야기"]);
});

test("ZIP이 아니거나 container가 없으면 NOT_EPUB이고 폴더를 만들지 않는다 (AC-14-16, 17)", async () => {
  for (const bytes of [new Uint8Array(), strToU8("이건 그냥 글입니다. ZIP이 아닙니다."), makeEpub({ mimetype: "application/epub+zip", "a.txt": "x" })]) {
    const { env, result } = await openWith(bytes);
    expect(error(result).code).toBe("NOT_EPUB");
    expect(env.disk.size).toBe(0);
  }
});

test("OPF를 읽을 수 없거나 ZIP이 잘렸으면 EPUB_DAMAGED (AC-14-16, 17)", async () => {
  const missingOpf = baseFiles();
  delete missingOpf["OEBPS/content.opf"];
  const broken = { ...baseFiles(), "OEBPS/content.opf": "<package><metadata>" };
  for (const bytes of [makeEpub(missingOpf), makeEpub(broken)]) {
    const { env, result } = await openWith(bytes);
    expect(error(result).code).toBe("EPUB_DAMAGED");
    expect(env.disk.size).toBe(0);
  }
  const full = makeEpub();
  const truncated = full.slice(0, full.length - 30);
  expect(["NOT_EPUB", "EPUB_DAMAGED"]).toContain(error((await openWith(truncated)).result).code);
});

test("DRM이 걸렸거나 암호화 표시가 있으면 EPUB_PROTECTED, 글꼴 난독화만 있으면 연다 (AC-14-18, 30)", async () => {
  const encryption = (algorithm: string) => `<?xml version="1.0"?>
<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:enc="http://www.w3.org/2001/04/xmlenc#">
  <enc:EncryptedData><enc:EncryptionMethod Algorithm="${algorithm}"/>
    <enc:CipherData><enc:CipherReference URI="OEBPS/fonts/a.otf"/></enc:CipherData></enc:EncryptedData>
</encryption>`;
  const withFont = (algorithm: string) => makeEpub({
    ...baseFiles(),
    "OEBPS/content.opf": opf('\n    <item id="f" href="fonts/a.otf" media-type="font/otf"/>'),
    "OEBPS/fonts/a.otf": new Uint8Array([1, 2, 3, 4]),
    "META-INF/encryption.xml": encryption(algorithm),
  });
  const drm = await openWith(withFont("http://www.w3.org/2001/04/xmlenc#aes128-cbc"));
  expect(error(drm.result).code).toBe("EPUB_PROTECTED");
  expect(drm.env.disk.size).toBe(0);

  const obfuscated = value((await openWith(withFont("http://www.idpf.org/2008/embedding"))).result);
  expect(obfuscated.warnings).toContainEqual({ code: "OBFUSCATED_FONTS", paths: ["OEBPS/fonts/a.otf"] });
  expect(obfuscated.files.find((file) => file.path === "OEBPS/fonts/a.otf")?.marks).toContain("obfuscated");

  const flagged = patchEntry(makeEpub(), "OEBPS/text/ch1.xhtml", (view, at) => view.setUint16(at + 8, view.getUint16(at + 8, true) | 1, true));
  expect(error((await openWith(flagged)).result).code).toBe("EPUB_PROTECTED");
});

test("한도를 넘으면 어느 한도인지와 값을 알리고 풀지 않는다 (AC-14-21)", async () => {
  const env = memoryPlatform();
  env.pickEpub(makeEpub(), "큰 책.epub", 1024 ** 3 + 1);
  const backend = createBackend(env.platform);
  const picked = (await backend.epubPick())!;
  expect(error(await backend.epubOpen({ discardUnsaved: false, epubToken: picked.epubToken }))).toMatchObject({
    code: "EPUB_LIMIT", detail: "FILE_SIZE", limit: { max: 1024 ** 3, actual: 1024 ** 3 + 1 },
  });
  expect(env.reads()).toBe(0);

  const big = patchEntry(makeEpub(), "OEBPS/styles/book.css", (view, at) => view.setUint32(at + 24, 600 * 1024 ** 2, true));
  expect(error((await openWith(big)).result)).toMatchObject({ code: "EPUB_LIMIT", detail: "ENTRY_SIZE", paths: ["OEBPS/styles/book.css"] });

  const many: Files = baseFiles();
  for (let i = 0; i < 10_000; i++) many[`OEBPS/x/${i}.txt`] = "";
  expect(error((await openWith(makeEpub(many))).result)).toMatchObject({ code: "EPUB_LIMIT", detail: "ENTRY_COUNT", limit: { max: 10_000 } });
});

test("선언한 크기를 속인 항목은 EPUB_DAMAGED로 멈추고 폴더를 남기지 않는다 (AC-14-16, 31)", async () => {
  const lying = patchEntry(makeEpub(), "OEBPS/styles/book.css", (view, at) => view.setUint32(at + 24, 3, true));
  const { env, result } = await openWith(lying);
  expect(error(result)).toMatchObject({ code: "EPUB_DAMAGED", path: "OEBPS/styles/book.css" });
  expect(env.disk.size).toBe(0);
});

test("위험하거나 겹치는 이름은 문제 파일 이름과 함께 거부한다 (AC-14-13, 19, 20)", async () => {
  expect(error((await openWith(makeEpub({ ...baseFiles(), "../밖.txt": "x" }))).result)).toMatchObject({ code: "PATH_REJECTED", path: "../밖.txt" });
  expect(error((await openWith(makeEpub({ ...baseFiles(), "OEBPS/con.txt": "x" }))).result)).toMatchObject({ code: "NAME_INVALID", path: "OEBPS/con.txt" });
  expect(error((await openWith(makeEpub({ ...baseFiles(), "OEBPS/Text/ch1.xhtml": "x" }))).result)).toMatchObject({ code: "NAME_COLLISION", detail: "CASE" });
  expect(error((await openWith(makeEpub({ ...baseFiles(), ".epub-studio/project.json": "{}" }))).result)).toMatchObject({ code: "NAME_COLLISION", detail: "APP_DIR" });
  const badName = patchEntry(makeEpub({ ...baseFiles(), "OEBPS/a.txt": "x" }), "OEBPS/a.txt", (view, at) => view.setUint8(at + 46 + 6, 0xff));
  expect(error((await openWith(badName)).result).code).toBe("NAME_UNDECODABLE");
  expect(readZipDirectory(badName)).toHaveProperty("entries");
});

test("막지 않는 문제는 경고로 알린다 (AC-14-22)", async () => {
  const files = baseFiles();
  const reordered: Files = { "META-INF/container.xml": files["META-INF/container.xml"], mimetype: "text/plain", ...files };
  reordered.mimetype = "text/plain";
  reordered["OEBPS/content.opf"] = opf('\n    <item id="gone" href="text/없음.xhtml" media-type="application/xhtml+xml"/>');
  const snapshot = value((await openWith(makeEpub(reordered))).result);
  expect(snapshot.warnings.map((warning) => warning.code).sort()).toEqual(["MIMETYPE", "MISSING_FILES"]);
  expect(snapshot.warnings.find((warning) => warning.code === "MISSING_FILES")?.paths).toEqual(["OEBPS/text/없음.xhtml"]);
});

test("같은 이름 폴더가 있으면 만들지 않고, 같은 선택으로 이름만 바꿔 다시 연다 (AC-14-23)", async () => {
  const env = memoryPlatform();
  env.disk.set("옛 이야기", new Map());
  const { backend, picked, result } = await openWith(makeEpub(), { env });
  expect(error(result)).toEqual({ code: "FOLDER_EXISTS", path: "옛 이야기" });
  expect(env.disk.get("옛 이야기")!.size).toBe(0);
  const again = value(await backend.epubOpen({ discardUnsaved: false, epubToken: picked.epubToken, folderName: "옛 이야기 2" }));
  expect(again.displayPath).toBe("가상/옛 이야기 2");
  // 성공하면 선택 토큰을 버린다.
  expect(error(await backend.epubOpen({ discardUnsaved: false, epubToken: picked.epubToken, folderName: "셋째" }))).toMatchObject({ code: "INVALID_REQUEST" });
  expect(error(await backend.epubOpen({ discardUnsaved: false, epubToken: "모르는 토큰" })).code).toBe("INVALID_REQUEST");
});

test("풀다가 취소하면 CANCELLED이고 폴더를 남기지 않는다 (AC-14-25, 31)", async () => {
  const files = baseFiles();
  for (let i = 0; i < 300; i++) files[`OEBPS/images/${i}.bin`] = new Uint8Array(2048).fill(i % 256);
  const env = memoryPlatform();
  const progress: string[] = [];
  env.platform.emitEpubProgress = (value) => progress.push(value.phase);
  env.pickEpub(makeEpub(files));
  const backend = createBackend(env.platform);
  const picked = (await backend.epubPick())!;
  const running = backend.epubOpen({ discardUnsaved: false, epubToken: picked.epubToken });
  await new Promise((resolve) => setTimeout(resolve, 5));
  await backend.epubCancel();
  expect(error(await running).code).toBe("CANCELLED");
  expect(env.disk.size).toBe(0);
  expect(progress).toContain("extract");
  // 취소해도 선택은 남아 다시 열 수 있다.
  expect(value(await backend.epubOpen({ discardUnsaved: false, epubToken: picked.epubToken })).book.title).toBe("옛 이야기");
});

test("방금 만든 폴더에는 예전 복구본을 제안하지 않고, 옛 복구본은 지우지 않고 옮겨 둔다 (D-19)", async () => {
  const env = memoryPlatform();
  const key = await recoveryKey("옛 이야기", true);
  env.userData.set(`recovery/${key}/meta.json`, { bytes: strToU8("{}"), mtimeMs: 1 });
  const snapshot = value((await openWith(makeEpub(), { env })).result);
  expect(snapshot.recovery).toBeNull();
  const paths = [...env.userData.keys()];
  expect(paths.some((path) => path.startsWith(`recovery/${key}/`))).toBe(false);
  expect(paths.filter((path) => path.startsWith(`recovery/${key}.archived-`) && path.endsWith("/meta.json"))).toHaveLength(1);
});

test("열기에 실패하면 '저장 안 함'을 골랐어도 열려 있던 책의 복구본이 그대로다 (AC-14-25, AC-01-25)", async () => {
  const env = memoryPlatform();
  const first = await openWith(makeEpub(), { env });
  const opened = value(first.result);
  await first.backend.recoveryPut({ sessionId: opened.sessionId, path: "OEBPS/text/ch1.xhtml", text: "고친 내용" });
  env.pickEpub(strToU8("ZIP 아님"), "망가진.epub");
  const picked = (await first.backend.epubPick())!;
  expect(error(await first.backend.epubOpen({ discardUnsaved: true, epubToken: picked.epubToken })).code).toBe("NOT_EPUB");
  expect(first.backend.current?.sessionId).toBe(opened.sessionId);
  expect(value(await first.backend.recoveryLoad({ sessionId: opened.sessionId })).texts).toEqual({ "OEBPS/text/ch1.xhtml": "고친 내용" });
});

test("실제 폴더에서도 임시 폴더를 남기지 않고 풀고, 실패하면 아무것도 남기지 않는다", async () => {
  const parent = await mkdtemp(join(tmpdir(), "epub-open-"));
  const location = createNodeLocation(parent);
  const inspected = inspectEpub(makeEpub(), parent.length + 1 + "책".length);
  expect(inspected.ok).toBe(true);
  const { extractEpub } = await import("../src/core/epub-open");
  const done = value(await extractEpub(location, "책", makeEpub(), (inspected as { ok: true; value: never }).value, { createdBy: "test", fileName: "책.epub" }));
  expect(done.opened.model.book.title).toBe("옛 이야기");
  expect(await readFile(join(parent, "책", "OEBPS", "text", "ch1.xhtml"), "utf8")).toBe(CHAPTER);
  expect(await readdir(parent)).toEqual(["책"]);
  const lying = patchEntry(makeEpub(), "OEBPS/styles/book.css", (view, at) => view.setUint32(at + 24, 3, true));
  const failed = inspectEpub(lying, 0);
  expect(failed.ok).toBe(true);
  const result = await extractEpub(location, "둘째", lying, (failed as { ok: true; value: never }).value, { createdBy: "test", fileName: "둘째.epub" });
  expect(error(result).code).toBe("EPUB_DAMAGED");
  expect(await readdir(parent)).toEqual(["책"]);
  expect((await stat(join(parent, "책"))).isDirectory()).toBe(true);
  expect(createNodeFs(join(parent, "책")).displayPath).toContain("책");
});

const SAMPLE_DIR = join(process.cwd(), "src", "sample");
test("로컬 표본 EPUB을 모두 연다 (표본이 없으면 건너뜀)", async () => {
  test.skip(!existsSync(SAMPLE_DIR), "src/sample 표본 없음");
  const names = (await readdir(SAMPLE_DIR)).filter((name) => name.toLowerCase().endsWith(".epub"));
  test.skip(names.length === 0, "표본 없음");
  for (const name of names) {
    const bytes = new Uint8Array(await readFile(join(SAMPLE_DIR, name)));
    const env = memoryPlatform();
    env.pickEpub(bytes, name);
    const backend = createBackend(env.platform);
    const picked = (await backend.epubPick())!;
    const result = await backend.epubOpen({ discardUnsaved: false, epubToken: picked.epubToken });
    const snapshot = value(result);
    expect(snapshot.spine.length, name).toBeGreaterThan(0);
    console.log(`${name}: ${snapshot.files.length}개 파일, 본문 ${snapshot.spine.length}개, EPUB ${snapshot.book.epubVersion}, 경고 ${JSON.stringify(snapshot.warnings)}`);
  }
});
