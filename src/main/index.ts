import {
  app,
  BrowserWindow,
  dialog,
  Menu,
  ipcMain,
  type IpcMainInvokeEvent,
  type MenuItemConstructorOptions,
} from "electron";
import { readFile, realpath, stat } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import type { Command } from "../shared/commands";
import { createBackend, type Backend } from "../core/backend";
import { channelInputs, eventChannels, fail, type Channel } from "../shared/ipc";
import { MAX_IMAGE_BYTES } from "../shared/limits";
import { channelMethods } from "../shared/store-api";
import { createNodeFs, createNodeLocation } from "./node-fs";

// 프로토타입의 보관 파일(<userData>/local-workspace/workspace-v1.json)은 읽지도 쓰지도 지우지도 않는다(design.md 9절, AC-01-42).

let mainWindow: BrowserWindow | null = null;
/** 사용자가 닫기를 허락했거나 미저장 변경이 없어 바로 닫는 중인지. */
let allowClose = false;

function createWindow(backend: Backend): BrowserWindow {
  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: join(import.meta.dirname, "../preload/index.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event) => event.preventDefault());
  // 4.4: 미저장 변경이 있으면 닫기를 막고 renderer에 묻게 한다.
  window.on("close", (event) => {
    if (allowClose || !backend.dirty) return;
    event.preventDefault();
    window.webContents.send(eventChannels.closeRequested);
  });
  // renderer가 응답하지 않으면 네이티브 메시지 상자로 묻는다(복구본은 남아 있음).
  window.on("unresponsive", () => {
    const choice = dialog.showMessageBoxSync(window, {
      type: "warning",
      buttons: ["기다리기", "저장하지 않고 닫기"],
      defaultId: 0,
      cancelId: 0,
      message: "EPUB Studio가 응답하지 않습니다.",
      detail: "저장하지 않고 닫아도 마지막 편집은 복구본으로 남아 있어 다음에 책을 열 때 복구할 수 있습니다.",
    });
    if (choice === 1) {
      allowClose = true;
      window.destroy();
    }
  });
  const item = (label: string, command: Command, accelerator?: string): MenuItemConstructorOptions => ({
    label,
    accelerator,
    click: () => window.webContents.send(eventChannels.command, command),
  });
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: "파일",
        submenu: [
          item("새 책…", "new", "CmdOrCtrl+N"),
          item("프로젝트 열기…", "openProject", "CmdOrCtrl+O"),
          item("EPUB 열기…", "openEpub", "CmdOrCtrl+Shift+O"),
          item("최근 프로젝트…", "open"),
          item("DOCX 가져오기…", "import"),
          { type: "separator" },
          item("저장", "save", "CmdOrCtrl+S"),
          item("EPUB/PDF 내보내기…", "export"),
          { role: "quit", label: "종료" },
        ],
      },
      {
        label: "편집",
        submenu: [
          { role: "undo", label: "실행 취소" },
          { role: "redo", label: "다시 실행" },
          { type: "separator" },
          { role: "cut", label: "잘라내기" },
          { role: "copy", label: "복사" },
          { role: "paste", label: "붙여넣기" },
          item("책 전체 검색", "search", "CmdOrCtrl+Shift+F"),
        ],
      },
      {
        label: "보기",
        submenu: [
          item("일반 편집", "rich"),
          item("코드 편집", "code"),
          item("사이드바 표시/숨기기", "sidebar", "CmdOrCtrl+B"),
          item("하단 패널 표시/숨기기", "panel", "CmdOrCtrl+J"),
          item("미리보기 표시/숨기기", "preview"),
        ],
      },
      {
        label: "책",
        submenu: [
          item("메타데이터·표지·목차", "settings"),
          item("템플릿·스타일", "templates"),
        ],
      },
      {
        label: "도구",
        submenu: [
          item("책 검증 (데모)", "validate"),
          item("변경 내용 확인", "changes"),
        ],
      },
      { label: "도움말", submenu: [item("사용 안내·앱 정보", "help")] },
    ]),
  );
  const devUrl = process.env.ELECTRON_RENDERER_URL;
  if (devUrl) void window.loadURL(devUrl);
  else void window.loadFile(join(import.meta.dirname, "../renderer/index.html"));
  return window;
}

function nodeBackend(): Backend {
  const windows = process.platform === "win32";
  return createBackend({
    appVersion: app.getVersion(),
    caseInsensitive: windows,
    userData: createNodeFs(app.getPath("userData")),
    async openFolder(path) {
      try {
        if (!(await stat(path)).isDirectory()) return null;
        const real = await realpath(path);
        return { fs: createNodeFs(real), realPath: real };
      } catch {
        return null;
      }
    },
    location: (path) => createNodeLocation(path),
    joinPath: (parent, name) => join(parent, name),
    displayPath: (path) => path,
    async pickFolder(purpose) {
      if (!mainWindow) return null;
      const result = await dialog.showOpenDialog(mainWindow, {
        title: purpose === "create" ? "새 책을 만들 위치" : purpose === "epub-location" ? "프로젝트 폴더를 만들 위치" : "프로젝트 폴더 열기",
        buttonLabel: purpose === "open" ? "열기" : "이 위치에 만들기",
        properties: ["openDirectory", "createDirectory"],
      });
      return result.canceled || !result.filePaths[0] ? null : result.filePaths[0];
    },
    async pickEpub() {
      if (!mainWindow) return null;
      const result = await dialog.showOpenDialog(mainWindow, {
        title: "EPUB 열기",
        properties: ["openFile"],
        filters: [{ name: "EPUB 전자책", extensions: ["epub"] }],
      });
      const path = result.canceled ? undefined : result.filePaths[0];
      if (!path) return null;
      const size = (await stat(path)).size;
      // 원본은 읽기 전용으로 한 번만 읽는다(AC-14-04). 크기 검사는 core가 읽기 전에 한다.
      return { name: basename(path), parent: dirname(path), size, read: async () => new Uint8Array(await readFile(path)) };
    },
    emitEpubProgress(progress) {
      mainWindow?.webContents.send(eventChannels.epubProgress, progress);
    },
    async pickImages() {
      if (!mainWindow) return null;
      const result = await dialog.showOpenDialog(mainWindow, {
        title: "이미지 추가",
        properties: ["openFile", "multiSelections"],
        filters: [{ name: "이미지", extensions: ["png", "jpg", "jpeg", "gif", "webp", "avif", "bmp"] }],
      });
      if (result.canceled) return null;
      return Promise.all(result.filePaths.map(async (path) => {
        const size = (await stat(path)).size;
        // 한도를 넘는 파일은 읽지 않고 한도보다 큰 빈 바이트로 넘겨 core가 TOO_LARGE로 답하게 한다.
        return { name: basename(path), bytes: size > MAX_IMAGE_BYTES ? new Uint8Array(MAX_IMAGE_BYTES + 1) : new Uint8Array(await readFile(path)) };
      }));
    },
  });
}

const singleInstance = app.requestSingleInstanceLock();
if (!singleInstance) app.quit();
else app.whenReady().then(() => {
  const backend = nodeBackend();
  // 4.1의 5: 발신 창 확인 → 입력 스키마 검증 → 처리.
  function checkSender(event: IpcMainInvokeEvent) {
    if (!mainWindow || event.sender !== mainWindow.webContents || event.senderFrame !== event.sender.mainFrame)
      throw new Error("IPC access denied");
  }
  for (const [channel, method] of Object.entries(channelMethods) as [Channel, (typeof channelMethods)[Channel]][]) {
    ipcMain.handle(channel, async (event, input: unknown) => {
      checkSender(event);
      const parsed = channelInputs[channel].safeParse(input);
      if (!parsed.success) return fail("INVALID_REQUEST");
      if (method === "closeDecision") {
        const { proceed } = parsed.data as { proceed: boolean };
        if (proceed && mainWindow) {
          allowClose = true;
          mainWindow.close();
        }
        return undefined;
      }
      const handler = backend[method] as (value: unknown) => Promise<unknown>;
      return handler(parsed.data);
    });
  }
  mainWindow = createWindow(backend);
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) mainWindow = createWindow(backend);
  });
});
app.on("second-instance", () => {
  const window = BrowserWindow.getAllWindows()[0];
  if (window?.isMinimized()) window.restore();
  window?.focus();
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
