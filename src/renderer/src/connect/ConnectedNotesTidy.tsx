import { create } from "zustand";
import { NotesTidyDialog, type TidyItem } from "../components/dialogs/NotesTidyDialog";
import { notesReport, tidyNotes } from "../commands/notes";
import type { Entry, MissingNote } from "../lib/notes";
import { projectState } from "../state/project-state";

// 주석 정리(도구 메뉴). 열 때 책을 한 번 훑은 결과로 목록을 만든다.

type Report = ReturnType<typeof notesReport>;
const tidyState = create<{ report: Report | null; set: (report: Report | null) => void }>((set) => ({ report: null, set: (report) => set({ report }) }));
export const openNotesTidy = () => tidyState.getState().set(notesReport());

const nameOf = (path: string) => projectState.getState().docs.find((doc) => doc.id === path)?.name ?? path;
const missingKey = (item: MissingNote) => `${item.page}#${item.anchor.start}`;
const orphanKey = (entry: Entry) => entry.back.id;

export function ConnectedNotesTidy() {
  const report = tidyState((s) => s.report);
  const close = () => tidyState.getState().set(null);
  const missing: TidyItem[] = (report?.missing ?? []).map((item) => ({
    key: missingKey(item), label: `${item.anchor.text || "(글 없음)"} → #${item.fragment}`,
    detail: item.anchor.id ? nameOf(item.page) : `${nameOf(item.page)} · 링크에 id가 없어 만들 수 없음`, disabled: !item.anchor.id,
  }));
  const orphans: TidyItem[] = (report?.orphans ?? []).map((entry) => ({
    key: orphanKey(entry), label: `${entry.back.text || "(글 없음)"} (#${entry.back.id})`, detail: `${nameOf(entry.target.path)}#${entry.target.fragment} 없음`,
  }));
  return (
    <NotesTidyDialog open={report !== null} notesName={report?.notes ? nameOf(report.notes) : null} missing={missing} orphans={orphans} onClose={close}
      onApply={(createKeys, removeKeys) => {
        if (!report) return;
        tidyNotes(report.missing.filter((item) => createKeys.includes(missingKey(item))), report.orphans.filter((entry) => removeKeys.includes(orphanKey(entry))));
        close();
      }} />
  );
}
