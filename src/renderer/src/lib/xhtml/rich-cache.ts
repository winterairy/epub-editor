import type { Doc } from "../documents";
import { checkRichEditable, type RichCheck } from "./check";

// 판별 결과를 파일마다 기억한다. 본문과 그 파일이 연결한 CSS의 내용이 같으면 다시 판별하지 않는다(design.md 7.4).

type Entry = { text: string; css: Map<string, string | undefined>; result: RichCheck };
const cache = new Map<string, Entry>();

/** 읽기 순서 밖의 XHTML(목차 문서 등)은 코드 편집 전용이다(AC-14-29). */
const OUTSIDE_SPINE: RichCheck = { ok: false, reasons: [{ code: "OUTSIDE_SPINE", line: null, column: null }] };

/** 프로젝트 안 CSS 파일의 지금 내용(편집 중 포함). 없으면 undefined. */
export const cssReader = (docs: Doc[]) => (path: string) => docs.find((item) => item.id === path && item.kind === "css")?.text;

export function richCheckFor(doc: Doc, docs: Doc[]): RichCheck {
  if (doc.role !== "body") return OUTSIDE_SPINE;
  const readCss = cssReader(docs);
  const entry = cache.get(doc.id);
  if (entry && entry.text === doc.text && [...entry.css].every(([path, text]) => readCss(path) === text)) return entry.result;
  const css = new Map<string, string | undefined>();
  const result = checkRichEditable(doc.text, doc.id, (path) => {
    const text = readCss(path);
    css.set(path, text);
    return text;
  });
  cache.set(doc.id, { text: doc.text, css, result });
  return result;
}

/** 책이 바뀌면 비운다. */
export const clearRichChecks = () => cache.clear();
