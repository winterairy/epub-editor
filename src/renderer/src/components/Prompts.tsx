import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";
import { Button } from "./ui/button";

/** 앱 화면 안의 질문 종류. 질문 상태가 이 형식으로 묻는다. */
export type Prompt =
  | { kind: "unsaved"; action: string }
  | { kind: "recovery"; updatedAt: string; fileCount: number; changedOutside: number }
  | { kind: "discardRecovery" }
  | { kind: "missing"; title: string; displayPath: string }
  | { kind: "deleteProject"; title: string; displayPath: string; unsaved: boolean; browser: boolean };

// 앱 화면 안의 질문(design.md 4.4, 5.4): 미저장 변경, 복구, 복구본 버리기 확인, 없어진 최근 폴더.
export function Prompts({ prompt, onAnswer }: { prompt: Prompt | null; onAnswer: (answer: string) => void }) {
  const cancel = prompt?.kind === "recovery" ? null : prompt?.kind === "missing" ? "keep" : "cancel";
  return (
    <AlertDialog open={prompt !== null} onOpenChange={(open) => { if (!open && cancel) onAnswer(cancel); }}>
      <AlertDialogContent onEscapeKeyDown={(event) => { if (!cancel) event.preventDefault(); }}>
        {prompt?.kind === "unsaved" && (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>저장하지 않은 변경이 있습니다</AlertDialogTitle>
              <AlertDialogDescription>{prompt.action} 전에 변경 내용을 저장할까요?</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>취소</AlertDialogCancel>
              <Button variant="outline" onClick={() => onAnswer("discard")}>저장 안 함</Button>
              <AlertDialogAction onClick={(event) => { event.preventDefault(); onAnswer("save"); }}>저장</AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
        {prompt?.kind === "recovery" && (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>저장하지 않은 편집을 복구할까요?</AlertDialogTitle>
              <AlertDialogDescription>
                지난번에 저장하지 않고 끝난 편집이 남아 있습니다({new Date(prompt.updatedAt).toLocaleString("ko-KR")} 보관
                {prompt.fileCount ? ` · 파일 ${prompt.fileCount}개` : ""}).
                {prompt.changedOutside ? ` 보관한 뒤 앱 밖에서 바뀐 파일 ${prompt.changedOutside}개가 있습니다. 복구하면 저장할 때 그 변경을 덮어씁니다.` : ""}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <Button variant="outline" onClick={() => onAnswer("discard")}>버리기</Button>
              <AlertDialogAction onClick={(event) => { event.preventDefault(); onAnswer("recover"); }}>복구</AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
        {prompt?.kind === "discardRecovery" && (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>복구본을 버릴까요?</AlertDialogTitle>
              <AlertDialogDescription>버리면 저장하지 않은 편집을 되살릴 수 없습니다. 저장된 내용이 열립니다.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>취소</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={(event) => { event.preventDefault(); onAnswer("confirm"); }}>복구본 버리기</AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
        {prompt?.kind === "missing" && (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>책 폴더를 찾을 수 없습니다</AlertDialogTitle>
              <AlertDialogDescription>
                {prompt.title || "제목 없는 책"}의 폴더({prompt.displayPath})가 옮겨졌거나 지워졌습니다. 최근 프로젝트 목록에서 지울까요?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>목록에 두기</AlertDialogCancel>
              <AlertDialogAction onClick={(event) => { event.preventDefault(); onAnswer("remove"); }}>목록에서 지우기</AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
        {prompt?.kind === "deleteProject" && (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>이 프로젝트를 삭제할까요?</AlertDialogTitle>
              <AlertDialogDescription>
                {prompt.title || "제목 없는 책"}의 폴더({prompt.displayPath})를{" "}
                {prompt.browser ? "지웁니다. 브라우저 개발 모드에는 휴지통이 없어 되살릴 수 없습니다." : "Windows 휴지통으로 보냅니다. 휴지통에서 되살릴 수 있습니다."}
                {prompt.unsaved ? " 저장하지 않은 변경도 함께 사라집니다." : ""} 삭제하면 처음 화면으로 돌아갑니다.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>취소</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={(event) => { event.preventDefault(); onAnswer("confirm"); }}>
                {prompt.browser ? "삭제" : "휴지통으로 보내기"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** 브라우저 UI 모드의 폴더 선택(design.md 8절). 가상 폴더 목록에서 고른다. */
export function BrowserFolderPicker({ folders, onPick }: { folders: string[] | null; onPick: (folder: string | null) => void }) {
  return (
    <AlertDialog open={folders !== null} onOpenChange={(open) => { if (!open) onPick(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>프로젝트 폴더 열기</AlertDialogTitle>
          <AlertDialogDescription>브라우저 개발 모드: 브라우저 저장소의 가상 폴더에서 고릅니다.</AlertDialogDescription>
        </AlertDialogHeader>
        {folders?.length ? (
          <ul className="recent-list" aria-label="가상 폴더">
            {folders.map((folder) => (
              <li key={folder}><Button variant="ghost" className="recent-card" onClick={() => onPick(folder)}>{folder}</Button></li>
            ))}
          </ul>
        ) : <p className="muted">가상 폴더가 없습니다. 먼저 새 책을 만드세요.</p>}
        <AlertDialogFooter>
          <AlertDialogCancel>취소</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
