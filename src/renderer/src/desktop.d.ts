import type { ProjectStore } from "../../shared/store-api";

declare global {
  interface Window {
    /** Electron의 preload가 노출한 저장 계층. 브라우저 UI 모드에는 없다. store/만 이것을 쓴다(AC-01-53). */
    desktop?: ProjectStore;
  }
}
