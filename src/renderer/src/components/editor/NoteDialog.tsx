import { useEffect, useState } from "react";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Label } from "../ui/label";

/** 주석 달기에 필요한 것. 편집기를 쓰는 쪽이 정한다. */
export type NoteTools = {
  /** 고른 글로 주석을 달 수 있는지와 넣을 곳. 달 수 없으면 reason. */
  describe: () => { reason: string | null; notesName: string | null };
  add: (description: string) => void;
};

// 주석 달기 대화상자. 고른 단어의 설명을 받는다. 받은 값을 그리기만 한다.
export function NoteDialog({ open, word, notesName, onApply, onClose }: {
  open: boolean;
  word: string;
  /** 항목을 넣을 주석 페이지 이름. null이면 새로 만든다. */
  notesName: string | null;
  onApply: (description: string) => void;
  onClose: () => void;
}) {
  const [description, setDescription] = useState("");
  useEffect(() => {
    if (open) setDescription("");
  }, [open]);
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="link-dialog">
        <form onSubmit={(event) => { event.preventDefault(); onApply(description); }}>
          <DialogHeader>
            <DialogTitle>주석 달기</DialogTitle>
            <DialogDescription>
              "{word}"에 주석 링크를 걸고 {notesName ? `${notesName}에 항목을 넣습니다` : "주석 페이지(caption.xhtml)를 새로 만들어 항목을 넣습니다"}. 항목은 읽기 순서에 맞는 자리에 들어갑니다.
            </DialogDescription>
          </DialogHeader>
          <div className="link-fields">
            <Label htmlFor="note-description">설명</Label>
            <textarea id="note-description" className="note-description" rows={4} value={description} autoFocus
              onChange={(event) => setDescription(event.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>취소</Button>
            <Button type="submit">주석 달기</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
