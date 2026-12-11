import type { ProjectStore } from "../../../shared/store-api";
import { createBrowserStore } from "./browser-store";

// 실행 환경에 맞는 ProjectStore 하나(design.md 8절). Electron이면 preload의 window.desktop, 아니면 BrowserStore.
let store: ProjectStore | null = null;

export async function initStore(): Promise<ProjectStore> {
  store = window.desktop ?? (await createBrowserStore());
  return store;
}

export function projectStore(): ProjectStore {
  if (!store) throw new Error("ProjectStore가 아직 준비되지 않았습니다");
  return store;
}
