// core가 파일을 다루는 유일한 길(design.md 1절). core는 node:fs, electron, DOM을 직접 import하지 않는다.
// 구현: main/node-fs(실제 파일), core/memory-fs(테스트·브라우저 UI 모드의 바탕).

import type { AppError, ErrorCode } from "../shared/ipc";

export type FsStat = { kind: "file" | "dir"; size: number; mtimeMs: number };
export type FsFile = { path: string; size: number };

/** 파일 계층의 실패. code는 4.2의 오류 코드이고 path는 프로젝트 기준 경로(절대 경로는 넣지 않음). */
export class FsError extends Error {
  constructor(readonly code: ErrorCode, readonly path?: string, readonly detail?: string) {
    super(`${code}${path ? ` ${path}` : ""}${detail ? ` (${detail})` : ""}`);
  }
  toAppError(): AppError {
    return { code: this.code, ...(this.path !== undefined ? { path: this.path } : {}), ...(this.detail !== undefined ? { detail: this.detail } : {}) };
  }
}

/** 프로젝트 폴더 하나에 묶인 파일 접근. 모든 경로는 프로젝트 기준 상대 경로(`/` 구분)이고 매번 검증한다. */
export interface FsPort {
  /** 표시용 위치(사용자에게 보여 줄 문자열. 다시 받아 열지 않는다). */
  readonly displayPath: string;
  /** 프로젝트 폴더 절대 경로의 길이(247자 검사용). 브라우저 모드는 0. */
  readonly rootLength: number;
  readBytes(path: string): Promise<Uint8Array>;
  /** 없으면 null. 링크는 따라가지 않고 거부한다. */
  stat(path: string): Promise<FsStat | null>;
  /** 폴더 아래의 모든 파일(하위 폴더 포함). 심볼릭 링크는 넣지 않는다. */
  listFiles(): Promise<FsFile[]>;
  /** 없는 파일을 새로 만든다(배타 생성). 상위 폴더는 만든다. 이미 있으면 NAME_COLLISION. */
  writeNew(path: string, bytes: Uint8Array): Promise<void>;
  /** 있는 파일을 안전하게 교체한다(임시 파일 → 이름 바꾸기, 5.3). */
  replace(path: string, bytes: Uint8Array): Promise<void>;
  remove(path: string): Promise<void>;
  removeDir(path: string): Promise<void>;
}

/** 사용자가 고른 위치(폴더) 하나에 묶인 접근. 그 바로 아래에 새 프로젝트 폴더 하나만 만들 수 있다(4.1의 2). */
export interface LocationPort {
  readonly displayPath: string;
  /** 위치 바로 아래 name이 이미 있는지. */
  exists(name: string): Promise<boolean>;
  /**
   * 임시 폴더를 만들어 build로 채운 뒤 name으로 확정한다. build나 확정이 실패하면 임시 폴더를 지우고 오류를 던진다(C-03).
   * name이 이미 있으면 아무것도 만들지 않고 FOLDER_EXISTS.
   */
  createFolder(name: string, build: (fs: FsPort) => Promise<void>): Promise<FsPort>;
}
