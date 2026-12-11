// EPUB 검사(design.md 6.2). 디스크에 아무것도 쓰지 않고, 하나라도 걸리면 폴더를 만들지 않는다.
// 순서: 파일 크기 → ZIP 구조 → 한도 → 압축 방식·암호화 → 이름 해석 → 경로 규칙·충돌 → .epub-studio → container·OPF → encryption.xml.

import { readContainer, readOpf, CONTAINER_PATH } from "./opf";
import { extractEntry, readZipDirectory, type ZipEntry } from "./zip-read";
import { fail, ok, type AppError, type DETAIL_KEYS, type ProjectWarning, type Result } from "../shared/ipc";
import { EPUB_LIMITS } from "../shared/limits";
import { APP_DIR, checkRelPath, findCollision } from "../shared/paths";
import { decodeText } from "../shared/text-codec";
import { findAll, parseXml } from "../shared/xml-scan";

const MiB = 1024 * 1024;
/** XML 파서에 넣는 크기(6.2의 한도 표). */
const XML_LIMITS = { container: 1 * MiB, opf: 16 * MiB, encryption: 1 * MiB } as const;
export const ENCRYPTION_PATH = "META-INF/encryption.xml";
const ENC_NS = "http://www.w3.org/2001/04/xmlenc#";
/** 글꼴 난독화 알고리즘(6.4). 이것만 있으면 연다. */
const FONT_OBFUSCATION = new Set(["http://www.idpf.org/2008/embedding", "http://ns.adobe.com/pdf/enc#RC"]);

/** 풀 파일 하나. path는 프로젝트 기준 경로. */
export type InspectedFile = { path: string; entry: ZipEntry };
export type Inspected = {
  files: InspectedFile[];
  /** 만들 폴더(빈 폴더 항목 포함). */
  dirs: string[];
  totalSize: number;
  warnings: ProjectWarning[];
  /** 난독화된 글꼴의 경로(6.4). */
  obfuscated: string[];
};

const limitError = (detail: (typeof DETAIL_KEYS)["EPUB_LIMIT"][number], max: number, actual: number | null, paths?: string[]) =>
  ({ ok: false as const, error: { code: "EPUB_LIMIT", detail, limit: { max, actual }, ...(paths ? { paths } : {}) } satisfies AppError });

/** 파일 크기만으로 거르는 첫 검사. 파일을 메모리로 읽기 전에 부른다. */
export function checkEpubFileSize(size: number): Result<void> {
  if (size === 0) return fail("NOT_EPUB", { detail: "EMPTY" });
  if (size > EPUB_LIMITS.fileSize) return limitError("FILE_SIZE", EPUB_LIMITS.fileSize, size);
  return ok(undefined);
}

/** XML로 읽어도 되는 글인지: 크기 한도, UTF-8·UTF-16 해석, 엔티티 선언 없음(엔티티 확장 공격 차단). */
function readXmlText(bytes: Uint8Array | null, max: number): string | null {
  if (!bytes || bytes.length > max) return null;
  const text = decodeText(bytes)?.text;
  if (text === undefined || /<!ENTITY/i.test(text)) return null;
  return text;
}

/**
 * EPUB 바이트를 검사한다. rootLength는 만들 프로젝트 폴더의 절대 경로 길이(247자 검사용, 브라우저 모드는 0).
 * 통과하면 풀 파일 목록과 경고를 돌려준다.
 */
export function inspectEpub(bytes: Uint8Array, rootLength: number): Result<Inspected> {
  // 1. 파일 크기와 끝 기록
  const size = checkEpubFileSize(bytes.byteLength);
  if (!size.ok) return size;
  // 2. ZIP 구조
  const directory = readZipDirectory(bytes);
  if ("problem" in directory) return fail(directory.problem.code, { detail: directory.problem.detail });
  const { entries } = directory;

  // 3. 한도: 항목 수 → 크기의 합 → 항목 하나의 크기
  if (entries.length > EPUB_LIMITS.entryCount) return limitError("ENTRY_COUNT", EPUB_LIMITS.entryCount, entries.length);
  const totalSize = entries.reduce((sum, entry) => sum + entry.size, 0);
  if (totalSize > EPUB_LIMITS.totalSize) return limitError("TOTAL_SIZE", EPUB_LIMITS.totalSize, totalSize);
  const large = entries.filter((entry) => entry.size > EPUB_LIMITS.entrySize);
  if (large.length) return limitError("ENTRY_SIZE", EPUB_LIMITS.entrySize, Math.max(...large.map((entry) => entry.size)), large.map((entry) => entry.name ?? "?"));

  // 4. 암호화 표시와 압축 방식
  if (entries.some((entry) => entry.flags & 1)) return fail("EPUB_PROTECTED", { detail: "ZIP_ENCRYPTED" });
  const badMethod = entries.find((entry) => !entry.isDir && entry.method !== 0 && entry.method !== 8);
  if (badMethod) return fail("EPUB_UNSUPPORTED_ZIP", { detail: "METHOD", path: badMethod.name ?? undefined });

  // 5. 이름 해석
  if (entries.some((entry) => entry.name === null)) return fail("NAME_UNDECODABLE");

  // 6. 경로 규칙과 충돌
  const files: InspectedFile[] = [];
  const dirs: string[] = [];
  for (const entry of entries) {
    const path = entry.isDir ? entry.name!.slice(0, -1) : entry.name!;
    const problem = checkRelPath(path, rootLength);
    if (problem) return fail(problem.code, { path, detail: problem.detail });
    if (entry.isDir) dirs.push(path);
    else files.push({ path, entry });
  }
  // 폴더 항목은 파일 경로에 이미 들어 있는 폴더라 충돌 검사에는 파일만 넣고, 같은 이름의 파일과 폴더 항목은 따로 본다.
  const collision = findCollision(files.map((file) => file.path));
  if (collision) return fail("NAME_COLLISION", { detail: collision.kind, paths: collision.paths });
  const fileKeys = new Map(files.map((file) => [file.path.toUpperCase(), file.path]));
  const clash = dirs.find((dir) => fileKeys.has(dir.toUpperCase()));
  if (clash) return fail("NAME_COLLISION", { detail: "FILE_AND_FOLDER", paths: [fileKeys.get(clash.toUpperCase())!, `${clash}/`] });

  // 7. 앱 전용 폴더 이름과 겹침
  const reserved = [...files.map((file) => file.path), ...dirs].find((path) => path.split("/")[0].toLowerCase() === APP_DIR);
  if (reserved) return fail("NAME_COLLISION", { detail: "APP_DIR", paths: [reserved] });

  // 8. container.xml과 OPF(이 둘만 메모리에서 풀어 확인)
  const byPath = new Map(files.map((file) => [file.path, file.entry]));
  const read = (path: string) => {
    const entry = byPath.get(path);
    return entry ? extractEntry(bytes, entry) : null;
  };
  if (!byPath.has(CONTAINER_PATH)) return fail("NOT_EPUB", { detail: "NO_CONTAINER" });
  const containerText = readXmlText(read(CONTAINER_PATH), XML_LIMITS.container);
  const container = containerText === null ? null : readContainer(containerText);
  if (!container) return fail("EPUB_DAMAGED", { path: CONTAINER_PATH, detail: "CONTAINER" });
  const opfText = readXmlText(read(container.opfPath), XML_LIMITS.opf);
  if (opfText === null || !readOpf(opfText, container.opfPath)) return fail("EPUB_DAMAGED", { path: container.opfPath, detail: "OPF" });

  // 9. encryption.xml(6.4): 글꼴 난독화만 있으면 열고, 그 밖의 암호화가 있으면 거부한다.
  const obfuscated: string[] = [];
  if (byPath.has(ENCRYPTION_PATH)) {
    const encryptionText = readXmlText(read(ENCRYPTION_PATH), XML_LIMITS.encryption);
    const parsed = encryptionText === null ? null : parseXml(encryptionText);
    if (!parsed || "error" in parsed) return fail("EPUB_PROTECTED", { path: ENCRYPTION_PATH, detail: "UNREADABLE" });
    for (const data of findAll(parsed.root, ENC_NS, "EncryptedData")) {
      const algorithm = findAll(data, ENC_NS, "EncryptionMethod")[0]?.attrs.get("Algorithm") ?? "";
      if (!FONT_OBFUSCATION.has(algorithm)) return fail("EPUB_PROTECTED", { path: ENCRYPTION_PATH, detail: "DRM" });
      const uri = findAll(data, ENC_NS, "CipherReference")[0]?.attrs.get("URI");
      if (uri) {
        let path = uri;
        try {
          path = decodeURIComponent(uri);
        } catch {
          // 그대로 쓴다.
        }
        obfuscated.push(path.replace(/^\/+/, ""));
      }
    }
  }

  // 막지 않는 경고(AC-14-22). mimetype 내용, 빠진 파일, rootfile 여러 개는 프로젝트로 읽을 때 붙는다.
  const warnings: ProjectWarning[] = [];
  if (entries[0]?.name !== "mimetype") warnings.push({ code: "MIMETYPE", paths: ["mimetype"] });
  if (obfuscated.length) warnings.push({ code: "OBFUSCATED_FONTS", paths: obfuscated });
  return ok({ files, dirs, totalSize, warnings, obfuscated });
}
