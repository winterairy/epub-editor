import { createStore, useStore } from "zustand";
import type { Activity } from "../components/workbench/ActivityBar";
import type { BookDraft, DialogKind } from "../components/StudioDialogs";
import type { Panel } from "../components/panel/BottomPanel";

// 작업실 화면 상태(design.md 13.3.2): 배치, 탭과 활성 파일, 편집 모드, 대화상자, 안내 문구.
// 배치(크기·표시 여부)는 책이 바뀌어도 남는다. 책의 내용은 여기에 두지 않는다.

export type { Panel };
export type EditMode = "rich" | "code";

export const SIDEBAR_WIDTH = { min: 180, max: 360 } as const;
export const PANEL_HEIGHT = { min: 120, max: 400 } as const;

const SIDEBAR_KEY = "sidebar-width";
const PANEL_KEY = "panel-height";

type WorkbenchValues = {
  activity: Activity;
  sidebarOpen: boolean;
  sidebarWidth: number;
  previewOpen: boolean;
  panel: Panel;
  panelOpen: boolean;
  panelHeight: number;
  // 사이드바를 접거나 활동을 바꿔도 남는다(지금 화면의 동작).
  searchQuery: string;
  tabs: string[];
  /** 미리보기 탭(VS Code와 같음). 사이드바에서 한 번 누른 파일은 이 탭 하나에서 바뀌어 보인다. 고정하면 null. */
  previewId: string | null;
  activeId: string;
  mode: EditMode;
  dialog: DialogKind;
  // 대화상자의 입력값. 템플릿 사이드바가 대화상자를 연 뒤 템플릿을 넣으므로 여기에 둔다(13.7).
  draft: BookDraft;
  notice: string;
};

type WorkbenchActions = {
  // 활동 바 버튼: 같은 활동이면 사이드바를 접거나 펴고, 다른 활동이면 그 활동으로 연다.
  selectActivity: (activity: Activity) => void;
  // 메뉴의 검색·템플릿 명령: 활동을 바꾸고 사이드바를 연다.
  showActivity: (activity: Activity) => void;
  toggleSidebar: () => void;
  closeSidebar: () => void;
  setSidebarWidth: (width: number) => void;
  togglePreview: () => void;
  // 하단 패널을 그 탭으로 연다.
  openPanel: (panel: Panel) => void;
  // 하단 탭을 키보드로 누름: 열린 그 탭이면 접고, 아니면 그 탭으로 연다.
  showPanel: (panel: Panel) => void;
  setPanelOpen: (open: boolean) => void;
  togglePanel: () => void;
  // max는 창 높이에 따라 바뀌는 상한이다.
  setPanelHeight: (height: number, max: number) => void;
  setSearchQuery: (query: string) => void;
  // 고정 탭으로 연다. 탭이 없으면 더하고, 미리보기 탭이었으면 고정한다.
  openDoc: (id: string) => void;
  // 미리보기 탭으로 연다(사이드바에서 한 번 누름). 이미 탭이 있으면 그 탭으로 간다.
  previewDoc: (id: string) => void;
  // 미리보기 탭을 고정한다(두 번 누름, 내용을 고침).
  pinTab: (id: string) => void;
  setActiveId: (id: string) => void;
  // 탭을 닫는다. 활성 탭이었으면 마지막 탭을 연다.
  closeTab: (id: string) => void;
  // 탭 목록과 활성 파일을 통째로 바꾼다(시작, 새 책, 삭제 뒤). previewId는 그중 미리보기 탭.
  setTabs: (tabs: string[], activeId: string, previewId?: string | null) => void;
  setMode: (mode: EditMode) => void;
  // 대화상자를 연다. 포커스 복귀 대상은 여는 순간 적는다(13.7).
  openDialog: (kind: Exclude<DialogKind, null>, draft: Omit<BookDraft, "template">) => void;
  closeDialog: () => void;
  setDraft: (draft: Partial<BookDraft>) => void;
  setNotice: (notice: string) => void;
};

export type WorkbenchState = WorkbenchValues & WorkbenchActions;

// 대화상자를 닫은 뒤 포커스를 돌려줄 요소. 상태 값이 아니라 이 파일의 변수다(13.3.2).
export const dialogReturnFocus: { current: HTMLElement | null } = { current: null };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function readSize(key: string, fallback: number): number {
  try {
    const n = Number(localStorage.getItem(key));
    return n > 0 && Number.isFinite(n) ? n : fallback;
  } catch {
    return fallback;
  }
}

function writeSizes(state: WorkbenchValues) {
  try {
    localStorage.setItem(PANEL_KEY, String(state.panelHeight));
    localStorage.setItem(SIDEBAR_KEY, String(state.sidebarWidth));
  } catch {
    /* Layout remains available in memory. */
  }
}

export function createWorkbenchState() {
  const state = createStore<WorkbenchState>()((set) => ({
    activity: "explorer",
    sidebarOpen: true,
    sidebarWidth: clamp(readSize(SIDEBAR_KEY, 240), SIDEBAR_WIDTH.min, SIDEBAR_WIDTH.max),
    previewOpen: false,
    panel: "changes",
    panelOpen: false,
    panelHeight: clamp(readSize(PANEL_KEY, 220), PANEL_HEIGHT.min, PANEL_HEIGHT.max),
    searchQuery: "",
    tabs: [],
    previewId: null,
    activeId: "",
    mode: "rich",
    dialog: null,
    draft: { title: "", author: "", language: "ko", template: "빈 책" },
    notice: "UI 프로토타입 · 샘플 프로젝트",

    selectActivity: (activity) =>
      set((s) => (s.activity === activity ? { sidebarOpen: !s.sidebarOpen } : { activity, sidebarOpen: true })),
    showActivity: (activity) => set({ activity, sidebarOpen: true }),
    toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
    closeSidebar: () => set({ sidebarOpen: false }),
    setSidebarWidth: (width) => set({ sidebarWidth: clamp(width, SIDEBAR_WIDTH.min, SIDEBAR_WIDTH.max) }),
    togglePreview: () => set((s) => ({ previewOpen: !s.previewOpen })),
    openPanel: (panel) => set({ panel, panelOpen: true }),
    showPanel: (panel) => set((s) => ({ panel, panelOpen: s.panel !== panel || !s.panelOpen })),
    setPanelOpen: (panelOpen) => set({ panelOpen }),
    togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen })),
    setPanelHeight: (height, max) => set({ panelHeight: clamp(height, PANEL_HEIGHT.min, max) }),
    setSearchQuery: (searchQuery) => set({ searchQuery }),
    openDoc: (id) => set((s) => ({ tabs: s.tabs.includes(id) ? s.tabs : [...s.tabs, id], activeId: id, previewId: s.previewId === id ? null : s.previewId })),
    previewDoc: (id) =>
      set((s) => {
        if (s.tabs.includes(id)) return { activeId: id };
        const at = s.previewId === null ? -1 : s.tabs.indexOf(s.previewId);
        const tabs = at < 0 ? [...s.tabs, id] : s.tabs.map((tab, index) => (index === at ? id : tab));
        return { tabs, activeId: id, previewId: id };
      }),
    pinTab: (id) => set((s) => (s.previewId === id ? { previewId: null } : {})),
    setActiveId: (activeId) => set({ activeId }),
    closeTab: (id) =>
      set((s) => {
        const tabs = s.tabs.filter((tab) => tab !== id);
        const previewId = s.previewId === id ? null : s.previewId;
        return id === s.activeId ? { tabs, previewId, activeId: tabs.at(-1) ?? "" } : { tabs, previewId };
      }),
    // previewId를 주지 않으면 지금 미리보기 탭이 남아 있을 때만 그대로 둔다.
    setTabs: (tabs, activeId, previewId) =>
      set((s) => ({ tabs, activeId, previewId: previewId !== undefined ? previewId : s.previewId !== null && tabs.includes(s.previewId) ? s.previewId : null })),
    setMode: (mode) => set({ mode }),
    openDialog: (dialog, draft) => {
      dialogReturnFocus.current = document.activeElement as HTMLElement | null;
      set((s) => ({ dialog, draft: { ...s.draft, ...draft } }));
    },
    closeDialog: () => set({ dialog: null }),
    setDraft: (draft) => set((s) => ({ draft: { ...s.draft, ...draft } })),
    setNotice: (notice) => set({ notice }),
  }));
  // 크기는 바뀔 때마다 지금의 키 그대로 기억한다(persist 미들웨어는 쓰지 않음. 13.3.5).
  writeSizes(state.getState());
  state.subscribe((now, before) => {
    if (now.panelHeight !== before.panelHeight || now.sidebarWidth !== before.sidebarWidth) writeSizes(now);
  });
  return state;
}

export const workbenchState = createWorkbenchState();

// 구독은 connect/에서만 쓴다(13.3.4의 규칙 3). 선택자 없이 부르지 않는다.
export function useWorkbench<T>(selector: (state: WorkbenchState) => T): T {
  return useStore(workbenchState, selector);
}
