import { useEffect, useRef, type ReactNode } from "react";
import { ArrowPathIcon, DocumentArrowUpIcon, ExclamationCircleIcon } from "@heroicons/react/24/outline";
import type { AppError, EpubProgress } from "../../../../shared/ipc";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Progress } from "../ui/progress";

// EPUB 열기 대화상자(ui-project-storage.md S4). 한 대화상자가 위치 확인 → 진행 → 실패로 바뀐다. 받은 값을 그리기만 한다.

export type EpubOpenView = {
  step: "closed" | "confirm" | "progress" | "failed";
  fileName: string;
  locationText: string;
  folderName: string;
  /** 위치 문제면 폴더 이름 아래, 파일 문제면 실패 단계에 보여 줄 이유 문장. */
  errorText: string | null;
  error: AppError | null;
  /** 선택이 무효가 되어 다시 골라야 하는지(INVALID_REQUEST). */
  needsRepick: boolean;
  progress: EpubProgress | null;
  cancelling: boolean;
  /** 책이 열려 있는지(실패 안내의 마지막 문장). */
  bookOpen: boolean;
};

const PHASE_TEXT: Record<EpubProgress["phase"], string> = { inspect: "파일을 검사하는 중…", extract: "파일을 푸는 중…", read: "책 정보를 읽는 중…" };
const errorPaths = (error: AppError | null) => (error ? (error.paths ?? (error.path ? [error.path] : [])) : []);

function ErrorAlert({ text, paths, children }: { text: string; paths: string[]; children?: ReactNode }) {
  return (
    <div role="alert" className="flex gap-2 rounded-lg border border-destructive/40 bg-popover p-3 text-sm text-popover-foreground">
      <ExclamationCircleIcon aria-hidden="true" className="size-5 shrink-0 text-destructive" />
      <div className="grid gap-2">
        <p>{text}</p>
        {paths.length > 0 && (
          <div>
            <p className="font-medium">문제가 된 파일 ({paths.length}개)</p>
            <ul className="max-h-24 overflow-y-auto break-all">{paths.map((path) => <li key={path}>{path}</li>)}</ul>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export function EpubOpenDialog({ view, onFolderNameChange, onChooseLocation, onSubmit, onCancel, onClose, onPickAnother }: {
  view: EpubOpenView;
  onFolderNameChange: (name: string) => void;
  onChooseLocation: () => void;
  onSubmit: () => void;
  onCancel: () => void;
  onClose: () => void;
  onPickAnother: () => void;
}) {
  const { step, progress } = view;
  const folderRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const pickRef = useRef<HTMLButtonElement>(null);
  // 단계가 바뀌면 그 단계의 첫 조작으로 포커스를 옮긴다(키보드 항목). 처음 열 때는 onOpenAutoFocus에서 부른다.
  const focusStep = () => {
    if (step === "confirm" && !view.needsRepick) {
      folderRef.current?.focus();
      folderRef.current?.select();
    } else (step === "progress" ? cancelRef : pickRef).current?.focus();
  };
  useEffect(focusStep, [step, view.error, view.needsRepick]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = progress?.total ?? 0;
  const done = progress?.done ?? 0;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <Dialog open={step !== "closed"} onOpenChange={(open) => { if (!open) (step === "progress" ? onCancel : onClose)(); }}>
      <DialogContent
        showCloseButton={step !== "progress"}
        onInteractOutside={(event) => event.preventDefault()}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          focusStep();
        }}
      >
        {step === "confirm" && (
          <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); if (view.needsRepick) onPickAnother(); else onSubmit(); }}>
            <DialogHeader>
              <DialogTitle>EPUB 열기</DialogTitle>
              <DialogDescription>EPUB을 폴더에 풀어서 책으로 엽니다. 원본 .epub 파일은 바꾸지 않습니다.</DialogDescription>
            </DialogHeader>
            {view.needsRepick && view.errorText && <ErrorAlert text={view.errorText} paths={[]} />}
            <div className="grid gap-1">
              <p className="text-sm text-muted-foreground">파일</p>
              <p className="flex items-center gap-2 break-all text-base"><DocumentArrowUpIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />{view.fileName}</p>
            </div>
            <div className="grid gap-1">
              <p className="text-sm text-muted-foreground">프로젝트 폴더를 만들 위치</p>
              <div className="flex items-center justify-between gap-2">
                <p className="break-all text-base">{view.locationText}</p>
                <Button type="button" variant="outline" onClick={onChooseLocation}>다른 위치…</Button>
              </div>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="epub-folder-name">폴더 이름</Label>
              <Input
                id="epub-folder-name" ref={folderRef} maxLength={80} value={view.folderName}
                aria-invalid={!view.needsRepick && view.errorText ? true : undefined}
                aria-describedby="epub-folder-help"
                onChange={(event) => onFolderNameChange(event.target.value)}
              />
              <p id="epub-folder-help" className="text-sm text-muted-foreground">이 이름의 새 폴더를 만들어 그 안에 풉니다.</p>
              {!view.needsRepick && view.errorText && (
                <div role="alert" className="text-sm text-destructive">
                  <p>{view.errorText}</p>
                  {view.error?.code === "PATH_TOO_LONG" && errorPaths(view.error).length > 0 && (
                    <ul className="max-h-24 overflow-y-auto break-all">{errorPaths(view.error).map((path) => <li key={path}>{path}</li>)}</ul>
                  )}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>취소</Button>
              {view.needsRepick
                ? <Button type="submit" ref={pickRef}>EPUB 다시 고르기</Button>
                : <Button type="submit">열기</Button>}
            </DialogFooter>
          </form>
        )}
        {step === "progress" && (
          <div className="grid gap-4">
            <DialogHeader>
              <DialogTitle>EPUB을 여는 중</DialogTitle>
              <DialogDescription className="flex items-center gap-2 break-all"><DocumentArrowUpIcon aria-hidden="true" className="size-5 shrink-0" />{view.fileName}</DialogDescription>
            </DialogHeader>
            {total > 0 && !view.cancelling
              ? <Progress value={percent} aria-label="EPUB 열기 진행" aria-valuetext={`${total.toLocaleString("ko-KR")}개 중 ${done.toLocaleString("ko-KR")}개`} />
              : <ArrowPathIcon aria-hidden="true" data-slot="spinner" className="size-5 animate-spin text-muted-foreground" />}
            <p role="status" className="text-sm text-muted-foreground">
              {view.cancelling ? "취소하는 중…" : PHASE_TEXT[progress?.phase ?? "inspect"]}
              {!view.cancelling && progress?.phase === "extract" && <span aria-hidden="true"> {done.toLocaleString("ko-KR")} / {total.toLocaleString("ko-KR")}</span>}
            </p>
            <DialogFooter>
              <Button ref={cancelRef} type="button" variant="outline" disabled={view.cancelling} onClick={onCancel}>취소</Button>
            </DialogFooter>
          </div>
        )}
        {step === "failed" && (
          <div className="grid gap-4">
            <DialogHeader>
              <DialogTitle>EPUB을 열지 못했습니다</DialogTitle>
              <DialogDescription className="break-all">{view.fileName}</DialogDescription>
            </DialogHeader>
            <ErrorAlert text={view.errorText ?? ""} paths={errorPaths(view.error)}>
              <p>프로젝트 폴더는 만들지 않았고 원본 파일은 바뀌지 않았습니다.{view.bookOpen ? " 열려 있던 책은 그대로입니다." : ""}</p>
            </ErrorAlert>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>닫기</Button>
              <Button ref={pickRef} type="button" onClick={onPickAnother}>다른 EPUB 고르기</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
