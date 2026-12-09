import { StudioDialogs } from "../components/StudioDialogs";
import type { Doc } from "../lib/documents";
import { changedDocs } from "../lib/diff-docs";
import { useReviewDemo, type ExportFormat } from "../state/review-demo-state";
import { dialogReturnFocus, useWorkbench } from "../state/workbench-state";

// 대화상자에 열린 종류·입력값·내보내기 데모 상태를 잇는다.
// 책 정보와 대화상자의 결과 동작은 App이 넘긴다(단위 4·5에서 project 상태와 commands/로 바뀐다).
export function ConnectedDialogs({ bookTitle, docs, hasBookEdits, onCreate, onApply, onExport, onReviewChanges, onOpenSample, onImport }: {
  bookTitle: string;
  docs: Doc[];
  // 미저장 변경이나 휴지통 항목이 있는지. 내보내기 기록은 여기서 더한다.
  hasBookEdits: boolean;
  onCreate: () => void;
  onApply: () => void;
  onExport: () => void;
  onReviewChanges: () => void;
  onOpenSample: () => void;
  onImport: () => void;
}) {
  const kind = useWorkbench((s) => s.dialog);
  const draft = useWorkbench((s) => s.draft);
  const setDraft = useWorkbench((s) => s.setDraft);
  const closeDialog = useWorkbench((s) => s.closeDialog);
  const format = useReviewDemo((s) => s.format);
  const baseline = useReviewDemo((s) => s.baseline);
  const hasHistory = useReviewDemo((s) => s.history.length > 0);
  const setFormat = useReviewDemo((s) => s.setFormat);
  return (
    <StudioDialogs
      kind={kind}
      draft={draft}
      bookTitle={bookTitle}
      hasEdits={hasBookEdits || hasHistory}
      returnFocus={dialogReturnFocus}
      onChange={setDraft}
      exportInfo={{ format, changedCount: changedDocs(docs, baseline ?? {}).length, first: !baseline }}
      onFormatChange={(value) => setFormat(value as ExportFormat)}
      onExport={onExport}
      onReviewChanges={onReviewChanges}
      onClose={closeDialog}
      onCreate={onCreate}
      onApply={onApply}
      onOpenSample={onOpenSample}
      onImport={onImport}
    />
  );
}
