// 프로젝트 폴더 열기(design.md 2.5, 3.1~3.4, 5.5의 해석). 읽기만 한다: 열기만으로는 폴더에 아무것도 만들거나 바꾸지 않는다(AC-01-10, 14).

import { FsError, type FsPort } from "./fs-port";
import { CONTAINER_PATH, readContainer, readOpf, type OpfModel } from "./opf";
import { fail, ok, type FileEntry, type FileMark, type FileRole, type ProjectSnapshot, type ProjectWarning, type Result } from "../shared/ipc";
import { basename, isAppPath } from "../shared/paths";
import { PROJECT_FILE_PATH, readProjectFile, type ProjectFile } from "../shared/project-file";
import { decodeText, sha256 } from "../shared/text-codec";
import { MAX_TEXT_BYTES } from "../shared/limits";

/** 세션·표시 위치·복구본(main이 붙임)을 뺀 열기 결과. */
export type ProjectModel = Omit<ProjectSnapshot, "sessionId" | "displayPath" | "recovery">;
export type OpenedProject = { model: ProjectModel; projectFile: ProjectFile | null; opf: OpfModel; opfText: string };

const XHTML = "application/xhtml+xml";
const decoder = new TextDecoder();

async function readOptional(fs: FsPort, path: string): Promise<Uint8Array | null> {
  return (await fs.stat(path))?.kind === "file" ? fs.readBytes(path) : null;
}

function roleOf(mediaType: string | null, inSpine: boolean, inManifest: boolean): FileRole {
  if (!inManifest || !mediaType) return "unmanaged";
  if (mediaType === XHTML) return inSpine ? "body" : "xhtml-other";
  if (mediaType === "text/css") return "style";
  if (mediaType.startsWith("image/")) return "image";
  return "unmanaged";
}

/** 프로젝트 폴더를 읽어 책 모델을 만든다. 예상한 실패는 값으로 돌려준다. */
export async function openProject(fs: FsPort): Promise<Result<OpenedProject>> {
  try {
    return await read(fs);
  } catch (error) {
    if (error instanceof FsError) return { ok: false, error: error.toAppError() };
    throw error;
  }
}

async function read(fs: FsPort): Promise<Result<OpenedProject>> {
  // 2.5: container.xml이 없으면 프로젝트가 아님, 그것이 가리키는 OPF를 못 읽으면 책 정보를 읽을 수 없음.
  const containerBytes = await readOptional(fs, CONTAINER_PATH);
  if (!containerBytes) return fail("NOT_A_PROJECT");
  const container = readContainer(decodeText(containerBytes)?.text ?? "");
  if (!container) return fail("OPF_UNREADABLE", { path: CONTAINER_PATH });
  const { opfPath } = container;
  const opfBytes = await readOptional(fs, opfPath);
  const opfText = opfBytes ? decodeText(opfBytes)?.text : undefined;
  const opf = opfText === undefined ? null : readOpf(opfText, opfPath);
  if (!opfBytes || opfText === undefined || !opf) return fail("OPF_UNREADABLE", { path: opfPath });

  // 2.5: project.json은 없으면 빈 것으로 본다. 형식 버전이 크면 열지 않는다.
  let projectFile: ProjectFile | null = null;
  const projectBytes = await readOptional(fs, PROJECT_FILE_PATH);
  if (projectBytes) {
    const parsed = readProjectFile(decoder.decode(projectBytes));
    if (!parsed.ok) return fail(parsed.code, { path: PROJECT_FILE_PATH });
    projectFile = parsed.value;
  }
  const displayNames = projectFile?.displayNames ?? {};

  const listed = (await fs.listFiles()).filter((file) => !isAppPath(file.path));
  const sizes = new Map(listed.map((file) => [file.path, file.size]));
  const warnings: ProjectWarning[] = [];
  if (container.rootfileCount > 1) warnings.push({ code: "MULTIPLE_ROOTFILES" });
  const mimetype = await readOptional(fs, "mimetype");
  if (mimetype && decoder.decode(mimetype) !== "application/epub+zip") warnings.push({ code: "MIMETYPE", paths: ["mimetype"] });

  const remote = opf.manifest.filter((item) => item.target === "remote").map((item) => item.href);
  if (remote.length) warnings.push({ code: "REMOTE_RESOURCE", paths: remote });
  const outside = opf.manifest.filter((item) => item.target === "outside" || item.target === "invalid").map((item) => item.href);
  if (outside.length) warnings.push({ code: "HREF_OUTSIDE", paths: outside });

  const byId = new Map(opf.manifest.map((item) => [item.id, item]));
  const spineRefs = opf.spine.map((ref) => ({ ref, item: byId.get(ref.idref) })).filter((entry) => entry.item?.path);
  const spinePaths = new Map<string, boolean>();
  for (const { ref, item } of spineRefs) if (!spinePaths.has(item!.path!)) spinePaths.set(item!.path!, ref.linear);

  const entries = new Map<string, FileEntry>();
  const entry = (path: string, base: Partial<FileEntry>): FileEntry => {
    const existing = entries.get(path);
    if (existing) return existing;
    const created: FileEntry = {
      path, role: "unmanaged", displayName: displayNames[path] ?? basename(path), manifestId: null, mediaType: null,
      inSpine: false, linear: true, size: sizes.get(path) ?? 0, missing: !sizes.has(path), editable: false, marks: [], ...base,
    };
    entries.set(path, created);
    return created;
  };
  for (const item of opf.manifest) {
    if (!item.path || isAppPath(item.path)) continue;
    const inSpine = spinePaths.has(item.path) && item.mediaType === XHTML;
    const marks: FileMark[] = [];
    if (item.properties.includes("nav")) marks.push("nav");
    if (item.id === opf.tocId || item.mediaType === "application/x-dtbncx+xml") marks.push("ncx");
    if (item.properties.includes("cover-image") || item.id === opf.coverId) marks.push("cover");
    entry(item.path, {
      role: roleOf(item.mediaType, inSpine, true), manifestId: item.id, mediaType: item.mediaType,
      inSpine, linear: spinePaths.get(item.path) ?? true, marks,
    });
  }
  entry(opfPath, { marks: ["opf"] });
  for (const file of listed) entry(file.path, {});

  // 글로 편집하는 파일은 크기 한도 안이고 글로 해석되는지 본다(2.6).
  for (const file of entries.values()) {
    if (file.missing || !["body", "xhtml-other", "style"].includes(file.role) || file.size > MAX_TEXT_BYTES) continue;
    file.editable = decodeText(await fs.readBytes(file.path)) !== null;
  }
  const missing = [...entries.values()].filter((file) => file.missing).map((file) => file.path);
  if (missing.length) warnings.push({ code: "MISSING_FILES", paths: missing });

  // 5.5: 원래 경로에 파일이 있고 OPF에도 있는 휴지통 항목은 끝나지 않은 삭제로 보고 무시한다.
  const trash = (projectFile?.trash ?? []).filter((item) => {
    const file = entries.get(item.originalPath);
    return !(file && !file.missing && file.manifestId);
  });

  const order = (file: FileEntry) => (file.inSpine ? [...spinePaths.keys()].indexOf(file.path) : Number.MAX_SAFE_INTEGER);
  const files = [...entries.values()].sort((a, b) => order(a) - order(b) || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return ok({
    model: {
      book: { title: opf.title, author: opf.author, language: opf.language, identifier: opf.identifier, epubVersion: opf.version },
      opfPath,
      opfHash: await sha256(opfBytes),
      files,
      spine: [...spinePaths.keys()].filter((path) => entries.get(path)?.role === "body"),
      trash,
      warnings,
      notesPage: projectFile?.notesPage ?? null,
    },
    projectFile,
    opf,
    opfText,
  });
}
