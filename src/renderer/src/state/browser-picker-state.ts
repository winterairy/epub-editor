import { create } from "zustand";

// 브라우저 UI 모드의 폴더 선택 대화상자(design.md 8절). BrowserStore가 묻고 ConnectedPrompts가 그린다.
type BrowserPickerState = {
  folders: string[] | null;
  resolve: ((folder: string | null) => void) | null;
  answer: (folder: string | null) => void;
};

export const browserPickerState = create<BrowserPickerState>()((set, get) => ({
  folders: null,
  resolve: null,
  answer: (folder) => {
    get().resolve?.(folder);
    set({ folders: null, resolve: null });
  },
}));

export const useBrowserPicker = browserPickerState;

export function askBrowserFolder(folders: string[]): Promise<string | null> {
  return new Promise((resolve) => browserPickerState.setState({ folders, resolve }));
}
