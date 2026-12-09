import { contextBridge, ipcRenderer } from "electron";
import { isCommand, type Command } from "../shared/commands";
import { eventChannels, type EpubProgress } from "../shared/ipc";
import { channelMethods, type ProjectStore } from "../shared/store-api";

// 4.3의 요청 24개를 이름 붙은 함수로만 노출한다. 채널 이름을 받는 범용 invoke·on은 두지 않는다(design.md 1절, 8절).
const requests = Object.fromEntries(
  Object.entries(channelMethods).map(([channel, method]) => [method, (input?: unknown) => ipcRenderer.invoke(channel, input)]),
);

function subscribe<T>(channel: string, accept: (value: unknown) => value is T, listener: (value: T) => void): () => void {
  const handler = (_event: Electron.IpcRendererEvent, value: unknown) => {
    if (accept(value)) listener(value);
  };
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
}

const desktop: ProjectStore = {
  ...(requests as unknown as Omit<ProjectStore, "kind" | "onCommand" | "onCloseRequested" | "onEpubProgress">),
  kind: "electron",
  onCommand: (listener: (command: Command) => void) => subscribe(eventChannels.command, isCommand, listener),
  onCloseRequested: (listener: () => void) => subscribe(eventChannels.closeRequested, (_value): _value is undefined => true, () => listener()),
  onEpubProgress: (listener: (progress: EpubProgress) => void) =>
    subscribe(eventChannels.epubProgress, (value): value is EpubProgress => typeof value === "object" && value !== null, listener),
};

contextBridge.exposeInMainWorld("desktop", desktop);
