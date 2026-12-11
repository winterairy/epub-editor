import { create } from "zustand";
import type { AppError, EpubProgress } from "../../../shared/ipc";

// EPUB 열기 대화상자(ui-project-storage.md S4)의 상태. 단계: 위치 확인 → 진행 → (실패).

export type EpubPicked = { epubToken: string; fileName: string; displayParent: string; suggestedFolderName: string };
export type EpubOpenStep = "closed" | "confirm" | "progress" | "failed";

type EpubOpenState = {
  step: EpubOpenStep;
  picked: EpubPicked | null;
  /** 다른 위치를 골랐으면 그 토큰과 표시 경로. */
  location: { locationToken: string; displayPath: string } | null;
  folderName: string;
  /** 위치 문제(1단계 폴더 이름 아래) 또는 파일 문제(실패 단계)의 오류. */
  error: AppError | null;
  progress: EpubProgress | null;
  cancelling: boolean;
  set: (patch: Partial<Omit<EpubOpenState, "set">>) => void;
};

export const epubOpenState = create<EpubOpenState>((set) => ({
  step: "closed", picked: null, location: null, folderName: "", error: null, progress: null, cancelling: false,
  set: (patch) => set(patch),
}));
export const useEpubOpen = epubOpenState;
