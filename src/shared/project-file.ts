// 앱 전용 정보의 형식(design.md 3.3): 프로젝트 폴더의 `.epub-studio/project.json`과 사용자 데이터 폴더의 `app-state.json`.

import { z } from "zod";
import { FORMAT_VERSION } from "./limits";

const relPath = z.string().min(1).max(1024); // 내용 검사는 paths.checkRelPath로 한 번 더

export const trashEntrySchema = z.object({
  id: z.uuid(),
  originalPath: relPath,
  role: z.enum(["body", "xhtml-other", "style", "image"]),
  displayName: z.string().max(200).nullable(),
  deletedAt: z.iso.datetime(),
  storedName: z.string().min(1).max(255),
  size: z.number().int().nonnegative(),
  manifest: z.object({ itemXml: z.string().max(4096) }).strict().nullable(),
  spine: z.object({
    itemrefXml: z.string().max(4096),
    index: z.number().int().nonnegative(),
    afterIdref: z.string().max(512).nullable(),
  }).strict().nullable(),
}).strict();
export type TrashEntry = z.infer<typeof trashEntrySchema>;

export const projectFileSchema = z.object({
  formatVersion: z.literal(FORMAT_VERSION),
  createdBy: z.string().max(50),
  origin: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("new") }).strict(),
    z.object({ kind: z.literal("epub"), fileName: z.string().max(255) }).strict(),
    z.object({ kind: z.literal("folder") }).strict(),
  ]),
  displayNames: z.record(relPath, z.string().min(1).max(200)),
  trash: z.array(trashEntrySchema).max(10000),
  // 휴지통 항목의 자리표까지 포함한 읽기 순서(core/trash-order). 자리표가 없으면 두지 않는다.
  order: z.array(z.string().min(3).max(1100)).max(20000).optional(),
  // 책 설정에서 고른 주석 페이지. 없으면 앱이 링크로 찾는다(2026-12-11 TASK-03).
  notesPage: relPath.optional(),
}).strict();
export type ProjectFile = z.infer<typeof projectFileSchema>;

export const PROJECT_FILE_PATH = ".epub-studio/project.json";

export type ProjectFileRead =
  | { ok: true; value: ProjectFile }
  | { ok: false; code: "NEWER_FORMAT" | "APP_META_UNREADABLE" };

/**
 * project.json의 글을 읽는다(2.5). 형식 버전이 이 앱보다 크면 Zod 검증보다 먼저 NEWER_FORMAT으로 답한다.
 * 깨졌거나 스키마에 맞지 않으면 APP_META_UNREADABLE. 자동으로 초기화하지 않는다.
 */
export function readProjectFile(text: string): ProjectFileRead {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, code: "APP_META_UNREADABLE" };
  }
  const version = (data as { formatVersion?: unknown } | null)?.formatVersion;
  if (typeof version === "number" && version > FORMAT_VERSION) return { ok: false, code: "NEWER_FORMAT" };
  const parsed = projectFileSchema.safeParse(data);
  return parsed.success ? { ok: true, value: parsed.data } : { ok: false, code: "APP_META_UNREADABLE" };
}

/** project.json을 쓸 글. 사람이 읽을 수 있게 들여쓰고 끝에 줄바꿈을 둔다. */
export function writeProjectFile(value: ProjectFile): string {
  return `${JSON.stringify(projectFileSchema.parse(value), null, 2)}\n`;
}

export function emptyProjectFile(origin: ProjectFile["origin"], createdBy: string): ProjectFile {
  return { formatVersion: FORMAT_VERSION, createdBy, origin, displayNames: {}, trash: [] };
}

export const appStateSchema = z.object({
  formatVersion: z.literal(FORMAT_VERSION),
  recent: z.array(z.object({
    id: z.uuid(),
    path: z.string().max(1024),
    title: z.string().max(500),
    openedAt: z.iso.datetime(),
  }).strict()).max(10),
  lastOpenId: z.uuid().nullable(),
  pendingTempDirs: z.array(z.string().max(1024)).max(50),
}).strict();
export type AppState = z.infer<typeof appStateSchema>;

export const emptyAppState = (): AppState => ({ formatVersion: FORMAT_VERSION, recent: [], lastOpenId: null, pendingTempDirs: [] });
