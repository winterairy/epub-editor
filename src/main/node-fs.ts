// FsPort의 실제 파일 구현(design.md 4.1의 4, 5.3). 모든 읽기·쓰기 직전에 경로를 검증한다.

import * as fsp from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { FsError, type FsFile, type FsPort, type FsStat, type LocationPort } from "../core/fs-port";
import { APP_DIR, checkComponent, checkRelPath } from "../shared/paths";
import { MAX_TOTAL_PATH } from "../shared/limits";

/** 테스트가 실패를 주입할 수 있도록 쓰는 함수 몇 개를 바꿔 끼울 수 있게 한다. */
export type NodeIo = Pick<typeof fsp, "rename" | "open" | "unlink" | "rm" | "mkdir">;

type Options = {
  io?: Partial<NodeIo>;
  platform?: NodeJS.Platform;
  retryDelays?: number[];
  /** 247자 검사에 쓸 뿌리 길이. 임시 이름으로 만드는 중에는 확정될 이름의 길이로 검사한다. */
  rootLength?: number;
};

const RETRY_CODES = new Set(["EPERM", "EBUSY", "EACCES"]);
const DEFAULT_DELAYS = [100, 200, 300, 400, 500]; // 합계 약 1.5초

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const errno = (error: unknown) => (error as NodeJS.ErrnoException | null)?.code;

/** Node 오류를 4.2의 코드로 바꾼다(5.3의 4). */
function mapError(error: unknown, rel?: string): FsError {
  if (error instanceof FsError) return error;
  switch (errno(error)) {
    case "ENOSPC": return new FsError("NO_SPACE", rel);
    case "EACCES": case "EPERM": return new FsError("NO_PERMISSION", rel);
    case "EROFS": return new FsError("READ_ONLY", rel);
    case "EBUSY": return new FsError("FILE_LOCKED", rel);
    case "ENAMETOOLONG": return new FsError("PATH_TOO_LONG", rel);
    default: return new FsError("IO_ERROR", rel, errno(error));
  }
}

export function createNodeFs(root: string, options: Options = {}): FsPort {
  const io: NodeIo = { rename: fsp.rename, open: fsp.open, unlink: fsp.unlink, rm: fsp.rm, mkdir: fsp.mkdir, ...options.io };
  const windows = (options.platform ?? process.platform) === "win32";
  const delays = options.retryDelays ?? DEFAULT_DELAYS;
  const absRoot = path.resolve(root);
  const rootLength = options.rootLength ?? absRoot.length;
  const same = (a: string, b: string) => (windows ? a.toLowerCase() === b.toLowerCase() : a === b);
  const inside = (child: string, parent: string) =>
    same(child, parent) || (windows ? child.toLowerCase() : child).startsWith((windows ? parent.toLowerCase() : parent) + path.sep);

  async function rootExists() {
    try {
      return (await fsp.stat(absRoot)).isDirectory();
    } catch {
      return false;
    }
  }

  /** 4.1의 4: 문자열 규칙 → resolve 결과가 뿌리 안 → 실제로 있는 가장 깊은 상위 폴더의 realpath가 뿌리 안 → 대상이 링크가 아님. */
  async function resolveSafe(rel: string): Promise<string> {
    const problem = checkRelPath(rel, rootLength);
    if (problem) throw new FsError(problem.code, rel, problem.detail);
    const target = path.resolve(absRoot, ...rel.split("/"));
    if (!inside(target, absRoot) || same(target, absRoot)) throw new FsError("PATH_REJECTED", rel, "OUTSIDE");
    let realRoot: string;
    try {
      realRoot = await fsp.realpath(absRoot);
    } catch {
      throw new FsError("FOLDER_MISSING");
    }
    let ancestor = path.dirname(target);
    for (;;) {
      try {
        const real = await fsp.realpath(ancestor);
        if (!inside(real, realRoot)) throw new FsError("PATH_REJECTED", rel, "LINK_OUTSIDE");
        break;
      } catch (error) {
        if (error instanceof FsError) throw error;
        if (errno(error) !== "ENOENT") throw mapError(error, rel);
        ancestor = path.dirname(ancestor);
      }
    }
    try {
      if ((await fsp.lstat(target)).isSymbolicLink()) throw new FsError("PATH_REJECTED", rel, "LINK");
    } catch (error) {
      if (error instanceof FsError) throw error;
      if (errno(error) !== "ENOENT") throw mapError(error, rel);
    }
    return target;
  }

  async function guard<T>(rel: string | undefined, run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (!(error instanceof FsError) && !(await rootExists())) throw new FsError("FOLDER_MISSING", rel);
      throw mapError(error, rel);
    }
  }

  async function writeExclusive(target: string, bytes: Uint8Array) {
    const handle = await io.open(target, "wx");
    try {
      await handle.writeFile(bytes);
      await handle.sync();
    } finally {
      await handle.close();
    }
  }

  return {
    displayPath: absRoot,
    rootLength,
    readBytes: (rel) => guard(rel, async () => {
      const target = await resolveSafe(rel);
      return new Uint8Array(await fsp.readFile(target));
    }),
    stat: (rel) => guard(rel, async (): Promise<FsStat | null> => {
      const target = await resolveSafe(rel);
      try {
        const info = await fsp.lstat(target);
        return { kind: info.isDirectory() ? "dir" : "file", size: info.size, mtimeMs: info.mtimeMs };
      } catch (error) {
        if (errno(error) === "ENOENT") return null;
        throw error;
      }
    }),
    listFiles: () => guard(undefined, async () => {
      if (!(await rootExists())) throw new FsError("FOLDER_MISSING");
      const files: FsFile[] = [];
      const walk = async (dir: string, prefix: string) => {
        for (const entry of await fsp.readdir(dir, { withFileTypes: true })) {
          const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
          const full = path.join(dir, entry.name);
          if (entry.isSymbolicLink()) continue;
          if (entry.isDirectory()) await walk(full, rel);
          else if (entry.isFile()) files.push({ path: rel, size: (await fsp.lstat(full)).size });
        }
      };
      await walk(absRoot, "");
      return files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
    }),
    writeNew: (rel, bytes) => guard(rel, async () => {
      const target = await resolveSafe(rel);
      await io.mkdir(path.dirname(target), { recursive: true });
      try {
        await writeExclusive(target, bytes);
      } catch (error) {
        if (errno(error) === "EEXIST") throw new FsError("NAME_COLLISION", rel, "DUPLICATE");
        await io.unlink(target).catch(() => {});
        throw error;
      }
    }),
    replace: (rel, bytes) => guard(rel, async () => {
      const target = await resolveSafe(rel);
      const tmpDir = path.join(absRoot, APP_DIR, "tmp");
      await io.mkdir(tmpDir, { recursive: true });
      const tmp = path.join(tmpDir, randomUUID());
      try {
        await writeExclusive(tmp, bytes);
      } catch (error) {
        await io.unlink(tmp).catch(() => {});
        throw error;
      }
      for (let attempt = 0; ; attempt++) {
        try {
          await io.rename(tmp, target);
          return;
        } catch (error) {
          if (RETRY_CODES.has(errno(error) ?? "") && attempt < delays.length) {
            await sleep(delays[attempt]);
            continue;
          }
          await io.unlink(tmp).catch(() => {});
          if (RETRY_CODES.has(errno(error) ?? "")) {
            const readOnly = await fsp.stat(target).then((info) => (info.mode & 0o200) === 0, () => false);
            throw new FsError(readOnly ? "READ_ONLY" : "FILE_LOCKED", rel);
          }
          throw error;
        }
      }
    }),
    remove: (rel) => guard(rel, async () => {
      await io.unlink(await resolveSafe(rel));
    }),
    removeDir: (rel) => guard(rel, async () => {
      await io.rm(await resolveSafe(rel), { recursive: true, force: true });
    }),
  };
}

/** 사용자가 고른 위치에 묶인 접근. 새 폴더는 숨긴 임시 이름으로 만든 뒤 이름을 바꿔 확정한다. */
export function createNodeLocation(location: string, options: Options = {}): LocationPort {
  const absLocation = path.resolve(location);
  const io: NodeIo = { rename: fsp.rename, open: fsp.open, unlink: fsp.unlink, rm: fsp.rm, mkdir: fsp.mkdir, ...options.io };
  function checkName(name: string) {
    const problem = checkComponent(name);
    if (problem) throw new FsError(problem.code, name, problem.detail);
    if (absLocation.length + 1 + name.length > MAX_TOTAL_PATH) throw new FsError("PATH_TOO_LONG", name, "TOTAL");
  }
  const exists = async (name: string) => {
    checkName(name);
    return fsp.lstat(path.join(absLocation, name)).then(() => true, (error) => {
      if (errno(error) === "ENOENT") return false;
      throw mapError(error, name);
    });
  };
  return {
    displayPath: absLocation,
    exists,
    async createFolder(name, build) {
      if (await exists(name)) throw new FsError("FOLDER_EXISTS", name);
      const temp = path.join(absLocation, `.epub-studio-new-${randomUUID()}`);
      try {
        await io.mkdir(temp);
      } catch (error) {
        if (errno(error) === "ENOENT") throw new FsError("FOLDER_MISSING");
        throw mapError(error);
      }
      try {
        await build(createNodeFs(temp, { ...options, rootLength: absLocation.length + 1 + name.length }));
        // POSIX의 rename은 빈 폴더를 덮어쓰므로 바로 앞에서 한 번 더 확인한다. Windows의 rename은 있으면 실패한다.
        if (await exists(name)) throw new FsError("FOLDER_EXISTS", name);
        const target = path.join(absLocation, name);
        await io.rename(temp, target);
        return createNodeFs(target, options);
      } catch (error) {
        await io.rm(temp, { recursive: true, force: true }).catch(() => {});
        throw mapError(error, error instanceof FsError ? error.path : undefined);
      }
    },
  };
}
