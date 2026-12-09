import { Fragment } from "react";
import { useEditorState } from "@tiptap/react";
import type { ChainedCommands, Editor } from "@tiptap/core";
import {
  Bars3BottomLeftIcon, BoldIcon, CodeBracketIcon, ItalicIcon, ListBulletIcon,
  MinusIcon, NumberedListIcon, StrikethroughIcon, UnderlineIcon,
} from "@heroicons/react/24/outline";
import { IconButton } from "../IconButton";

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

// 일반 편집의 서식 도구 11개. 누름 상태는 편집기의 선택 위치에서 읽는다.
export function FormatToolbar({ editor }: { editor: Editor | null }) {
  const formatState = useEditorState({
    editor,
    selector: ({ editor }) => (editor ? readFormatState(editor) : null),
  });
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
    </div>
  );
}
