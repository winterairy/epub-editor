// 메모리에 있는 FsPort. core의 테스트와 브라우저 UI 모드(IndexedDB에 담는 가상 폴더)의 바탕으로 쓴다.
// 경로 규칙은 node-fs와 같은 함수로 검사한다. 링크는 없다.

import { FsError, type FsPort, type LocationPort } from "./fs-port";
import { checkComponent, checkRelPath } from "../shared/paths";

export type MemoryEntry = { bytes: Uint8Array; mtimeMs: number };
type Entry = MemoryEntry;
/** 바뀐 파일을 바깥(브라우저 UI 모드의 IndexedDB)에 반영한다. entry가 null이면 지움. 끝날 때까지 기다린다. */
export type MemoryChange = (path: string, entry: Entry | null) => Promise<void>;

/** 가상 디스크: 폴더 경로(위치 기준) → 그 아래 파일들. */
export type MemoryDisk = Map<string, Map<string, Entry>>;

let clock = 0;
const now = () => Math.max(Date.now(), ++clock);

export function createMemoryFs(files: Map<string, Entry> = new Map(), displayPath = "메모리", onChange?: MemoryChange): FsPort {
  /** 바깥 반영이 실패하면 메모리도 되돌리고 IO_ERROR로 알린다(반영되지 않은 조작이 화면에 남지 않게). */
  const changed = async (rel: string, previous: Entry | undefined) => {
    if (!onChange) return;
    try {
      await onChange(rel, files.get(rel) ?? null);
    } catch {
      if (previous) files.set(rel, previous);
      else files.delete(rel);
      throw new FsError("IO_ERROR", rel, "PERSIST");
    }
  };
  const check = (rel: string) => {
    const problem = checkRelPath(rel);
    if (problem) throw new FsError(problem.code, rel, problem.detail);
  };
  const isDir = (rel: string) => [...files.keys()].some((key) => key.startsWith(`${rel}/`));
  return {
    displayPath,
    rootLength: 0,
    async readBytes(rel) {
      check(rel);
      const entry = files.get(rel);
      if (!entry) throw new FsError("IO_ERROR", rel, "ENOENT");
      return entry.bytes.slice();
    },
    async stat(rel) {
      check(rel);
      const entry = files.get(rel);
      if (entry) return { kind: "file", size: entry.bytes.length, mtimeMs: entry.mtimeMs };
      return isDir(rel) ? { kind: "dir", size: 0, mtimeMs: 0 } : null;
    },
    async listFiles() {
      return [...files.entries()].map(([path, entry]) => ({ path, size: entry.bytes.length })).sort((a, b) => (a.path < b.path ? -1 : 1));
    },
    async writeNew(rel, bytes) {
      check(rel);
      const lower = rel.toLowerCase();
      if ([...files.keys()].some((key) => key.toLowerCase() === lower) || isDir(rel)) throw new FsError("NAME_COLLISION", rel, "DUPLICATE");
      const parts = rel.split("/");
      for (let i = 1; i < parts.length; i++) if (files.has(parts.slice(0, i).join("/"))) throw new FsError("IO_ERROR", rel, "ENOTDIR");
      files.set(rel, { bytes: bytes.slice(), mtimeMs: now() });
      await changed(rel, undefined);
    },
    async replace(rel, bytes) {
      check(rel);
      if (isDir(rel)) throw new FsError("IO_ERROR", rel, "EISDIR");
      const previous = files.get(rel);
      files.set(rel, { bytes: bytes.slice(), mtimeMs: now() });
      await changed(rel, previous);
    },
    async remove(rel) {
      check(rel);
      const previous = files.get(rel);
      if (!files.delete(rel)) throw new FsError("IO_ERROR", rel, "ENOENT");
      await changed(rel, previous);
    },
    async removeDir(rel) {
      check(rel);
      for (const key of [...files.keys()])
        if (key.startsWith(`${rel}/`)) {
          const previous = files.get(key);
          files.delete(key);
          await changed(key, previous);
        }
    },
  };
}

/** 가상 위치. 이름 하나가 폴더 하나다. 만들다 실패하면 아무것도 남기지 않는다. */
export function createMemoryLocation(disk: MemoryDisk = new Map(), displayPath = "메모리",
  onChange?: (folder: string, path: string, entry: Entry | null) => Promise<void>): LocationPort & { disk: MemoryDisk } {
  const hook = (folder: string): MemoryChange | undefined => (onChange ? (path, entry) => onChange(folder, path, entry) : undefined);
  const checkName = (name: string) => {
    const problem = checkComponent(name);
    if (problem) throw new FsError(problem.code, name, problem.detail);
  };
  const exists = async (name: string) => {
    checkName(name);
    return [...disk.keys()].some((key) => key.toLowerCase() === name.toLowerCase());
  };
  return {
    disk,
    displayPath,
    exists,
    async createFolder(name, build) {
      if (await exists(name)) throw new FsError("FOLDER_EXISTS", name);
      const files = new Map<string, Entry>();
      await build(createMemoryFs(files, `${displayPath}/${name}`));
      if (await exists(name)) throw new FsError("FOLDER_EXISTS", name);
      disk.set(name, files);
      const change = hook(name);
      if (change) for (const [path, entry] of files) await change(path, entry);
      return createMemoryFs(files, `${displayPath}/${name}`, change);
    },
  };
}

/** 테스트용: 글이나 바이트로 파일 묶음을 만든다. */
export function memoryFiles(entries: Record<string, string | Uint8Array>): Map<string, Entry> {
  return new Map(Object.entries(entries).map(([path, value]) => [
    path, { bytes: typeof value === "string" ? new TextEncoder().encode(value) : value, mtimeMs: now() },
  ]));
}
