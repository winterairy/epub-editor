import { EpubOpenDialog } from "../components/dialogs/EpubOpenDialog";
import { epubErrorText } from "../commands/errors";
import { cancelEpub, chooseEpubLocation, closeEpubDialog, pickAnotherEpub, submitEpub } from "../commands/open-epub";
import { epubOpenState, useEpubOpen } from "../state/epub-open-state";
import { useProject } from "../state/project-state";

// EPUB 열기 대화상자(S4)를 상태와 명령에 잇는다.
export function ConnectedEpubOpen() {
  const state = useEpubOpen();
  const bookOpen = useProject((s) => s.open !== null);
  const { picked, location, error, folderName } = state;
  return (
    <EpubOpenDialog
      view={{
        step: state.step,
        fileName: picked?.fileName ?? "",
        locationText: location?.displayPath ?? picked?.displayParent ?? "",
        folderName,
        error,
        errorText: error ? epubErrorText(error, folderName) : null,
        needsRepick: error?.code === "INVALID_REQUEST",
        progress: state.progress,
        cancelling: state.cancelling,
        bookOpen,
      }}
      onFolderNameChange={(name) => epubOpenState.getState().set({ folderName: name, error: null })}
      onChooseLocation={() => void chooseEpubLocation()}
      onSubmit={() => void submitEpub()}
      onCancel={() => void cancelEpub()}
      onClose={closeEpubDialog}
      onPickAnother={() => void pickAnotherEpub()}
    />
  );
}
