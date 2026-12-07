import { workspaceSchema, type Workspace } from "../../../shared/workspace";
export type { Workspace, TrashDoc } from "../../../shared/workspace";
let opening: Promise<IDBDatabase> | undefined;
let writes: Promise<void> = Promise.resolve();

function database(): Promise<IDBDatabase> {
  if (!opening) {
    opening = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("epub-studio-local", 1);
      let blocked = false;
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains("workspace")) request.result.createObjectStore("workspace");
      };
      request.onsuccess = () => {
        if (blocked) { request.result.close(); return; }
        request.result.onversionchange = () => { request.result.close(); opening = undefined; };
        resolve(request.result);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => { blocked = true; reject(new Error("Local storage is in use by another version")); };
    }).catch((error) => { opening = undefined; throw error; });
  }
  return opening;
}

export async function loadWorkspace(): Promise<Workspace | undefined> {
  if (window.desktop) {
    const value = await window.desktop.loadWorkspace();
    return value === undefined ? undefined : workspaceSchema.parse(value);
  }
  const db = await database();
  const value = await new Promise<unknown>((resolve, reject) => {
    const transaction = db.transaction("workspace", "readonly");
    const request = transaction.objectStore("workspace").get("current");
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
  return value === undefined ? undefined : workspaceSchema.parse(value);
}

export function saveWorkspace(snapshot: Workspace): Promise<void> {
  const write = writes.then(async () => {
    if (window.desktop) { await window.desktop.saveWorkspace(snapshot); return; }
    const db = await database();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("workspace", "readwrite", { durability: "strict" });
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error ?? new Error("Local write aborted"));
      transaction.objectStore("workspace").put(snapshot, "current");
    });
  });
  writes = write.catch(() => {});
  return write;
}
