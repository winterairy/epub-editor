import { useEffect, useState } from "react";
import { EMPTY_EXTRA, type ExtraAttrs } from "../../lib/xhtml/attrs";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { ExtraFields } from "./ExtraFields";

const TYPES = [
  { value: "footnote", label: "각주 (footnote)" },
  { value: "endnote", label: "미주 (endnote)" },
  { value: "noteref", label: "주석 번호 (noteref)" },
];

// 속성 달기 대화상자. 고른 글(<span>)이나 문단에 id·class·종류를 단다. 받은 값을 그리기만 한다.
export function AttrDialog({ open, target, initial, idProblem, onApply, onClose }: {
  open: boolean;
  /** 다는 곳의 설명. 예: "고른 글", "문단". */
  target: string;
  initial: ExtraAttrs;
  idProblem: (id: string, own: string) => string | null;
  onApply: (extra: ExtraAttrs) => void;
  onClose: () => void;
}) {
  const [extra, setExtra] = useState<ExtraAttrs>(EMPTY_EXTRA);
  const [idError, setIdError] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setExtra(initial);
    setIdError(null);
  }, [open, initial]);
  const had = Boolean(initial.id || initial.className || initial.epubType);
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const problem = idProblem(extra.id, initial.id);
    setIdError(problem);
    if (!problem) onApply(extra);
  };
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="link-dialog">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>속성 달기</DialogTitle>
            <DialogDescription>{target}에 id·class·종류를 답니다. 링크가 도착할 곳에는 id를 다세요.</DialogDescription>
          </DialogHeader>
          <div className="link-fields">
            <ExtraFields prefix="attr" value={extra} types={TYPES} idError={idError} onChange={(next) => { setExtra(next); setIdError(null); }} />
          </div>
          <DialogFooter>
            {had && <Button type="button" variant="ghost" onClick={() => onApply(EMPTY_EXTRA)}>속성 지우기</Button>}
            <Button type="button" variant="ghost" onClick={onClose}>취소</Button>
            <Button type="submit">적용</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
