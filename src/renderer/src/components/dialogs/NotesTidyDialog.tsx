import { useEffect, useState } from "react";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";

export type TidyItem = { key: string; label: string; detail: string; disabled?: boolean };

// 주석 정리 대화상자: 항목이 없는 본문 링크(만들기)와 본문 위치가 사라진 항목(지우기)을 보여 주고 고르게 한다. 그리기만 한다.
export function NotesTidyDialog({ open, notesName, missing, orphans, onApply, onClose }: {
  open: boolean;
  /** 주석 페이지 이름. 없으면 null. */
  notesName: string | null;
  missing: TidyItem[];
  orphans: TidyItem[];
  onApply: (create: string[], remove: string[]) => void;
  onClose: () => void;
}) {
  const [create, setCreate] = useState<Set<string>>(new Set());
  const [remove, setRemove] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!open) return;
    // 만들기는 기본으로 고르고, 지우기는 사용자가 고르게 둔다.
    setCreate(new Set(missing.filter((item) => !item.disabled).map((item) => item.key)));
    setRemove(new Set());
  }, [open, missing]);
  const toggle = (set: Set<string>, update: (next: Set<string>) => void, key: string) => {
    const next = new Set(set);
    if (!next.delete(key)) next.add(key);
    update(next);
  };
  const empty = !missing.length && !orphans.length;
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="notes-tidy">
        <DialogHeader>
          <DialogTitle>주석 정리</DialogTitle>
          <DialogDescription>
            {notesName === null ? "주석 페이지를 찾지 못했습니다. 주석 달기를 쓰거나 책 설정에서 주석 페이지를 고르세요."
              : empty ? `${notesName}와 본문의 주석 링크가 모두 맞습니다.` : `${notesName}와 본문의 주석 링크를 맞춥니다.`}
          </DialogDescription>
        </DialogHeader>
        {missing.length > 0 && (
          <fieldset className="tidy-group">
            <legend>항목이 없는 본문 링크 {missing.length}개 · 고른 것에 항목을 만듭니다(설명은 비어 있음)</legend>
            {missing.map((item) => (
              <label key={item.key} className="tidy-item">
                <input type="checkbox" checked={create.has(item.key)} disabled={item.disabled} onChange={() => toggle(create, setCreate, item.key)} />
                <span>{item.label}</span> <span className="muted">{item.detail}</span>
              </label>
            ))}
          </fieldset>
        )}
        {orphans.length > 0 && (
          <fieldset className="tidy-group">
            <legend>본문 위치가 사라진 항목 {orphans.length}개 · 고른 것을 지웁니다</legend>
            {orphans.map((item) => (
              <label key={item.key} className="tidy-item">
                <input type="checkbox" checked={remove.has(item.key)} onChange={() => toggle(remove, setRemove, item.key)} />
                <span>{item.label}</span> <span className="muted">{item.detail}</span>
              </label>
            ))}
          </fieldset>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>닫기</Button>
          {!empty && <Button type="button" disabled={!create.size && !remove.size} onClick={() => onApply([...create], [...remove])}>적용</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
