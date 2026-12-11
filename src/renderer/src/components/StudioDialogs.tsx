import type { RefObject } from "react";
import { ArrowUpTrayIcon } from "@heroicons/react/24/outline";
import type { RecentItem } from "../../../shared/ipc";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { ChoiceSelect } from "./ChoiceSelect";
import { RecentList } from "./workbench/StartScreen";

export type DialogKind = "new" | "open" | "import" | "settings" | "export" | "help" | null;
export type BookDraft = { title: string; author: string; language: string; template: string; notesPage?: string };
/** 책 설정의 주석 페이지 칸에서 "앱이 찾기"를 뜻하는 값. */
export const AUTO_NOTES = "auto";
const titles = { new: "새 책 만들기", open: "최근 프로젝트", import: "Word 원고 가져오기", settings: "책 설정", export: "EPUB/PDF 내보내기", help: "EPUB Studio 안내" };
const descriptions = {
  new: "제목을 정하면 고른 위치에 책 프로젝트 폴더를 만듭니다.",
  open: "최근에 만들거나 연 책입니다. 고르면 그 책을 엽니다.",
  import: "Word 원고를 책의 본문으로 가져오는 화면입니다.",
  settings: "책 제목, 저자와 언어를 정합니다. 저장하면 책 정보 파일(OPF)에 반영됩니다.",
  export: "출력 형식을 고르고 내보냅니다. 흐름 데모이며 실제 파일은 생성하지 않습니다.",
  help: "프로젝트 폴더에 책을 만들고 편집하는 전자책 작업실입니다.",
};

export function StudioDialogs({ kind, draft, notesOptions, locationHint, recent, busy, returnFocus, exportInfo, onChange, onFormatChange, onExport, onReviewChanges, onClose, onCreate, onApply, onOpenRecent, onImport }: {
  kind: DialogKind;
  draft: BookDraft;
  /** 책 설정의 주석 페이지 선택지(첫 항목은 AUTO_NOTES). */
  notesOptions: { value: string; label: string }[];
  // 새 책을 만들 위치 안내(Electron은 만들기를 누른 뒤 폴더를 고름).
  locationHint: string;
  recent: RecentItem[];
  busy: boolean;
  returnFocus: RefObject<HTMLElement | null>;
  exportInfo: { format: string; changedCount: number; first: boolean };
  onFormatChange: (format: string) => void;
  onExport: () => void;
  onReviewChanges: () => void;
  onChange: (draft: Partial<BookDraft>) => void;
  onClose: () => void;
  onCreate: () => void;
  onApply: () => void;
  onOpenRecent: (id: string) => void;
  onImport: () => void;
}) {
  const languages = [{ value: "ko", label: "한국어" }, { value: "en", label: "영어" }, { value: "ja", label: "일본어" }];
  if (draft.language && !languages.some((item) => item.value === draft.language)) languages.push({ value: draft.language, label: draft.language });
  const restoreFocus = () => {
    const target = returnFocus.current;
    if (target?.isConnected) target.focus();
    else document.querySelector<HTMLElement>('[data-slot="menubar-trigger"]')?.focus();
  };
  return (
    <Dialog open={kind !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="studio-dialog" onCloseAutoFocus={(event) => { event.preventDefault(); restoreFocus(); }}>
        <DialogHeader>
          <DialogTitle>{titles[kind ?? "help"]}</DialogTitle>
          <DialogDescription>{descriptions[kind ?? "help"]}</DialogDescription>
        </DialogHeader>
        {(kind === "new" || kind === "settings") && (
          <form className="dialog-form" onSubmit={(event) => {
            event.preventDefault();
            if (kind === "settings") onApply();
            else onCreate();
          }}>
            <div className="form-field">
              <Label htmlFor="book-title">책 제목</Label>
              <Input id="book-title" autoFocus value={draft.title} placeholder="새로운 책" onChange={(event) => onChange({ title: event.target.value })} />
            </div>
            {kind === "new" ? (
              <p className="muted">{locationHint}</p>
            ) : (
              <>
                <div className="form-field">
                  <Label htmlFor="book-author">저자</Label>
                  <Input id="book-author" value={draft.author} onChange={(event) => onChange({ author: event.target.value })} />
                </div>
                <div className="form-field">
                  <Label htmlFor="book-language">언어</Label>
                  <ChoiceSelect id="book-language" label="언어" value={draft.language} onValueChange={(language) => onChange({ language })} options={languages} />
                </div>
                <div className="form-field">
                  <Label htmlFor="book-notes">주석 페이지</Label>
                  <ChoiceSelect id="book-notes" label="주석 페이지" value={draft.notesPage ?? AUTO_NOTES} onValueChange={(notesPage) => onChange({ notesPage })} options={notesOptions} />
                </div>
                <p className="muted">주석 페이지 선택은 적용하면 바로 저장됩니다. 표지와 목차의 세부 설정은 후속 구현됩니다.</p>
              </>
            )}
            <div className="dialog-actions">
              <Button type="button" variant="outline" onClick={onClose}>취소</Button>
              <Button type="submit" disabled={busy}>{kind === "new" ? "책 만들기" : "적용"}</Button>
            </div>
          </form>
        )}
        {kind === "open" && <RecentList recent={recent} busy={busy} onOpen={onOpenRecent} />}
        {kind === "import" && (
          <>
            <div className="import-placeholder"><ArrowUpTrayIcon className="size-8" />DOCX 원고를 가져올 공간</div>
            <p>Mammoth로 문단·제목·이미지를 가져오는 기능은 후속 단계에서 구현합니다.</p>
            <Button variant="outline" onClick={onImport}>파일 선택 (예정)</Button>
          </>
        )}
        {kind === "export" && (
          <div className="dialog-form">
            <div className="form-field">
              <Label htmlFor="export-format">출력 형식</Label>
              <ChoiceSelect id="export-format" label="출력 형식" value={exportInfo.format} onValueChange={onFormatChange} options={["EPUB", "PDF"].map((value) => ({ value, label: value }))} />
            </div>
            <p className="muted">
              {exportInfo.first
                ? "첫 내보내기입니다. 전체 내용을 내보냅니다."
                : exportInfo.changedCount
                  ? `마지막 내보내기 이후 변경된 항목 ${exportInfo.changedCount}개`
                  : "마지막 내보내기 이후 변경된 내용이 없습니다."}
            </p>
            <div className="dialog-actions">
              <Button type="button" variant="outline" onClick={onReviewChanges}>변경 내용 보기</Button>
              <Button type="button" onClick={onExport}>내보내기 (데모)</Button>
            </div>
          </div>
        )}
        {kind === "help" && (
          <div className="help-content">
            <p>탐색기 → 편집 → 변경 확인 → 내보내기 흐름을 확인할 수 있습니다.</p>
            <p>Ctrl+B: 사이드바 · Ctrl+J: 하단 패널 · Ctrl+S: 저장</p>
            <p className="muted">편집 내용은 저장할 때 프로젝트 폴더에 씁니다. 저장하지 않은 편집은 복구본으로 따로 보관합니다. DOCX 가져오기와 실제 EPUB/PDF 출력은 아직 제공하지 않습니다. 일반 편집은 기본 문서 요소만 지원하므로 그 밖의 태그는 코드 편집에서 고치세요.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
