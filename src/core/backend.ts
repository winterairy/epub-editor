// 4.3의 요청 24개를 처리하는 core 쪽 구현. Electron main과 브라우저 UI 모드(BrowserStore)가 같은 코드를 쓴다(8절).
// 실행 환경마다 다른 것(대화상자, 실제 폴더, 사용자 데이터 폴더)은 Platform으로 받는다.

import type { FsPort, LocationPort } from "./fs-port";
import { createProject, newBookFolderName } from "./new-book";
import { openProject } from "./project";
import { RecoveryStore, recoveryKey } from "./recovery";
import { ProjectSession } from "./session";
import { fail, ok, type ProjectSnapshot, type RecentItem, type Result } from "../shared/ipc";
import { appStateSchema, emptyAppState, type AppState } from "../shared/project-file";
import type { StoreRequests } from "../shared/store-api";
import { encodeText } from "../shared/text-codec";

export interface Platform {
  readonly appVersion: string;
  /** 경로의 대소문자를 구분하지 않는 파일 시스템인지(Windows). 복구본 키와 최근 목록의 중복 판단에 쓴다. */
  readonly caseInsensitive: boolean;
  /** 사용자 데이터 폴더(app-state.json, recovery/). */
  readonly userData: FsPort;
  /** 폴더 경로의 프로젝트 접근. 폴더가 없으면 null. realPath는 정규화한 실제 경로. */
  openFolder(path: string): Promise<{ fs: FsPort; realPath: string } | null>;
  /** 새 책을 만들 위치. */
  location(path: string): LocationPort;
  joinPath(parent: string, name: string): string;
  displayPath(path: string): string;
  pickFolder(purpose: "create" | "open"): Promise<string | null>;
  pickImages(): Promise<{ name: string; bytes: Uint8Array }[] | null>;
}

const APP_STATE = "app-state.json";
const MAX_RECENT = 10;

type Current = { sessionId: string; realPath: string; session: ProjectSession; recovery: RecoveryStore };

export type Backend = Omit<StoreRequests, "closeDecision"> & {
  readonly dirty: boolean;
  /** 열린 세션(테스트와 main의 정리용). */
  readonly current: Current | null;
};

export function createBackend(platform: Platform): Backend {
  let state: AppState | null = null;
  let current: Current | null = null;
  let dirty = false;
  const tokens = new Map<string, string>();
  const same = (a: string, b: string) => (platform.caseInsensitive ? a.toLowerCase() === b.toLowerCase() : a === b);

  async function loadState(): Promise<AppState> {
    if (state) return state;
    const { userData } = platform;
    try {
      if ((await userData.stat(APP_STATE))?.kind === "file") {
        const bytes = await userData.readBytes(APP_STATE);
        let parsed: ReturnType<typeof appStateSchema.safeParse> | null = null;
        try {
          parsed = appStateSchema.safeParse(JSON.parse(new TextDecoder().decode(bytes)));
        } catch {
          parsed = null;
        }
        if (parsed?.success) return (state = parsed.data);
        // 깨진 파일은 사본으로 남기고 빈 상태로 시작한다(3.3).
        await userData.writeNew(`app-state.broken-${Date.now()}.json`, bytes).catch(() => undefined);
      }
    } catch {
      // 읽지 못하면 빈 상태로 시작한다.
    }
    return (state = emptyAppState());
  }

  async function saveState(next: AppState): Promise<void> {
    state = next;
    const bytes = encodeText(`${JSON.stringify(appStateSchema.parse(next), null, 2)}\n`);
    try {
      if ((await platform.userData.stat(APP_STATE))?.kind === "file") await platform.userData.replace(APP_STATE, bytes);
      else await platform.userData.writeNew(APP_STATE, bytes);
    } catch {
      // 최근 목록을 쓰지 못해도 책은 연다.
    }
  }

  async function recentItems(): Promise<RecentItem[]> {
    const { recent } = await loadState();
    return Promise.all(recent.map(async (item) => ({
      id: item.id, title: item.title, displayPath: platform.displayPath(item.path),
      exists: (await platform.openFolder(item.path).catch(() => null)) !== null,
    })));
  }

  async function remember(realPath: string, title: string): Promise<void> {
    const loaded = await loadState();
    const existing = loaded.recent.find((item) => same(item.path, realPath));
    const id = existing?.id ?? crypto.randomUUID();
    const recent = [
      { id, path: realPath, title: title.slice(0, 500), openedAt: new Date().toISOString() },
      ...loaded.recent.filter((item) => item.id !== id),
    ].slice(0, MAX_RECENT);
    await saveState({ ...loaded, recent, lastOpenId: id });
  }

  /** 열기에 성공한 폴더로 세션을 바꾼다(4.4의 3: 읽기 성공 뒤, 새 책의 복구본 확인 전에 이전 복구본을 지움). */
  async function activate(fs: FsPort, realPath: string, discardUnsaved: boolean): Promise<Result<ProjectSnapshot>> {
    const opened = await openProject(fs);
    if (!opened.ok) return opened;
    if (discardUnsaved && current) await current.recovery.discard();
    const recovery = new RecoveryStore(platform.userData, await recoveryKey(realPath, platform.caseInsensitive), fs.displayPath);
    const session = new ProjectSession(fs, opened.value, `epub-studio ${platform.appVersion}`.slice(0, 50));
    const summary = await recovery.summary(async (path) => ((await fs.stat(path))?.kind === "file" ? fs.readBytes(path) : null)).catch(() => null);
    current = { sessionId: crypto.randomUUID(), realPath, session, recovery };
    dirty = false;
    await remember(realPath, opened.value.model.book.title);
    return ok({ ...opened.value.model, sessionId: current.sessionId, displayPath: fs.displayPath, recovery: summary });
  }

  async function openPath(path: string, discardUnsaved: boolean): Promise<Result<ProjectSnapshot>> {
    const folder = await platform.openFolder(path).catch(() => null);
    if (!folder) return fail("FOLDER_MISSING", { path: platform.displayPath(path) });
    return activate(folder.fs, folder.realPath, discardUnsaved);
  }

  function session(sessionId: string): Current | null {
    return current && current.sessionId === sessionId ? current : null;
  }
  const stale = () => fail("STALE_SESSION");

  return {
    get dirty() {
      return dirty;
    },
    get current() {
      return current;
    },
    async getState() {
      const loaded = await loadState();
      return { recent: await recentItems(), lastOpenId: loaded.lastOpenId, appVersion: platform.appVersion };
    },
    async setDirty({ dirty: value }) {
      dirty = value;
    },
    async removeRecent({ id }) {
      const loaded = await loadState();
      await saveState({ ...loaded, recent: loaded.recent.filter((item) => item.id !== id), lastOpenId: loaded.lastOpenId === id ? null : loaded.lastOpenId });
      return recentItems();
    },
    async pickCreateLocation() {
      const path = await platform.pickFolder("create");
      if (path === null) return null;
      const locationToken = crypto.randomUUID();
      tokens.set(locationToken, path);
      return { locationToken, displayPath: platform.displayPath(path) };
    },
    async createProject({ discardUnsaved, title, locationToken, folderName }) {
      const parent = tokens.get(locationToken);
      if (parent === undefined) return fail("INVALID_REQUEST");
      const created = await createProject(platform.location(parent), { title, folderName, createdBy: `epub-studio ${platform.appVersion}`.slice(0, 50) });
      if (!created.ok) return created;
      return openPath(platform.joinPath(parent, newBookFolderName(title, folderName)), discardUnsaved);
    },
    async pickAndOpen({ discardUnsaved }) {
      const path = await platform.pickFolder("open");
      if (path === null) return null;
      return openPath(path, discardUnsaved);
    },
    async openRecent({ discardUnsaved, id }) {
      const item = (await loadState()).recent.find((candidate) => candidate.id === id);
      if (!item) return fail("INVALID_REQUEST");
      return openPath(item.path, discardUnsaved);
    },
    async closeProject({ sessionId }) {
      if (session(sessionId)) current = null;
    },
    async save(request) {
      const open = session(request.sessionId);
      if (!open) return stale();
      const result = await open.session.save(request);
      if (result.ok && result.value.opf.status !== "failed" && result.value.files.every((file) => file.status !== "failed")) {
        await open.recovery.discard();
        if (request.book) await remember(open.realPath, open.session.model.book.title);
      }
      return result;
    },
    async readText({ sessionId, path }) {
      const open = session(sessionId);
      return open ? open.session.readText(path) : stale();
    },
    async readBytes({ sessionId, ref }) {
      const open = session(sessionId);
      return open ? open.session.readBytes(ref) : stale();
    },
    async pickAndStageImages({ sessionId }) {
      if (!session(sessionId)) return stale();
      const files = await platform.pickImages();
      const open = session(sessionId);
      if (!open) return stale();
      if (!files?.length) return null;
      const staged = await open.session.stageImages(files);
      if (staged.ok)
        for (const image of staged.value) {
          const bytes = open.session.stagedBytes(image.stageId);
          if (bytes) await open.recovery.putImage(image, bytes);
        }
      return staged;
    },
    async trashMove({ sessionId, path, text, displayName }) {
      const open = session(sessionId);
      return open ? open.session.trashMove(path, text, displayName) : stale();
    },
    async trashRestore({ sessionId, id }) {
      const open = session(sessionId);
      return open ? open.session.trashRestore(id) : stale();
    },
    async trashPurge({ sessionId, ids }) {
      const open = session(sessionId);
      return open ? open.session.trashPurge(ids) : stale();
    },
    async recoveryPut({ sessionId, path, text }) {
      const open = session(sessionId);
      if (!open) return stale();
      const { fs } = open.session;
      return open.recovery.putText(path, text, async () => ((await fs.stat(path).catch(() => null))?.kind === "file" ? fs.readBytes(path) : null));
    },
    async recoveryPutState({ sessionId, state: recoveryState }) {
      const open = session(sessionId);
      return open ? open.recovery.putState(recoveryState) : stale();
    },
    async recoveryLoad({ sessionId }) {
      const open = session(sessionId);
      if (!open) return stale();
      const loaded = await open.recovery.load();
      if (!loaded.ok) return loaded;
      // 보관해 둔 이미지를 다시 저장 대기로 올린다.
      const { images } = loaded.value;
      if (images.length) await open.session.stageImages(images.map((image) => ({ name: image.displayName, bytes: image.bytes })), images);
      return ok({ state: loaded.value.state, texts: loaded.value.texts });
    },
    async recoveryDiscard({ sessionId }) {
      const open = session(sessionId);
      return open ? open.recovery.discard() : stale();
    },
    // EPUB 열기는 TASK-14. 1단계의 이 Task에서는 대화상자를 열지 않는다.
    async epubPick() {
      return null;
    },
    async epubPickLocation() {
      return null;
    },
    async epubOpen() {
      return fail("INVALID_REQUEST", { detail: "NOT_IMPLEMENTED" });
    },
    async epubCancel() {},
  };
}
