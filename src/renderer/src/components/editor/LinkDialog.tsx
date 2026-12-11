import { useEffect, useState } from "react";
import { isAllowedHref as isAllowed } from "../../lib/xhtml/link";
import { ChoiceSelect } from "../ChoiceSelect";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

export type LinkTarget = { label: string; href: string };

// 링크 넣기·고치기 대화상자. 주소를 직접 적거나 책 안의 페이지를 고른다. 받은 값을 그리기만 한다.
export function LinkDialog({ open, href, pages, needsText, onApply, onRemove, onClose }: {
  open: boolean;
  /** 지금 링크의 주소. 새 링크면 null. */
  href: string | null;
  /** 책 안의 본문 페이지(읽기 순서). href는 지금 파일 기준의 상대 경로. */
  pages: LinkTarget[];
  /** 고른 글이 없어 표시할 글을 받아야 하는지. */
  needsText: boolean;
  onApply: (href: string, text: string) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const [address, setAddress] = useState("");
  const [text, setText] = useState("");
  const [invalid, setInvalid] = useState(false);
  useEffect(() => {
    if (!open) return;
    setAddress(href ?? "");
    setText("");
    setInvalid(false);
  }, [open, href]);
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!isAllowed(address)) {
      setInvalid(true);
      return;
    }
    onApply(address.trim(), text);
  };
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="link-dialog">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{href === null ? "링크 넣기" : "링크 고치기"}</DialogTitle>
            <DialogDescription>웹 주소를 적거나 책 안의 페이지를 고르세요.</DialogDescription>
          </DialogHeader>
          <div className="link-fields">
            <Label htmlFor="link-address">주소</Label>
            <Input id="link-address" value={address} autoFocus placeholder="https://… 또는 chapter-002.xhtml"
              aria-invalid={invalid || undefined} aria-describedby={invalid ? "link-error" : undefined}
              onChange={(event) => { setAddress(event.target.value); setInvalid(false); }} />
            {invalid && <p id="link-error" className="link-error">http, https, mailto 주소나 책 안의 경로만 쓸 수 있습니다.</p>}
            {pages.length > 0 && (
              <>
                <Label htmlFor="link-page">책 안의 페이지</Label>
                <ChoiceSelect id="link-page" label="책 안의 페이지" placeholder="페이지 고르기…"
                  value={pages.some((page) => page.href === address) ? address : ""}
                  options={pages.map((page) => ({ value: page.href, label: page.label }))}
                  onValueChange={(value) => { setAddress(value); setInvalid(false); }} />
              </>
            )}
            {needsText && (
              <>
                <Label htmlFor="link-text">표시할 글</Label>
                <Input id="link-text" value={text} placeholder="비우면 주소를 그대로 씁니다" onChange={(event) => setText(event.target.value)} />
              </>
            )}
          </div>
          <DialogFooter>
            {href !== null && <Button type="button" variant="ghost" onClick={onRemove}>링크 없애기</Button>}
            <Button type="button" variant="ghost" onClick={onClose}>취소</Button>
            <Button type="submit">적용</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
