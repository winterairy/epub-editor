// ZIP 목록 읽기와 항목 풀기(design.md 6.2, 6.3, ADR-08). 목록은 중앙 디렉터리를 직접 읽고, 압축 해제에만 fflate를 쓴다.
// fflate가 넘겨주는 항목 정보에는 암호화 표시와 이름 인코딩 표시가 없어 직접 읽는다.

import { inflateSync } from "fflate";

export type ZipEntry = {
  /** 이름(UTF-8로 해석). 해석할 수 없으면 null. */
  name: string | null;
  isDir: boolean;
  /** 일반 목적 비트. 비트 0 = 암호화, 비트 11 = 이름이 UTF-8. */
  flags: number;
  method: number;
  compressedSize: number;
  size: number;
  localOffset: number;
};

export type ZipProblem =
  | { code: "NOT_EPUB"; detail: "EMPTY" | "NO_EOCD" }
  | { code: "EPUB_DAMAGED"; detail: "DIRECTORY" | "ENTRY" | "LENGTH" }
  | { code: "EPUB_UNSUPPORTED_ZIP"; detail: "ZIP64" | "MULTI_DISK" | "METHOD" };

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;
const ZIP64_LOCATOR = 0x07064b50;
const utf8 = new TextDecoder("utf-8", { fatal: true });

const u16 = (view: DataView, at: number) => view.getUint16(at, true);
const u32 = (view: DataView, at: number) => view.getUint32(at, true);

/** 끝 기록(EOCD)을 찾는다. 주석은 최대 65,535바이트라 그 범위만 뒤에서부터 본다. */
function findEocd(view: DataView): number {
  const last = view.byteLength - 22;
  const first = Math.max(0, last - 0xffff);
  for (let at = last; at >= first; at--)
    if (u32(view, at) === EOCD && at + 22 + u16(view, at + 20) === view.byteLength) return at;
  return -1;
}

/** 이름 해석(6.2의 5): ASCII뿐이거나 올바른 UTF-8이면 통과. 다른 인코딩을 추측하지 않는다. */
function decodeName(bytes: Uint8Array): string | null {
  try {
    return utf8.decode(bytes);
  } catch {
    return null;
  }
}

/** 중앙 디렉터리를 읽어 항목 목록을 만든다. 모든 위치·길이가 파일 범위 안인지 확인한다(6.2의 1·2). */
export function readZipDirectory(bytes: Uint8Array): { entries: ZipEntry[] } | { problem: ZipProblem } {
  if (bytes.byteLength === 0) return { problem: { code: "NOT_EPUB", detail: "EMPTY" } };
  if (bytes.byteLength < 22) return { problem: { code: "NOT_EPUB", detail: "NO_EOCD" } };
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocd = findEocd(view);
  if (eocd < 0) return { problem: { code: "NOT_EPUB", detail: "NO_EOCD" } };
  if (eocd >= 20 && u32(view, eocd - 20) === ZIP64_LOCATOR) return { problem: { code: "EPUB_UNSUPPORTED_ZIP", detail: "ZIP64" } };
  const disk = u16(view, eocd + 4);
  const startDisk = u16(view, eocd + 6);
  const onDisk = u16(view, eocd + 8);
  const count = u16(view, eocd + 10);
  const size = u32(view, eocd + 12);
  const offset = u32(view, eocd + 16);
  if (count === 0xffff || size === 0xffffffff || offset === 0xffffffff) return { problem: { code: "EPUB_UNSUPPORTED_ZIP", detail: "ZIP64" } };
  if (disk !== 0 || startDisk !== 0 || onDisk !== count) return { problem: { code: "EPUB_UNSUPPORTED_ZIP", detail: "MULTI_DISK" } };
  if (offset + size > eocd) return { problem: { code: "EPUB_DAMAGED", detail: "DIRECTORY" } };

  const entries: ZipEntry[] = [];
  let at = offset;
  for (let index = 0; index < count; index++) {
    if (at + 46 > offset + size || u32(view, at) !== CENTRAL) return { problem: { code: "EPUB_DAMAGED", detail: "DIRECTORY" } };
    const flags = u16(view, at + 8);
    const method = u16(view, at + 10);
    const compressedSize = u32(view, at + 20);
    const uncompressed = u32(view, at + 24);
    const nameLength = u16(view, at + 28);
    const extraLength = u16(view, at + 30);
    const commentLength = u16(view, at + 32);
    const localOffset = u32(view, at + 42);
    const next = at + 46 + nameLength + extraLength + commentLength;
    if (next > offset + size) return { problem: { code: "EPUB_DAMAGED", detail: "DIRECTORY" } };
    if (compressedSize === 0xffffffff || uncompressed === 0xffffffff || localOffset === 0xffffffff)
      return { problem: { code: "EPUB_UNSUPPORTED_ZIP", detail: "ZIP64" } };
    const name = decodeName(bytes.subarray(at + 46, at + 46 + nameLength));
    // 로컬 머리말과 데이터가 파일 범위(중앙 디렉터리 앞) 안인지 본다.
    if (localOffset + 30 > offset || u32(view, localOffset) !== LOCAL) return { problem: { code: "EPUB_DAMAGED", detail: "ENTRY" } };
    const dataStart = localOffset + 30 + u16(view, localOffset + 26) + u16(view, localOffset + 28);
    if (dataStart + compressedSize > offset) return { problem: { code: "EPUB_DAMAGED", detail: "ENTRY" } };
    entries.push({ name, isDir: name !== null && name.endsWith("/"), flags, method, compressedSize, size: uncompressed, localOffset });
    at = next;
  }
  return { entries };
}

/**
 * 항목 하나를 푼다(6.3의 2). deflate는 "선언 크기 + 1바이트" 버퍼에 풀어, 선언을 속인 압축 폭탄도
 * 선언 크기보다 많은 메모리를 쓰지 못하게 한다. 결과 길이가 선언과 다르면 null(손상).
 */
export function extractEntry(bytes: Uint8Array, entry: ZipEntry): Uint8Array | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const dataStart = entry.localOffset + 30 + u16(view, entry.localOffset + 26) + u16(view, entry.localOffset + 28);
  const data = bytes.subarray(dataStart, dataStart + entry.compressedSize);
  let out: Uint8Array;
  if (entry.method === 0) out = data.slice();
  else if (entry.method === 8) {
    try {
      out = inflateSync(data, { out: new Uint8Array(entry.size + 1) });
    } catch {
      return null;
    }
  } else return null;
  return out.length === entry.size ? out : null;
}
