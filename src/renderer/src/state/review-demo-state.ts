import { createStore, useStore } from "zustand";
import type { Doc } from "../lib/documents";

// 내보내기·변경 확인·검증의 데모 상태(design.md 13.3.2). TASK-09·11에서 실제 구현으로 바뀐다.
// 다른 상태와 섞지 않는다.

export type ExportFormat = "EPUB" | "PDF";

type ReviewDemoState = {
  format: ExportFormat;
  // 마지막으로 성공한 내보내기의 내용. 형식과 무관하게 하나만 두며, 내보낸 적이 없으면 null.
  baseline: Record<string, Doc> | null;
  history: string[];
  validated: boolean;
  setFormat: (format: ExportFormat) => void;
  runValidation: () => void;
  // 내보내기 데모: 지금 내용을 기준본으로 두고 기록을 남긴다.
  recordExport: (docs: Doc[]) => void;
  // 새 책을 만들면 기준본·기록·검증 결과를 지운다.
  reset: () => void;
};

export function createReviewDemoState() {
  return createStore<ReviewDemoState>()((set) => ({
    format: "EPUB",
    baseline: null,
    history: [],
    validated: false,
    setFormat: (format) => set({ format }),
    runValidation: () => set({ validated: true }),
    recordExport: (docs) =>
      set((s) => ({
        baseline: Object.fromEntries(docs.map((doc) => [doc.id, { ...doc }])),
        history: [`${s.format} · ${new Date().toLocaleTimeString("ko-KR")} · 출력 흐름 데모 (파일 생성 없음)`, ...s.history],
      })),
    reset: () => set({ baseline: null, history: [], validated: false }),
  }));
}

export const reviewDemoState = createReviewDemoState();

// 구독은 connect/에서만 쓴다. 선택자 없이 부르지 않는다.
export function useReviewDemo<T>(selector: (state: ReviewDemoState) => T): T {
  return useStore(reviewDemoState, selector);
}
