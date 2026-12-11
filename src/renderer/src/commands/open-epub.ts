import type { AppError } from "../../../shared/ipc";
import { epubOpenState } from "../state/epub-open-state";
import { projectState } from "../state/project-state";
import { workbenchState } from "../state/workbench-state";
import { projectStore } from "../store";
import { applyOpened, confirmLeave } from "./open-book";

// EPUB 열기 흐름(design.md 6.1, ui-project-storage.md S4): 질문 → 파일 선택 → 위치 확인 → 진행 → 성공하면 책을 연다.

const dialog = () => epubOpenState.getState();
/** 질문에서 "저장 안 함"을 골랐는지. 다음 책이 열리는 데 성공했을 때만 버린다(4.4). */
let discardUnsaved = false;

/** 1단계(위치 확인)로 돌아가 폴더 이름 아래에 보여 줄 오류. 그 밖은 실패 단계로 간다. */
function isLocationProblem(error: AppError, folderName: string): boolean {
  if (["FOLDER_EXISTS", "NO_PERMISSION", "NO_SPACE", "PATH_TOO_LONG", "INVALID_REQUEST"].includes(error.code)) return true;
  // 폴더 이름 자체가 Windows에서 쓸 수 없는 이름인 경우.
  return (error.code === "NAME_INVALID" || error.code === "PATH_REJECTED") && error.path === folderName;
}

async function pick(): Promise<boolean> {
  const picked = await projectStore().epubPick();
  if (!picked) return false;
  dialog().set({ step: "confirm", picked, location: null, folderName: picked.suggestedFolderName, error: null, progress: null, cancelling: false });
  return true;
}

export async function openEpub(): Promise<void> {
  if (projectState.getState().busy || dialog().step !== "closed") return;
  const leave = await confirmLeave("다른 책을 열기");
  if (!leave) return;
  discardUnsaved = leave.discardUnsaved;
  await pick();
}

/** 실패 단계의 "다른 EPUB 고르기"와 무효해진 선택의 "EPUB 다시 고르기". 취소하면 지금 단계에 머문다. */
export async function pickAnotherEpub(): Promise<void> {
  await pick();
}

export async function chooseEpubLocation(): Promise<void> {
  const { picked } = dialog();
  if (!picked) return;
  const location = await projectStore().epubPickLocation({ epubToken: picked.epubToken });
  if (location) dialog().set({ location, error: null });
}

export async function submitEpub(): Promise<void> {
  const { picked, location, folderName, step } = dialog();
  if (!picked || step !== "confirm") return;
  const store = projectStore();
  dialog().set({ step: "progress", error: null, progress: null, cancelling: false });
  const off = store.onEpubProgress((progress) => dialog().set({ progress }));
  projectState.getState().setBusy(true);
  let result;
  try {
    result = await store.epubOpen({
      discardUnsaved, epubToken: picked.epubToken, folderName: folderName.trim() || picked.suggestedFolderName,
      ...(location ? { locationToken: location.locationToken } : {}),
    });
  } finally {
    off();
    projectState.getState().setBusy(false);
  }
  if (result.ok) {
    dialog().set({ step: "closed", picked: null, location: null });
    if (await applyOpened(result)) workbenchState.getState().setNotice(`EPUB을 열었습니다 · ${result.value.displayPath}`);
    return;
  }
  const { error } = result;
  if (error.code === "CANCELLED") {
    dialog().set({ step: "closed", cancelling: false });
    workbenchState.getState().setNotice("EPUB 열기를 취소했습니다. 만들던 폴더는 남기지 않았습니다.");
    return;
  }
  dialog().set({ step: isLocationProblem(error, folderName.trim()) ? "confirm" : "failed", error, cancelling: false });
}

export async function cancelEpub(): Promise<void> {
  if (dialog().step !== "progress" || dialog().cancelling) return;
  dialog().set({ cancelling: true });
  await projectStore().epubCancel();
}

export function closeEpubDialog(): void {
  if (dialog().step === "progress") return;
  dialog().set({ step: "closed", error: null });
}
