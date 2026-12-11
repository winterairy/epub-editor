import type { Node as PMNode } from "@tiptap/pm/model";
import type { Doc } from "../documents";
import { splitBody } from "../xhtml-body";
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

/**
 * 일반 편집기가 쓴 결과를 판별 없이 기억한다. 판별을 통과한 문서를 편집한 결과라 다시 판별하지 않는다.
 * 긴 본문에서 글자마다 판별하면 입력이 늦어지기 때문이다(U-14). 연결 CSS는 편집 전 판별 때의 것을 이어 쓴다.
 */
export function rememberRichOutput(id: string, text: string, doc: PMNode, baseline: string): void {
  const entry = cache.get(id);
  const parts = splitBody(text);
  if (!entry?.result.ok || !parts) return;
  cache.set(id, { text, css: entry.css, result: { ok: true, doc, parts, baseline } });
}

/** 책이 바뀌면 비운다. */
export const clearRichChecks = () => cache.clear();
