import { Fragment, useEffect, useRef, useState } from "react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { useEditorState } from "@tiptap/react";
import type { ChainedCommands, Editor } from "@tiptap/core";
import {
  Bars3BottomLeftIcon, BoldIcon, ChatBubbleBottomCenterTextIcon, CodeBracketIcon, ItalicIcon, LinkIcon, ListBulletIcon, TagIcon,
  MinusIcon, NumberedListIcon, StrikethroughIcon, UnderlineIcon,
} from "@heroicons/react/24/outline";
import { IconButton } from "../IconButton";
import { EMPTY_EXTRA, idProblem, type ExtraAttrs } from "../../lib/xhtml/attrs";
import { applyAttrs, attrTarget, currentAttrs, type AttrTarget } from "../../lib/xhtml/element-attrs";
import { applyLink, currentLink, removeLink, type LinkValues } from "../../lib/xhtml/link";
import { AttrDialog } from "./AttrDialog";
import { LinkDialog, type LinkTargets } from "./LinkDialog";
import { NoteDialog, type NoteTools } from "./NoteDialog";

const readFormatState = (editor: Editor) => ({
  bold: editor.isActive("bold"),
  italic: editor.isActive("italic"),
  underline: editor.isActive("underline"),
  strike: editor.isActive("strike"),
  code: editor.isActive("code"),
  h2: editor.isActive("heading", { level: 2 }),
  h3: editor.isActive("heading", { level: 3 }),
  bulletList: editor.isActive("bulletList"),
  orderedList: editor.isActive("orderedList"),
  blockquote: editor.isActive("blockquote"),
  link: currentLink(editor) !== null,
});
type FormatItem = {
  label: string;
  icon: React.ReactNode;
  active?: keyof ReturnType<typeof readFormatState>;
  run: (chain: ChainedCommands) => ChainedCommands;
};
const formatGroups: FormatItem[][] = [
  [
    { label: "굵게", icon: <BoldIcon />, active: "bold", run: (c) => c.toggleBold() },
    { label: "기울임", icon: <ItalicIcon />, active: "italic", run: (c) => c.toggleItalic() },
    { label: "밑줄", icon: <UnderlineIcon />, active: "underline", run: (c) => c.toggleUnderline() },
    { label: "취소선", icon: <StrikethroughIcon />, active: "strike", run: (c) => c.toggleStrike() },
    { label: "인라인 코드", icon: <CodeBracketIcon />, active: "code", run: (c) => c.toggleCode() },
  ],
  [
    { label: "소제목", icon: "H2", active: "h2", run: (c) => c.toggleHeading({ level: 2 }) },
    { label: "작은 소제목", icon: "H3", active: "h3", run: (c) => c.toggleHeading({ level: 3 }) },
    { label: "목록", icon: <ListBulletIcon />, active: "bulletList", run: (c) => c.toggleBulletList() },
    { label: "번호 목록", icon: <NumberedListIcon />, active: "orderedList", run: (c) => c.toggleOrderedList() },
    { label: "인용", icon: <Bars3BottomLeftIcon />, active: "blockquote", run: (c) => c.toggleBlockquote() },
    { label: "구분선", icon: <MinusIcon />, run: (c) => c.setHorizontalRule() },
  ],
];

// 일반 편집의 서식 도구 11개와 링크, 속성 달기. 누름 상태는 편집기의 선택 위치에서 읽는다.
export function FormatToolbar({ editor, linkTargets, notes, onNotice }: {
  editor: Editor | null;
  linkTargets: LinkTargets;
  notes: NoteTools;
  /** 도구를 쓸 수 없을 때 이유를 알린다. */
  onNotice: (text: string) => void;
}) {
  const formatState = useEditorState({
    editor,
    selector: ({ editor }) => (editor ? readFormatState(editor) : null),
  });
  // 링크 대화상자. 열 때의 링크 값(새 링크면 null)과 고른 글이 없는지를 기억한다.
  const [link, setLink] = useState<{ initial: LinkValues | null; needsText: boolean } | null>(null);
  const openLink = () => {
    if (!editor) return;
    const initial = currentLink(editor);
    setLink({ initial, needsText: initial === null && editor.state.selection.empty });
  };
  // 속성 달기 대화상자. 열 때 정한 대상(고른 글 또는 문단)에 단다.
  const [attr, setAttr] = useState<{ target: AttrTarget; initial: ExtraAttrs } | null>(null);
  const openAttr = () => {
    if (!editor) return;
    const target = attrTarget(editor);
    setAttr({ target, initial: currentAttrs(editor, target) });
  };
  // 주석 달기 대화상자. 고른 글과 넣을 주석 페이지를 기억한다.
  const [note, setNote] = useState<{ word: string; notesName: string | null } | null>(null);
  const openNote = () => {
    if (!editor) return;
    const { from, to, empty } = editor.state.selection;
    if (empty) {
      onNotice("주석을 달 단어를 먼저 고르세요.");
      return;
    }
    const { reason, notesName } = notes.describe();
    if (reason) {
      onNotice(reason);
      return;
    }
    setNote({ word: editor.state.doc.textBetween(from, to, " "), notesName });
  };
  const checkId = (id: string, own: string) => (editor ? idProblem(editor.state.doc, id, own) : null);
  const close = () => {
    setLink(null);
    setAttr(null);
    setNote(null);
    editor?.commands.focus();
  };
  // Ctrl+K: 편집 영역 안에서만 받는다(앱 메뉴 단축키가 아님). 편집기의 키 처리로 받아야 방금 누른 위치가 선택에 반영돼 있다.
  const openLinkRef = useRef(openLink);
  openLinkRef.current = openLink;
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const key = new PluginKey("linkShortcut");
    editor.registerPlugin(new Plugin({
      key,
      props: {
        handleKeyDown: (_view, event) => {
          if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || event.key.toLowerCase() !== "k") return false;
          event.preventDefault();
          openLinkRef.current();
          return true;
        },
      },
    }));
    return () => {
      if (!editor.isDestroyed) editor.unregisterPlugin(key);
    };
  }, [editor]);
  return (
    <div className="format-toolbar">
      {formatGroups.map((group, index) => (
        <Fragment key={index}>
          {index > 0 && <span className="divider" />}
          {group.map((item) => (
            <IconButton
              key={item.label}
              label={item.label}
              aria-pressed={
                item.active ? Boolean(formatState?.[item.active]) : undefined
              }
              disabled={!editor}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() =>
                editor && item.run(editor.chain().focus()).run()
              }
            >
              {item.icon}
            </IconButton>
          ))}
        </Fragment>
      ))}
      <span className="divider" />
      <IconButton label="링크 (Ctrl+K)" aria-pressed={Boolean(formatState?.link)} disabled={!editor}
        onMouseDown={(event) => event.preventDefault()} onClick={openLink}>
        <LinkIcon />
      </IconButton>
      <IconButton label="속성 달기 (id·class)" disabled={!editor} onMouseDown={(event) => event.preventDefault()} onClick={openAttr}>
        <TagIcon />
      </IconButton>
      <IconButton label="주석 달기" disabled={!editor} onMouseDown={(event) => event.preventDefault()} onClick={openNote}>
        <ChatBubbleBottomCenterTextIcon />
      </IconButton>
      <NoteDialog open={note !== null} word={note?.word ?? ""} notesName={note?.notesName ?? null} onClose={close}
        onApply={(description) => { notes.add(description); setNote(null); }} />
      <LinkDialog open={link !== null} initial={link?.initial ?? null} targets={linkTargets} needsText={link?.needsText ?? false}
        idProblem={checkId} onClose={close}
        onApply={(values, text) => { if (editor) applyLink(editor, values, text); setLink(null); }}
        onRemove={() => { if (editor) removeLink(editor); setLink(null); }} />
      <AttrDialog open={attr !== null} initial={attr?.initial ?? EMPTY_EXTRA} idProblem={checkId} onClose={close}
        target={attr?.target.kind === "block" ? "커서가 있는 문단" : "고른 글"}
        onApply={(extra) => { if (editor && attr) applyAttrs(editor, attr.target, extra); setAttr(null); }} />
    </div>
  );
}
