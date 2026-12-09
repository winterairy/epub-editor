// 브라우저 UI 모드의 가상 디스크(design.md 8절). IndexedDB `epub-studio-web`에 둔다.
// 프로토타입의 `epub-studio-local`은 열지 않는다(9절, AC-01-42).
// 시작할 때 전부 메모리로 읽고, 바뀐 파일은 쓰기가 끝날 때까지 기다리며 IndexedDB에 반영한다.

import type { MemoryDisk, MemoryEntry } from "../../../core/memory-fs";

const DB_NAME = "epub-studio-web";
const STORE = "files";

type Row = { root: string; path: string; bytes: Uint8Array; mtimeMs: number };

function request<T>(value: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    value.onsuccess = () => resolve(value.result);
    value.onerror = () => reject(value.error);
  });
}

export type IdbDisk = {
  /** 뿌리(가상 폴더 이름) → 그 아래 파일. */
  disk: MemoryDisk;
  write(root: string, path: string, entry: MemoryEntry | null): Promise<void>;
};

export async function openIdbDisk(): Promise<IdbDisk> {
  const opening = indexedDB.open(DB_NAME, 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore(STORE, { keyPath: ["root", "path"] });
  const db = await request(opening);
  const rows = await request(db.transaction(STORE).objectStore(STORE).getAll() as IDBRequest<Row[]>);
  const disk: MemoryDisk = new Map();
  for (const row of rows) {
    if (!disk.has(row.root)) disk.set(row.root, new Map());
    disk.get(row.root)!.set(row.path, { bytes: new Uint8Array(row.bytes), mtimeMs: row.mtimeMs });
  }
  return {
    disk,
    write(root, path, entry) {
      return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE, "readwrite");
        const store = transaction.objectStore(STORE);
        if (entry) store.put({ root, path, bytes: entry.bytes, mtimeMs: entry.mtimeMs } satisfies Row);
        else store.delete([root, path]);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    },
  };
}
