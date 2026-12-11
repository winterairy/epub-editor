import { useEffect } from "react";
import { TooltipProvider } from "./components/ui/tooltip";
import { StartScreen } from "./components/workbench/StartScreen";
import { TitleBar } from "./components/workbench/TitleBar";
import { listenForCommands, runCommand } from "./commands/dispatch";
import { openRecentItem } from "./commands/open-book";
import { startRecoverySync } from "./commands/recovery-sync";
import { ConnectedActivityBar } from "./connect/ConnectedActivityBar";
import { ConnectedBottomPanel } from "./connect/ConnectedBottomPanel";
import { ConnectedDialogs } from "./connect/ConnectedDialogs";
import { ConnectedEditor } from "./connect/ConnectedEditor";
import { ConnectedEpubOpen } from "./connect/ConnectedEpubOpen";
import { ConnectedNotesTidy } from "./connect/ConnectedNotesTidy";
import { ConnectedPrompts } from "./connect/ConnectedPrompts";
import { ConnectedSidebar } from "./connect/ConnectedSidebar";
import { ConnectedStatusBar } from "./connect/ConnectedStatusBar";
import { useProject } from "./state/project-state";
import { projectStore } from "./store";

// 화면을 조립만 한다(design.md 13.4, AC-01-53). 상태는 state/, 화면 연결은 connect/, 동작은 commands/에 있다.
export function App() {
  const open = useProject((s) => s.open !== null);
  const title = useProject((s) => (s.open ? s.book.title : null));
  const recent = useProject((s) => s.recent);
  const busy = useProject((s) => s.busy);
  useEffect(() => listenForCommands(), []);
  useEffect(() => startRecoverySync(), []);
  return (
    <TooltipProvider delayDuration={300}>
      <div className="studio">
        <TitleBar bookTitle={title} browserMode={projectStore().kind === "browser"} onCommand={runCommand} />
        <div className="workbench">
          {open ? (
            <>
              <ConnectedActivityBar onSettings={() => runCommand("settings")} />
              <ConnectedSidebar />
              <ConnectedEditor>
                <ConnectedBottomPanel />
              </ConnectedEditor>
            </>
          ) : (
            <StartScreen recent={recent} busy={busy} onCommand={runCommand} onOpenRecent={(id) => void openRecentItem(id)} />
          )}
        </div>
        <ConnectedStatusBar />
        <ConnectedDialogs />
        <ConnectedEpubOpen />
        <ConnectedNotesTidy />
        <ConnectedPrompts />
      </div>
    </TooltipProvider>
  );
}
