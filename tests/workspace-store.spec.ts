import { test, expect } from "@playwright/test";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { createWorkspaceStore } from "../src/main/workspace-store";
import type { Workspace } from "../src/shared/workspace";

test("로컬 파일에 쓴 휴지통을 새 저장소 인스턴스에서 읽는다", async ({}, info) => {
  const directory = info.outputPath('workspace');
  const snapshot: Workspace = {
    version: 1, bookId: 'test-book', book: { title: '테스트 책', author: '', language: 'ko' },
    docs: [], order: ['deleted-page'], structureDirty: true,
    trash: [{ id: 'deleted-page', name: '원고.xhtml', text: '<p>삭제 전 원고</p>', kind: 'html', saved: '', originBookId: 'test-book', originTitle: '테스트 책', originalOrder: ['deleted-page'] }],
  };
  await createWorkspaceStore(directory).save(snapshot);
  await expect(createWorkspaceStore(directory).load()).resolves.toEqual(snapshot);
  const original = await readFile(join(directory, 'workspace-v1.json'), 'utf8');
  expect(() => createWorkspaceStore(directory).save({ version: 999 })).toThrow();
  expect(await readFile(join(directory, 'workspace-v1.json'), 'utf8')).toBe(original);
});

test("손상된 보관 파일을 초기화하거나 덮어쓰지 않는다", async ({}, info) => {
  const directory = info.outputPath('broken-workspace');
  await mkdir(directory, { recursive: true });
  const target = join(directory, 'workspace-v1.json');
  await writeFile(target, '{broken data', 'utf8');
  await expect(createWorkspaceStore(directory).load()).rejects.toThrow();
  expect(await readFile(target, 'utf8')).toBe('{broken data');
});
