// ProjectStore(design.md 8절): renderer가 저장을 쓰는 유일한 길. 4.3의 채널과 같은 입출력을 가진 함수 묶음이다.
// ElectronStore는 preload의 window.desktop을, BrowserStore는 같은 core를 renderer 번들 안에서 부른다.

import type {
  Channel, EpubProgress, FileEntry, ProjectSnapshot, RecentItem, RecoveryState, Result, SaveRequest, SaveResult, StagedImage,
} from "./ipc";
import type { TrashEntry } from "./project-file";

type L = { discardUnsaved: boolean };
type S = { sessionId: string };

export type ReadTextValue = { text: string; hash: string; encoding: string; bom: boolean; eol: "\n" | "\r\n" };

/** 요청·응답 24개. 이름은 채널 이름을 camelCase로 바꾼 것. */
export interface StoreRequests {
  getState(): Promise<{ recent: RecentItem[]; lastOpenId: string | null; appVersion: string }>;
  setDirty(input: { dirty: boolean }): Promise<void>;
  closeDecision(input: { proceed: boolean }): Promise<void>;
  removeRecent(input: { id: string }): Promise<RecentItem[]>;
  pickCreateLocation(): Promise<{ locationToken: string; displayPath: string } | null>;
  createProject(input: L & { title: string; locationToken: string; folderName?: string }): Promise<Result<ProjectSnapshot>>;
  pickAndOpen(input: L): Promise<Result<ProjectSnapshot> | null>;
  openRecent(input: L & { id: string }): Promise<Result<ProjectSnapshot>>;
  closeProject(input: S): Promise<void>;
  /** 열린 프로젝트 폴더를 휴지통으로 보내고(브라우저 UI 모드는 지움) 최근 목록에서 지운 뒤 세션을 닫는다. */
  deleteProject(input: S): Promise<Result<{ displayPath: string }>>;
  /** 주석 페이지 선택을 project.json에 바로 쓴다. null이면 앱이 찾게 둔다. */
  setNotesPage(input: S & { path: string | null }): Promise<Result<null>>;
  save(input: SaveRequest): Promise<SaveResult>;
  readText(input: S & { path: string }): Promise<Result<ReadTextValue>>;
  readBytes(input: S & { ref: { kind: "file"; path: string } | { kind: "staged"; stageId: string } }): Promise<Result<{ bytes: Uint8Array; mediaType: string }>>;
  pickAndStageImages(input: S): Promise<Result<StagedImage[]> | null>;
  trashMove(input: S & { path: string; text?: string; displayName?: string }): Promise<Result<{ entry: TrashEntry; opfHash: string }>>;
  trashRestore(input: S & { id: string }): Promise<Result<{ file: FileEntry; spineIndex: number | null; opfHash: string }>>;
  trashPurge(input: S & { ids: string[] | "all" }): Promise<Result<{ removed: string[] }>>;
  recoveryPut(input: S & { path: string; text: string | null }): Promise<Result<void>>;
  recoveryPutState(input: S & { state: RecoveryState }): Promise<Result<void>>;
  recoveryLoad(input: S): Promise<Result<{ state: RecoveryState; texts: Record<string, string> }>>;
  recoveryDiscard(input: S): Promise<Result<void>>;
  epubPick(): Promise<{ epubToken: string; fileName: string; displayParent: string; suggestedFolderName: string } | null>;
  epubPickLocation(input: { epubToken: string }): Promise<{ locationToken: string; displayPath: string } | null>;
  epubOpen(input: L & { epubToken: string; locationToken?: string; folderName?: string }): Promise<Result<ProjectSnapshot>>;
  epubCancel(): Promise<void>;
}

export interface ProjectStore extends StoreRequests {
  readonly kind: "electron" | "browser";
  onCloseRequested(listener: () => void): () => void;
  onEpubProgress(listener: (progress: EpubProgress) => void): () => void;
}

/** 채널 이름 ↔ 함수 이름. preload와 main이 같은 표를 쓴다. */
export const channelMethods = {
  "app:getState": "getState",
  "app:setDirty": "setDirty",
  "app:closeDecision": "closeDecision",
  "recent:remove": "removeRecent",
  "project:pickCreateLocation": "pickCreateLocation",
  "project:create": "createProject",
  "project:pickAndOpen": "pickAndOpen",
  "project:openRecent": "openRecent",
  "project:close": "closeProject",
  "project:delete": "deleteProject",
  "project:setNotesPage": "setNotesPage",
  "project:save": "save",
  "file:readText": "readText",
  "file:readBytes": "readBytes",
  "image:pickAndStage": "pickAndStageImages",
  "trash:move": "trashMove",
  "trash:restore": "trashRestore",
  "trash:purge": "trashPurge",
  "recovery:put": "recoveryPut",
  "recovery:putState": "recoveryPutState",
  "recovery:load": "recoveryLoad",
  "recovery:discard": "recoveryDiscard",
  "epub:pick": "epubPick",
  "epub:pickLocation": "epubPickLocation",
  "epub:open": "epubOpen",
  "epub:cancel": "epubCancel",
} as const satisfies Record<Channel, keyof StoreRequests>;
