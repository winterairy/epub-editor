import { BrowserFolderPicker, Prompts } from "../components/Prompts";
import { useBrowserPicker } from "../state/browser-picker-state";
import { usePrompt } from "../state/prompt-state";

// 앱 화면 안의 질문과 브라우저 UI 모드의 폴더 선택을 잇는다.
export function ConnectedPrompts() {
  const prompt = usePrompt((s) => s.prompt);
  const answer = usePrompt((s) => s.answer);
  const folders = useBrowserPicker((s) => s.folders);
  const pick = useBrowserPicker((s) => s.answer);
  return (
    <>
      <Prompts prompt={prompt} onAnswer={answer} />
      <BrowserFolderPicker folders={folders} onPick={pick} />
    </>
  );
}
