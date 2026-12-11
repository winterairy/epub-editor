import { useEffect, useState } from "react";
import { EMPTY_EXTRA, type ExtraAttrs } from "../../lib/xhtml/attrs";
import type { Anchor } from "../../lib/xhtml/anchors";
import { isAllowedHref, type LinkValues } from "../../lib/xhtml/link";
import { ChoiceSelect } from "../ChoiceSelect";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { ExtraFields } from "./ExtraFields";

/** 책 안의 본문 페이지(읽기 순서)와 그 안의 위치. href는 지금 파일 기준의 상대 경로. */
export type LinkTargets = { pages: { label: string; href: string }[]; anchorsFor: (pageHref: string) => Anchor[] };

const TOP = "top";
const LINK_TYPES = [{ value: "noteref", label: "주석 번호 (noteref)" }];

// 링크 넣기·고치기 대화상자. 주소를 직접 적거나 책 안의 페이지와 위치를 고른다. 링크에 id·class·종류도 단다.
export function LinkDialog({ open, initial, targets, needsText, idProblem, onApply, onRemove, onClose }: {
  open: boolean;
  /** 지금 링크의 값. 새 링크면 null. */
  initial: LinkValues | null;
  targets: LinkTargets;
  /** 고른 글이 없어 표시할 글을 받아야 하는지. */
  needsText: boolean;
  idProblem: (id: string, own: string) => string | null;
  onApply: (values: LinkValues, text: string) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const [address, setAddress] = useState("");
  const [extra, setExtra] = useState<ExtraAttrs>(EMPTY_EXTRA);
  const [text, setText] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [idError, setIdError] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setAddress(initial?.href ?? "");
    setExtra(initial ?? EMPTY_EXTRA);
    setText("");
    setInvalid(false);
    setIdError(null);
  }, [open, initial]);
  const [pagePart, fragment = ""] = address.split("#", 2);
  const page = targets.pages.find((item) => item.href === pagePart);
  const anchors = page ? targets.anchorsFor(page.href) : [];
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const badHref = !isAllowedHref(address);
    const badId = idProblem(extra.id, initial?.id ?? "");
    setInvalid(badHref);
    setIdError(badId);
    if (!badHref && !badId) onApply({ ...extra, href: address.trim() }, text);
  };
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="link-dialog">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{initial === null ? "링크 넣기" : "링크 고치기"}</DialogTitle>
            <DialogDescription>웹 주소를 적거나 책 안의 페이지와 위치를 고르세요.</DialogDescription>
          </DialogHeader>
          <div className="link-fields">
            <Label htmlFor="link-address">주소</Label>
            <Input id="link-address" value={address} autoFocus placeholder="https://… 또는 chapter-002.xhtml#n1"
              aria-invalid={invalid || undefined} aria-describedby={invalid ? "link-error" : undefined}
              onChange={(event) => { setAddress(event.target.value); setInvalid(false); }} />
            {invalid && <p id="link-error" className="link-error">http, https, mailto 주소나 책 안의 경로만 쓸 수 있습니다.</p>}
            {targets.pages.length > 0 && (
              <>
                <Label htmlFor="link-page">책 안의 페이지</Label>
                <ChoiceSelect id="link-page" label="책 안의 페이지" placeholder="페이지 고르기…" value={page?.href ?? ""}
                  options={targets.pages.map((item) => ({ value: item.href, label: item.label }))}
                  onValueChange={(value) => { setAddress(value); setInvalid(false); }} />
              </>
            )}
            {page && anchors.length > 0 && (
              <>
                <Label htmlFor="link-anchor">위치</Label>
                <ChoiceSelect id="link-anchor" label="위치" value={fragment && anchors.some((anchor) => anchor.id === fragment) ? fragment : TOP}
                  options={[{ value: TOP, label: "페이지 처음" }, ...anchors.map((anchor) => ({ value: anchor.id, label: anchor.label }))]}
                  onValueChange={(value) => { setAddress(value === TOP ? page.href : `${page.href}#${value}`); setInvalid(false); }} />
              </>
            )}
            {needsText && (
              <>
                <Label htmlFor="link-text">표시할 글</Label>
                <Input id="link-text" value={text} placeholder="비우면 주소를 그대로 씁니다" onChange={(event) => setText(event.target.value)} />
              </>
            )}
            <details className="link-extra" open={Boolean(initial?.id || initial?.className || initial?.epubType) || undefined}>
              <summary>링크 꾸미기 (id·class·종류)</summary>
              <div className="link-fields">
                <ExtraFields prefix="link" value={extra} types={LINK_TYPES} idError={idError}
                  onChange={(next) => { setExtra(next); setIdError(null); }} />
              </div>
            </details>
          </div>
          <DialogFooter>
            {initial !== null && <Button type="button" variant="ghost" onClick={onRemove}>링크 없애기</Button>}
            <Button type="button" variant="ghost" onClick={onClose}>취소</Button>
            <Button type="submit">적용</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
