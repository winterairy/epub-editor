import { test, expect } from "@playwright/test";
import { mkdir, readFile, readdir, stat, symlink, writeFile } from "node:fs/promises";
import * as fsp from "node:fs/promises";
import { join } from "node:path";
import { createNodeFs, createNodeLocation } from "../src/main/node-fs";
import { FsError } from "../src/core/fs-port";

// design.md 4.1의 4(경로 검증)와 5.3(안전한 교체). AC-01-06, 16, 18, 23의 파일 부분.

const bytes = (text: string) => new TextEncoder().encode(text);
const code = async (promise: Promise<unknown>) => {
  try {
    await promise;
  } catch (error) {
    return error instanceof FsError ? error.code : `not FsError: ${error}`;
  }
  return "resolved";
};

async function project(info: { outputPath: (name: string) => string }) {
  const base = info.outputPath("case");
  const root = join(base, "책 프로젝트");
  const outside = join(base, "outside");
  await mkdir(join(root, "OEBPS"), { recursive: true });
  await mkdir(outside, { recursive: true });
  await writeFile(join(root, "OEBPS", "a.xhtml"), "원본");
  await writeFile(join(outside, "secret.txt"), "밖의 파일");
  return { root, outside };
}

test("프로젝트 폴더 밖을 읽거나 쓰라는 요청을 거부한다 (AC-01-23)", async ({}, info) => {
  const { root, outside } = await project(info);
  const fs = createNodeFs(root);
  // 폴더 링크는 junction으로 만든다. Windows에서 권한 없이 만들 수 있어 사용자 PC에 실제로 생기는 종류다.
  // junction이 없는 운영체제에서는 "junction" 인자가 무시되고 일반 심볼릭 링크가 된다.
  await symlink(outside, join(root, "link-dir"), "junction");
  // 파일 심볼릭 링크는 Windows에서 관리자 권한이나 개발자 모드가 있어야 만들 수 있다. 못 만들면 그 검사만 건너뛴다.
  const fileLink = await symlink(join(outside, "secret.txt"), join(root, "link-file.txt")).then(
    () => true,
    (error: NodeJS.ErrnoException) => {
      if (error.code === "EPERM") return false;
      throw error;
    },
  );
  for (const rel of ["../outside/secret.txt", "/etc/passwd", join(outside, "secret.txt"), "C:/Windows/x", "a\\..\\..\\x"])
    expect(await code(fs.readBytes(rel)), rel).toBe("PATH_REJECTED");
  expect(await code(fs.readBytes("link-dir/secret.txt"))).toBe("PATH_REJECTED");
  expect(await code(fs.replace("link-dir/secret.txt", bytes("x")))).toBe("PATH_REJECTED");
  expect(await code(fs.writeNew("link-dir/new.txt", bytes("x")))).toBe("PATH_REJECTED");
  if (fileLink) {
    expect(await code(fs.readBytes("link-file.txt"))).toBe("PATH_REJECTED");
    expect(await code(fs.replace("link-file.txt", bytes("x")))).toBe("PATH_REJECTED");
    expect(await code(fs.remove("link-file.txt"))).toBe("PATH_REJECTED");
  }
  expect(await readFile(join(outside, "secret.txt"), "utf8")).toBe("밖의 파일");
  expect(await readdir(outside)).toEqual(["secret.txt"]);
  expect((await fs.listFiles()).map((file) => file.path)).toEqual(["OEBPS/a.xhtml"]);
});

test("새 파일은 배타 생성하고 교체는 다른 파일을 건드리지 않는다 (AC-01-16)", async ({}, info) => {
  const { root } = await project(info);
  const fs = createNodeFs(root);
  await fs.writeNew("OEBPS/text/새 파일.xhtml", bytes("새 내용"));
  expect(await readFile(join(root, "OEBPS", "text", "새 파일.xhtml"), "utf8")).toBe("새 내용");
  expect(await code(fs.writeNew("OEBPS/a.xhtml", bytes("덮어쓰기")))).toBe("NAME_COLLISION");
  expect(await readFile(join(root, "OEBPS", "a.xhtml"), "utf8")).toBe("원본");
  const before = await stat(join(root, "OEBPS", "text", "새 파일.xhtml"));
  await fs.replace("OEBPS/a.xhtml", bytes("고친 내용"));
  expect(await readFile(join(root, "OEBPS", "a.xhtml"), "utf8")).toBe("고친 내용");
  const after = await stat(join(root, "OEBPS", "text", "새 파일.xhtml"));
  expect(after.mtimeMs).toBe(before.mtimeMs);
  expect(await readdir(join(root, ".epub-studio", "tmp"))).toEqual([]);
  expect(await fs.stat("OEBPS/a.xhtml")).toMatchObject({ kind: "file", size: bytes("고친 내용").length });
  expect(await fs.stat("OEBPS/없음.xhtml")).toBeNull();
});

test("잠긴 파일은 다시 시도한 뒤 FILE_LOCKED로 알리고 원래 내용과 임시 파일을 남기지 않는다 (AC-01-18)", async ({}, info) => {
  const { root } = await project(info);
  let attempts = 0;
  const fs = createNodeFs(root, {
    retryDelays: [1, 1, 1],
    io: { rename: async () => { attempts++; throw Object.assign(new Error("busy"), { code: "EBUSY" }); } },
  });
  expect(await code(fs.replace("OEBPS/a.xhtml", bytes("새 내용")))).toBe("FILE_LOCKED");
  expect(attempts).toBe(4);
  expect(await readFile(join(root, "OEBPS", "a.xhtml"), "utf8")).toBe("원본");
  expect(await readdir(join(root, ".epub-studio", "tmp"))).toEqual([]);
});

test("쓰는 도중 공간이 모자라면 NO_SPACE로 알리고 반쯤 쓰인 파일을 남기지 않는다 (AC-01-18)", async ({}, info) => {
  const { root } = await project(info);
  const failingOpen: typeof fsp.open = async (...args) => {
    const handle = await fsp.open(...args);
    return Object.assign(Object.create(handle), {
      writeFile: async (data: Uint8Array) => {
        await handle.writeFile(data.subarray(0, 2));
        throw Object.assign(new Error("full"), { code: "ENOSPC" });
      },
      sync: () => handle.sync(),
      close: () => handle.close(),
    });
  };
  const fs = createNodeFs(root, { io: { open: failingOpen } });
  expect(await code(fs.replace("OEBPS/a.xhtml", bytes("아주 긴 새 내용")))).toBe("NO_SPACE");
  expect(await readFile(join(root, "OEBPS", "a.xhtml"), "utf8")).toBe("원본");
  expect(await readdir(join(root, ".epub-studio", "tmp"))).toEqual([]);
  expect(await code(fs.writeNew("OEBPS/b.xhtml", bytes("새 파일")))).toBe("NO_SPACE");
  expect(await readdir(join(root, "OEBPS"))).toEqual(["a.xhtml"]);
});

test("프로젝트 폴더가 없어지면 FOLDER_MISSING으로 알린다", async ({}, info) => {
  const fs = createNodeFs(info.outputPath("없는 폴더"));
  expect(await code(fs.readBytes("a.xhtml"))).toBe("FOLDER_MISSING");
  expect(await code(fs.listFiles())).toBe("FOLDER_MISSING");
  expect(await code(fs.replace("a.xhtml", bytes("x")))).toBe("FOLDER_MISSING");
});

test("새 폴더는 다 채운 뒤에만 나타나고 실패하면 아무것도 남기지 않는다 (AC-01-04, 06)", async ({}, info) => {
  const location = info.outputPath("위치");
  await mkdir(join(location, "있는 책"), { recursive: true });
  await writeFile(join(location, "있는 책", "keep.txt"), "그대로");
  const port = createNodeLocation(location);
  expect(await code(port.createFolder("있는 책", async () => {}))).toBe("FOLDER_EXISTS");
  expect(await readFile(join(location, "있는 책", "keep.txt"), "utf8")).toBe("그대로");
  expect(await code(port.createFolder("실패할 책", async (fs) => {
    await fs.writeNew("a.txt", bytes("a"));
    throw Object.assign(new Error("full"), { code: "ENOSPC" });
  }))).toBe("NO_SPACE");
  expect((await readdir(location)).sort()).toEqual(["있는 책"]);
  for (const name of ["a/b", "..", "CON", "끝.", ""]) expect(await code(port.createFolder(name, async () => {})), name).not.toBe("resolved");
  const fs = await port.createFolder("새 책", async (fs) => { await fs.writeNew("mimetype", bytes("application/epub+zip")); });
  expect(await readFile(join(location, "새 책", "mimetype"), "utf8")).toBe("application/epub+zip");
  expect((await fs.listFiles()).map((file) => file.path)).toEqual(["mimetype"]);
  expect((await readdir(location)).sort()).toEqual(["새 책", "있는 책"]);
  expect(await code(createNodeLocation(info.outputPath("없는 위치")).createFolder("책", async () => {}))).toBe("FOLDER_MISSING");
});
