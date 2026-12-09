import { test, expect } from "@playwright/test";
import { appErrorSchema, channelInputs, saveRequestSchema } from "../src/shared/ipc";
import { emptyProjectFile, readProjectFile, writeProjectFile } from "../src/shared/project-file";
import { decodeText, encodeText } from "../src/shared/text-codec";

test("project.json의 형식 버전을 검증보다 먼저 본다 (AC-01-13)", () => {
  const file = emptyProjectFile({ kind: "new" }, "0.1.0");
  expect(readProjectFile(writeProjectFile(file))).toEqual({ ok: true, value: file });
  expect(readProjectFile(JSON.stringify({ formatVersion: 2, whatever: true }))).toEqual({ ok: false, code: "NEWER_FORMAT" });
  expect(readProjectFile("{broken")).toEqual({ ok: false, code: "APP_META_UNREADABLE" });
  expect(readProjectFile(JSON.stringify({ ...file, extra: 1 }))).toEqual({ ok: false, code: "APP_META_UNREADABLE" });
  expect(readProjectFile(JSON.stringify({ ...file, formatVersion: 0 }))).toEqual({ ok: false, code: "APP_META_UNREADABLE" });
});

test("오류의 detail 키와 채널 입력을 검사한다", () => {
  expect(appErrorSchema.safeParse({ code: "EPUB_LIMIT", detail: "FILE_SIZE", limit: { max: 1, actual: 2 } }).success).toBe(true);
  expect(appErrorSchema.safeParse({ code: "EPUB_LIMIT" }).success).toBe(false);
  expect(appErrorSchema.safeParse({ code: "NAME_COLLISION", detail: "OTHER" }).success).toBe(false);
  expect(appErrorSchema.safeParse({ code: "IO_ERROR", limit: { max: 1, actual: null } }).success).toBe(false);
  expect(channelInputs["project:create"].safeParse({ discardUnsaved: false, title: "책", locationToken: "t" }).success).toBe(true);
  expect(channelInputs["project:create"].safeParse({ discardUnsaved: false, title: "책", locationToken: "t", path: "/x" }).success).toBe(false);
  expect(channelInputs["file:readText"].safeParse({ sessionId: "s", path: "" }).success).toBe(false);
  expect(saveRequestSchema.safeParse({ sessionId: "s", writes: [], creates: [{ path: "a.css", role: "style", text: "", displayName: "스타일", insertAfter: null }] }).success).toBe(true);
});

test("글의 인코딩·BOM·줄 끝을 기억하고 그대로 되돌린다", () => {
  for (const [encoding, bom] of [["utf-8", false], ["utf-8", true], ["utf-16le", true], ["utf-16be", true]] as const) {
    const bytes = encodeText("가나\r\n다\r\n", encoding, bom);
    const decoded = decodeText(bytes);
    expect(decoded).toEqual({ text: "가나\r\n다\r\n", encoding, bom, eol: "\r\n" });
    expect(Array.from(encodeText(decoded!.text, decoded!.encoding, decoded!.bom))).toEqual(Array.from(bytes));
  }
  expect(decodeText(new Uint8Array([0xff, 0xff, 0x00]))).toBeNull();
  expect(decodeText(new TextEncoder().encode("a\nb\r\nc\n"))?.eol).toBe("\n");
});
