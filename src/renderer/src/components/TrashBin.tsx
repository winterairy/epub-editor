import { useRef, useState } from "react";
import { ContextMenu } from "radix-ui";
import { ArrowUturnLeftIcon, TrashIcon } from "@heroicons/react/24/outline";
import type { TrashDoc } from "../lib/workspace-storage";
import { Button } from "./ui/button";
import { IconButton } from "./IconButton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";

export function TrashBin({ items, bookId, onRestore, onPurge }: {
  items: TrashDoc[];
  bookId: string;
  onRestore: (id: string) => void;
  onPurge: (id?: string) => void;
}) {
  const [purging, setPurging] = useState<{ id?: string } | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLElement>(null);
  function confirmPurge(id?: string) {
    returnFocus.current = document.activeElement as HTMLElement | null;
    setPurging({ id });
  }
  return (
    <details open className="trash-bin">
      <summary ref={heading}><TrashIcon className="size-4" aria-hidden="true" /> 휴지통 <span className="count">{items.length}</span></summary>
      {!items.length ? <p className="muted trash-note">휴지통이 비어 있습니다.</p> : (
        <>
          {items.map((doc) => (
            <ContextMenu.Root key={doc.id}>
              <ContextMenu.Trigger asChild>
                <div className="trash-row" role="group" aria-label={`휴지통: ${doc.name}`} tabIndex={0}>
                  <span className="page-name" title={doc.name}>{doc.name}
                    {doc.originBookId !== bookId && <small className="trash-origin">원래 책: {doc.originTitle}</small>}
                  </span>
                  <IconButton label={`${doc.name} 복원`} onClick={() => onRestore(doc.id)}><ArrowUturnLeftIcon aria-hidden="true" /></IconButton>
                  <IconButton label={`${doc.name} 영구 삭제`} onClick={() => confirmPurge(doc.id)}><TrashIcon aria-hidden="true" /></IconButton>
                </div>
              </ContextMenu.Trigger>
              <ContextMenu.Portal>
                <ContextMenu.Content className="page-context-menu" onCloseAutoFocus={(event) => { if (purging) event.preventDefault(); }}>
                  <ContextMenu.Item onSelect={() => onRestore(doc.id)}><ArrowUturnLeftIcon aria-hidden="true" /> {doc.originBookId === bookId ? "복원" : "현재 책으로 복원"}</ContextMenu.Item>
                  <ContextMenu.Separator />
                  <ContextMenu.Item className="delete-page" onSelect={() => confirmPurge(doc.id)}><TrashIcon aria-hidden="true" /> 영구 삭제</ContextMenu.Item>
                </ContextMenu.Content>
              </ContextMenu.Portal>
            </ContextMenu.Root>
          ))}
          <Button variant="ghost" className="trash-empty" onClick={() => confirmPurge()}>휴지통 비우기</Button>
        </>
      )}
      <AlertDialog open={purging !== null} onOpenChange={(open) => { if (!open) setPurging(null); }}>
        <AlertDialogContent onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (returnFocus.current?.isConnected) returnFocus.current.focus();
          else heading.current?.focus();
        }}>
          <AlertDialogHeader>
            <AlertDialogTitle>{purging?.id ? "항목을 영구 삭제할까요?" : "휴지통을 비울까요?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {purging?.id ? items.find((doc) => doc.id === purging.id)?.name : `휴지통의 ${items.length}개 항목`}을 영구 삭제합니다. 이후에는 복원할 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              if (purging) onPurge(purging.id);
              setPurging(null);
            }}>영구 삭제</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </details>
  );
}
