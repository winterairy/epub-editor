import type { Command } from "../../shared/commands";
import type { Workspace } from "../../shared/workspace";
declare global {
  interface Window {
    desktop?: {
      platform: string;
      loadWorkspace: () => Promise<Workspace | undefined>;
      saveWorkspace: (snapshot: Workspace) => Promise<void>;
      onCommand: (callback: (command: Command) => void) => () => void;
    };
  }
}
