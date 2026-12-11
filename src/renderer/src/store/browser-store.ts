// BrowserStore(design.md 8절): `pnpm run dev:web`에서 core를 renderer 번들 안에서 IndexedDB 가상 폴더 위에 돌린다.
// 대화상자 대체: 폴더 선택은 앱 안의 가상 폴더 목록(browser-picker-state), 이미지 선택은 <input type="file">,
// 창 닫기 보호는 beforeunload.

import { createBackend } from "../../../core/backend";
import { createMemoryFs, createMemoryLocation } from "../../../core/memory-fs";
import type { EpubProgress } from "../../../shared/ipc";
import type { ProjectStore } from "../../../shared/store-api";
import { askBrowserFolder } from "../state/browser-picker-state";
import { openIdbDisk } from "./idb-disk";

/** 사용자 데이터 폴더 자리. 책 폴더 이름과 겹치지 않게 점으로 시작한다(책 폴더 이름은 점으로 시작할 수 있어도 이 이름은 쓰지 않음). */
const USER_DATA = ".user-data";
export const BROWSER_LOCATION = "브라우저 저장소";

function pickFiles(accept: string, multiple = true): Promise<File[] | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = multiple;
    input.accept = accept;
    input.hidden = true;
    const done = (files: File[] | null) => {
      input.remove();
      resolve(files);
    };
    input.addEventListener("change", () => done(Array.from(input.files ?? [])));
    input.addEventListener("cancel", () => done(null));
    document.body.append(input);
    input.click();
  });
}

export async function createBrowserStore(): Promise<ProjectStore> {
  const idb = await openIdbDisk();
  const { disk } = idb;
  if (!disk.has(USER_DATA)) disk.set(USER_DATA, new Map());
  const location = createMemoryLocation(disk, BROWSER_LOCATION, (folder, path, entry) => idb.write(folder, path, entry));
  const folders = () => [...disk.keys()].filter((name) => name !== USER_DATA).sort((a, b) => a.localeCompare(b, "ko"));
  let dirty = false;
  const progressListeners = new Set<(progress: EpubProgress) => void>();
  window.addEventListener("beforeunload", (event) => {
    if (dirty) event.preventDefault();
  });
  const backend = createBackend({
    appVersion: "0.1.0-web",
    caseInsensitive: true,
    userData: createMemoryFs(disk.get(USER_DATA)!, "사용자 데이터", (path, entry) => idb.write(USER_DATA, path, entry)),
    async openFolder(path) {
      const files = disk.get(path);
      if (!files || path === USER_DATA) return null;
      return { fs: createMemoryFs(files, `${BROWSER_LOCATION}/${path}`, (rel, entry) => idb.write(path, rel, entry)), realPath: path };
    },
    location: () => location,
    // 브라우저 UI 모드에는 휴지통이 없어 가상 폴더를 지운다.
    async trashFolder(path) {
      const files = disk.get(path);
      if (!files || path === USER_DATA) return;
      for (const rel of [...files.keys()]) await idb.write(path, rel, null);
      disk.delete(path);
    },
    joinPath: (_parent, name) => name,
    displayPath: (path) => (path ? `${BROWSER_LOCATION}/${path}` : BROWSER_LOCATION),
    async pickFolder(purpose) {
      // 새 책은 가상 위치 하나에만 만든다. 열기는 가상 폴더 목록에서 고른다.
      if (purpose !== "open") return "";
      return askBrowserFolder(folders());
    },
    async pickEpub() {
      const file = (await pickFiles(".epub,application/epub+zip", false))?.[0];
      if (!file) return null;
      // 브라우저 모드의 위치는 가상 위치 하나뿐이다.
      return { name: file.name, parent: "", size: file.size, read: async () => new Uint8Array(await file.arrayBuffer()) };
    },
    emitEpubProgress(progress) {
      for (const listener of progressListeners) listener(progress);
    },
    async pickImages() {
      const files = await pickFiles("image/png,image/jpeg,image/gif,image/webp,image/avif,image/bmp");
      if (!files) return null;
      return Promise.all(files.map(async (file) => ({ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) })));
    },
  });
  const noop = () => () => {};
  return {
    ...backend,
    kind: "browser",
    async setDirty(input) {
      dirty = input.dirty;
      await backend.setDirty(input);
    },
    async closeDecision() {},
    onCloseRequested: noop,
    onEpubProgress(listener) {
      progressListeners.add(listener);
      return () => progressListeners.delete(listener);
    },
  };
}

