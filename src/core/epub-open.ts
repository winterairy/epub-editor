// EPUB 풀기와 확정(design.md 6.3). 검사를 통과한 EPUB을 임시 폴더에 풀고, 임시 폴더를 프로젝트로 읽어 본 뒤
// 이름을 바꿔 확정한다. 어느 단계에서 실패하거나 취소해도 프로젝트 폴더는 남지 않는다(AC-14-16, 21, 24, 25, 31).

import { FsError, type FsPort, type LocationPort } from "./fs-port";
import type { Inspected } from "./epub-inspect";
import { openProject, type OpenedProject } from "./project";
import { extractEntry } from "./zip-read";
import type { AppError, EpubProgress, ProjectWarning, Result } from "../shared/ipc";
import { emptyProjectFile, PROJECT_FILE_PATH, writeProjectFile } from "../shared/project-file";
import { encodeText } from "../shared/text-codec";

export type ExtractOptions = {
  createdBy: string;
  /** 원본 .epub 파일 이름(project.json의 origin). */
  fileName: string;
  onProgress?: (progress: EpubProgress) => void;
  /** 항목 사이마다 확인한다. true면 CANCELLED로 멈추고 임시 폴더를 지운다. */
  isCancelled?: () => boolean;
};

const PROGRESS_INTERVAL_MS = 100;
/** 큰 EPUB을 푸는 동안 창이 멈추지 않도록 항목 사이에 이벤트 루프로 제어를 돌려준다(6.3의 4). */
const yieldToLoop = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** 읽기 단계의 실패를 열기 오류로 바꾼다(6.3의 5): 책 정보 파일을 못 읽으면 EPUB_DAMAGED. */
function readFailure(error: AppError): AppError {
  if (error.code === "NOT_A_PROJECT" || error.code === "OPF_UNREADABLE") return { code: "EPUB_DAMAGED", path: error.path, detail: "OPF" };
  return error;
}

function mergeWarnings(first: ProjectWarning[], second: ProjectWarning[]): ProjectWarning[] {
  const merged = new Map<string, ProjectWarning>();
  for (const warning of [...first, ...second]) {
    const existing = merged.get(warning.code);
    const paths = [...new Set([...(existing?.paths ?? []), ...(warning.paths ?? [])])];
    merged.set(warning.code, { code: warning.code, ...(paths.length ? { paths } : {}) });
  }
  return [...merged.values()];
}

/**
 * 고른 위치 바로 아래 folderName으로 EPUB을 풀어 프로젝트를 만든다.
 * 같은 이름이 이미 있으면 아무것도 만들지 않고 FOLDER_EXISTS(path에 그 이름만, 4.2).
 */
export async function extractEpub(location: LocationPort, folderName: string, bytes: Uint8Array, inspected: Inspected,
  options: ExtractOptions): Promise<Result<{ fs: FsPort; opened: OpenedProject }>> {
  const { onProgress, isCancelled } = options;
  const total = inspected.files.length;
  let lastReport = 0;
  const report = (phase: EpubProgress["phase"], done: number, force = false) => {
    const now = Date.now();
    if (!onProgress || (!force && now - lastReport < PROGRESS_INTERVAL_MS)) return;
    lastReport = now;
    onProgress({ phase, done, total });
  };
  let opened: OpenedProject | null = null;
  try {
    const fs = await location.createFolder(folderName, async (temp) => {
      let written = 0;
      report("extract", 0, true);
      for (const [index, { path, entry }] of inspected.files.entries()) {
        if (isCancelled?.()) throw new FsError("CANCELLED");
        const data = extractEntry(bytes, entry);
        if (!data) throw new FsError("EPUB_DAMAGED", path, "ENTRY");
        // 선언 크기를 믿지 않고 실제로 쓴 양도 한도와 다시 비교한다(6.3의 2).
        written += data.length;
        if (written > inspected.totalSize) throw new FsError("EPUB_DAMAGED", path, "LENGTH");
        // 파일은 언제나 일반 파일로 배타 생성한다. ZIP의 권한·링크 표시는 무시한다(6.3의 3).
        await temp.writeNew(path, data);
        report("extract", index + 1);
        await yieldToLoop();
      }
      if (isCancelled?.()) throw new FsError("CANCELLED");
      report("read", total, true);
      await temp.writeNew(PROJECT_FILE_PATH, encodeText(writeProjectFile(emptyProjectFile({ kind: "epub", fileName: options.fileName.slice(0, 255) }, options.createdBy))));
      // 확정하기 전에 임시 폴더를 프로젝트로 읽어 본다. 실패하면 확정하지 않는다(6.3의 5).
      const read = await openProject(temp);
      if (!read.ok) {
        const error = readFailure(read.error);
        throw new FsError(error.code, error.path, error.detail);
      }
      opened = read.value;
      if (isCancelled?.()) throw new FsError("CANCELLED");
    });
    const result = opened as OpenedProject | null;
    if (!result) throw new FsError("IO_ERROR");
    const obfuscated = new Set(inspected.obfuscated);
    for (const file of result.model.files) if (obfuscated.has(file.path) && !file.marks.includes("obfuscated")) file.marks.push("obfuscated");
    result.model.warnings = mergeWarnings(inspected.warnings, result.model.warnings);
    return { ok: true, value: { fs, opened: result } };
  } catch (error) {
    if (error instanceof FsError) return { ok: false, error: error.code === "FOLDER_EXISTS" ? { code: "FOLDER_EXISTS", path: folderName } : error.toAppError() };
    throw error;
  }
}
