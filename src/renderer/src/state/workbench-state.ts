import { createStore, useStore } from "zustand";
import type { Activity } from "../components/workbench/ActivityBar";

// 화면 배치 상태(design.md 13.3.2). 책이 바뀌어도 남는다.
// 조각 7에서 탭·편집 모드·대화상자·안내 문구가 이 파일에 더해진다.

export type Panel = "changes" | "validation" | "history";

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
};

export type WorkbenchState = WorkbenchValues & WorkbenchActions;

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
