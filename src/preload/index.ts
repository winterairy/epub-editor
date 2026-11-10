import { contextBridge, ipcRenderer } from "electron";
import { isCommand, type Command } from "../shared/commands";
import type { Workspace } from "../shared/workspace";
contextBridge.exposeInMainWorld("desktop", {
  platform: process.platform,
  loadWorkspace: (): Promise<Workspace | undefined> => ipcRenderer.invoke("workspace:load"),
  saveWorkspace: (snapshot: Workspace): Promise<void> => ipcRenderer.invoke("workspace:save", snapshot),
  onCommand(callback: (command: Command) => void) {
    const listener = (_event: Electron.IpcRendererEvent, command: unknown) => {
      if (isCommand(command)) callback(command);
    };
    ipcRenderer.on("editor:command", listener);
    return () => ipcRenderer.removeListener("editor:command", listener);
  },
});
