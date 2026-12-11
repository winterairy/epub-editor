// 본문 파일(XHTML 문서 전체)에서 <body> 안쪽만 떼어 일반 편집에 넘기고, 편집 결과를 원래 문서에 되돌려 넣는다.
// <body> 밖(XML 선언, DOCTYPE, head)은 글자 그대로 둔다. 분리·판별·보존의 완성은 TASK-04(design.md 7절).

import { formatHtml } from "./format-html";

export type BodyParts = { before: string; inner: string; after: string };

export function splitBody(text: string): BodyParts | null {
  const open = /<body\b(?:"[^"]*"|'[^']*'|[^'">])*>/i.exec(text);
  if (!open) return null;
  const start = open.index + open[0].length;
  const close = text.toLowerCase().lastIndexOf("</body>");
  if (close < start) return null;
  return { before: text.slice(0, start), inner: text.slice(start, close), after: text.slice(close) };
}

/** 일반 편집기의 HTML을 본문 자리에 넣는다. 블록마다 줄을 나눈다. */
export function joinBody(parts: BodyParts, html: string): string {
  const eol = parts.before.includes("\r\n") ? "\r\n" : "\n";
  // Tiptap은 빈 요소를 <p></p>로 내므로 XHTML로 맞춘다(<br>, <hr> 같은 빈 태그는 스스로 닫음).
  const xhtml = html.replace(/<(br|hr|img)\b([^>]*?)\s*\/?>/gi, "<$1$2/>");
  const body = formatHtml(xhtml).split("\n").join(eol);
  return `${parts.before}${eol}${body}${eol}${parts.after}`;
}

/** 글자 수·검색·미리보기에 쓰는 본문 안쪽. 나눌 수 없으면 전체. */
export const bodyHtml = (text: string) => splitBody(text)?.inner ?? text;
