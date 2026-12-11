// 경로 규칙(design.md 3.5). renderer가 보내는 path, ZIP 항목 이름, OPF의 href, 폴더 이름에 같은 함수를 쓴다.
// OS와 무관한 순수 함수라 Linux의 테스트에서도 Windows 조건을 검증할 수 있다. 유니코드 정규화는 하지 않는다.

import { MAX_COMPONENT, MAX_FOLDER_NAME, MAX_TOTAL_PATH } from "./limits";

export type PathProblem =
  | { code: "PATH_REJECTED"; detail: "EMPTY" | "ABSOLUTE" | "SEPARATOR" | "BACKSLASH" | "COLON" | "CONTROL" | "EMPTY_COMPONENT" | "DOT_COMPONENT" }
  | { code: "NAME_INVALID"; detail: "FORBIDDEN_CHAR" | "RESERVED_NAME" | "TRAILING_DOT_OR_SPACE" }
  | { code: "PATH_TOO_LONG"; detail: "COMPONENT" | "TOTAL" };

const RESERVED = new Set([
  "CON", "PRN", "AUX", "NUL", "CONIN$", "CONOUT$",
  ...Array.from({ length: 10 }, (_, n) => `COM${n}`),
  ...Array.from({ length: 10 }, (_, n) => `LPT${n}`),
]);
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f]/;
const FORBIDDEN = /[<>"|?*]/;

/** 경로 구성요소 하나(폴더 이름 하나, 파일 이름 하나)를 검사한다. 문제가 없으면 null. */
export function checkComponent(name: string): PathProblem | null {
  if (name === "") return { code: "PATH_REJECTED", detail: "EMPTY_COMPONENT" };
  if (name === "." || name === "..") return { code: "PATH_REJECTED", detail: "DOT_COMPONENT" };
  if (name.includes("/")) return { code: "PATH_REJECTED", detail: "SEPARATOR" };
  if (name.includes("\\")) return { code: "PATH_REJECTED", detail: "BACKSLASH" };
  if (name.includes(":")) return { code: "PATH_REJECTED", detail: "COLON" };
  if (CONTROL.test(name)) return { code: "PATH_REJECTED", detail: "CONTROL" };
  if (FORBIDDEN.test(name)) return { code: "NAME_INVALID", detail: "FORBIDDEN_CHAR" };
  if (/[. ]$/.test(name)) return { code: "NAME_INVALID", detail: "TRAILING_DOT_OR_SPACE" };
  const stem = name.includes(".") ? name.slice(0, name.indexOf(".")) : name;
  if (RESERVED.has(stem.toUpperCase())) return { code: "NAME_INVALID", detail: "RESERVED_NAME" };
  if (name.length > MAX_COMPONENT) return { code: "PATH_TOO_LONG", detail: "COMPONENT" };
  return null;
}

/**
 * 프로젝트 기준 상대 경로(`/` 구분)를 검사한다. 문제가 없으면 null.
 * rootLength를 주면 프로젝트 폴더의 절대 경로 길이와 합친 길이도 검사한다(구분자 1자 포함).
 */
export function checkRelPath(path: string, rootLength?: number): PathProblem | null {
  if (path === "") return { code: "PATH_REJECTED", detail: "EMPTY" };
  if (path.startsWith("/") || path.startsWith("\\")) return { code: "PATH_REJECTED", detail: "ABSOLUTE" };
  if (path.includes("\\")) return { code: "PATH_REJECTED", detail: "BACKSLASH" };
  if (path.includes(":")) return { code: "PATH_REJECTED", detail: "COLON" };
  for (const part of path.split("/")) {
    const problem = checkComponent(part);
    if (problem) return problem;
  }
  if (rootLength !== undefined && rootLength + 1 + path.length > MAX_TOTAL_PATH)
    return { code: "PATH_TOO_LONG", detail: "TOTAL" };
  return null;
}

export type Collision = { kind: "DUPLICATE" | "CASE" | "FILE_AND_FOLDER"; paths: string[] };

/**
 * 경로 목록의 충돌을 찾는다(3.5의 "충돌"). 같은 이름 → 대소문자만 다른 이름 → 파일과 폴더 자리 순서로
 * 처음 걸린 종류 하나를 돌려준다(4.2). 없으면 null.
 */
export function findCollision(paths: string[]): Collision | null {
  const seen = new Set<string>();
  for (const path of paths) {
    if (seen.has(path)) return { kind: "DUPLICATE", paths: [path] };
    seen.add(path);
  }
  const byUpper = new Map<string, string[]>();
  for (const path of paths) {
    const key = path.toUpperCase();
    byUpper.set(key, [...(byUpper.get(key) ?? []), path]);
  }
  for (const group of byUpper.values()) if (group.length > 1) return { kind: "CASE", paths: group };
  const files = new Map(paths.map((path) => [path.toUpperCase(), path]));
  for (const path of paths) {
    const parts = path.split("/");
    for (let i = 1; i < parts.length; i++) {
      const folder = parts.slice(0, i).join("/");
      const file = files.get(folder.toUpperCase());
      if (file !== undefined) return { kind: "FILE_AND_FOLDER", paths: [file, path] };
    }
  }
  return null;
}

/**
 * 책 제목에서 폴더 이름을 만든다(2.5). 제목 자체는 바꾸지 않는다.
 * 금지 문자·제어 문자 → `_`, 앞뒤 공백과 끝의 마침표 제거, 비면 "새로운 책", 80자로 자름, 예약 이름이면 첫 마침표 앞에 `_`.
 */
export function folderNameFromTitle(title: string): string {
  // eslint-disable-next-line no-control-regex
  let name = title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_");
  const trim = (value: string) => value.trim().replace(/[. ]+$/, "");
  name = trim(name);
  if (!name) name = "새로운 책";
  name = trim(name.slice(0, MAX_FOLDER_NAME));
  // Windows는 첫 마침표 앞까지를 예약 이름과 비교하므로(nul.txt도 예약) 그 부분 뒤에 `_`를 넣는다.
  const dot = name.indexOf(".");
  const stem = dot < 0 ? name : name.slice(0, dot);
  if (RESERVED.has(stem.toUpperCase())) name = `${stem}_${name.slice(stem.length)}`;
  return name;
}

/** 상대 경로의 폴더 부분. 최상위면 "". */
export function dirname(path: string): string {
  const index = path.lastIndexOf("/");
  return index < 0 ? "" : path.slice(0, index);
}

/** 상대 경로의 파일 이름 부분. */
export function basename(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

/** 폴더와 이름을 잇는다. 폴더가 ""이면 이름만. */
export function joinPath(folder: string, name: string): string {
  return folder ? `${folder}/${name}` : name;
}

export type HrefTarget =
  | { kind: "path"; path: string }
  | { kind: "remote" }
  | { kind: "outside" }
  | { kind: "invalid" };

/**
 * OPF 안의 href(OPF 폴더 기준 URL)를 프로젝트 기준 상대 경로로 바꾼다(3.1).
 * `#` 뒤를 떼고 퍼센트 인코딩을 풀고 `.`·`..`을 정리한다. 원격 주소와 프로젝트 밖은 경로로 다루지 않는다.
 */
export function resolveHref(basePath: string, href: string): HrefTarget {
  const raw = href.split("#")[0].split("?")[0];
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.startsWith("//")) return { kind: "remote" };
  if (raw === "") return { kind: "invalid" };
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return { kind: "invalid" };
  }
  if (decoded.startsWith("/")) return { kind: "outside" };
  const parts = dirname(basePath) ? dirname(basePath).split("/") : [];
  for (const part of decoded.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (!parts.length) return { kind: "outside" };
      parts.pop();
    } else parts.push(part);
  }
  if (!parts.length) return { kind: "invalid" };
  return { kind: "path", path: parts.join("/") };
}

/** 프로젝트 기준 경로 to를 from 파일이 있는 폴더 기준의 href로 바꾼다(퍼센트 인코딩 포함). */
export function relativeHref(from: string, to: string): string {
  const fromParts = dirname(from) ? dirname(from).split("/") : [];
  const toParts = to.split("/");
  let same = 0;
  while (same < fromParts.length && same < toParts.length - 1 && fromParts[same] === toParts[same]) same++;
  const up = fromParts.slice(same).map(() => "..");
  return [...up, ...toParts.slice(same)].map((part) => (part === ".." ? part : encodeURIComponent(part))).join("/");
}

/** 앱 전용 폴더. renderer는 이 아래를 지정할 수 없다(4.1). */
export const APP_DIR = ".epub-studio";
export const isAppPath = (path: string) => path === APP_DIR || path.startsWith(`${APP_DIR}/`);
