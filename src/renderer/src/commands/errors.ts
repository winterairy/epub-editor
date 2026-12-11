import { basename } from "../../../shared/paths";
import type { Reason } from "../lib/xhtml/check";
import type { AppError } from "../../../shared/ipc";

// 4.2의 오류 코드를 화면 문구로 바꾼다. 실제 파일을 찾아야 할 때는 경로를 함께 보여 준다(3.4).
const texts: Record<AppError["code"], string> = {
  NOT_A_PROJECT: "책 프로젝트 폴더가 아닙니다. META-INF/container.xml이 없습니다.",
  OPF_UNREADABLE: "책 정보 파일(OPF)을 읽거나 고치지 못했습니다.",
  APP_META_UNREADABLE: "앱 정보 파일(.epub-studio/project.json)이 손상되어 열지 않았습니다. 파일은 그대로 두었습니다.",
  NEWER_FORMAT: "더 새 버전의 앱에서 만든 책입니다. 앱을 업데이트한 뒤 여세요.",
  FOLDER_EXISTS: "같은 이름의 폴더가 이미 있습니다. 제목이나 위치를 바꾸세요.",
  FOLDER_MISSING: "폴더를 찾을 수 없습니다. 옮겨졌거나 지워졌을 수 있습니다.",
  NO_PERMISSION: "파일에 쓸 권한이 없습니다.",
  NO_SPACE: "저장 공간이 부족합니다.",
  FILE_LOCKED: "다른 프로그램이 파일을 사용 중입니다. 잠시 뒤 다시 저장하세요.",
  READ_ONLY: "읽기 전용 파일이라 쓰지 못했습니다.",
  PATH_REJECTED: "쓸 수 없는 경로입니다.",
  PATH_TOO_LONG: "경로가 너무 깁니다. 더 짧은 위치나 이름을 쓰세요.",
  NAME_INVALID: "Windows에서 쓸 수 없는 이름입니다.",
  NAME_COLLISION: "같은 이름의 파일이 이미 있습니다.",
  NAME_UNDECODABLE: "글자 인코딩을 알 수 없는 파일입니다.",
  NOT_EPUB: "EPUB 파일이 아닙니다.",
  EPUB_DAMAGED: "EPUB 파일이 손상되었습니다.",
  EPUB_PROTECTED: "보호된(DRM) EPUB은 열 수 없습니다.",
  EPUB_LIMIT: "EPUB이 허용 크기를 넘습니다.",
  EPUB_UNSUPPORTED_ZIP: "지원하지 않는 압축 방식입니다.",
  CANCELLED: "취소했습니다.",
  STALE_SESSION: "이미 닫힌 책에 대한 요청이라 처리하지 않았습니다.",
  TOO_LARGE: "파일이 너무 큽니다. 이미지는 파일당 20MB, 한 번에 50MB까지 추가할 수 있습니다.",
  INVALID_REQUEST: "처리할 수 없는 요청입니다.",
  IO_ERROR: "파일을 읽거나 쓰지 못했습니다.",
};

export function errorText(error: AppError): string {
  if (error.code === "INVALID_REQUEST" && error.detail === "IMAGE_TYPE")
    return `PNG, JPEG, GIF, WebP, AVIF, BMP 이미지를 선택하세요.${error.paths?.length ? ` (${error.paths.join(", ")})` : ""}`;
  const where = error.path ?? error.paths?.join(", ");
  return where && error.code !== "FOLDER_EXISTS" && error.code !== "APP_META_UNREADABLE" ? `${texts[error.code]} (${where})` : texts[error.code];
}

// ---- EPUB 열기의 이유 문장(ui-project-storage.md 2.5) ----

/** 바이트는 1024로 나눠 GB·MB(소수 첫째 자리, 0이면 뺌), 개수는 세 자리 쉼표. */
function bytesText(value: number): string {
  const gb = value / 1024 ** 3;
  const [amount, unit] = gb >= 1 ? [gb, "GB"] : [value / 1024 ** 2, "MB"];
  return `${Number(amount.toFixed(1)).toLocaleString("ko-KR")}${unit}`;
}
const countText = (value: number) => value.toLocaleString("ko-KR");

const EPUB_TEXTS: Partial<Record<AppError["code"], string>> = {
  PATH_REJECTED: "프로젝트 폴더 밖을 가리키는 경로(.., 절대 경로, 드라이브 문자)가 들어 있습니다. 안전을 위해 열지 않습니다.",
  PATH_TOO_LONG: "이 위치에 풀면 전체 경로가 247자를 넘는 파일이 있습니다. 더 짧은 경로의 위치나 더 짧은 폴더 이름을 고르세요.",
  NAME_INVALID: "Windows에서 만들 수 없는 이름이 있습니다(CON 같은 예약 이름, < > : \" | ? * 문자, 마침표나 공백으로 끝나는 이름). 이름을 바꿔서 풀지 않습니다.",
  NAME_UNDECODABLE: "EPUB 안의 파일 이름이 UTF-8로 적혀 있지 않아 열 수 없습니다. 이름이 깨지는 것을 막기 위해 다른 인코딩(CP949 등)을 추측하지 않습니다. EPUB을 만든 프로그램에서 UTF-8 이름으로 다시 만들면 열 수 있습니다.",
  NOT_EPUB: "EPUB 파일이 아닙니다. 빈 파일이거나, ZIP 형식이 아니거나, META-INF/container.xml이 없습니다.",
  EPUB_DAMAGED: "파일이 손상되어 읽을 수 없습니다.",
  EPUB_PROTECTED: "보호된(DRM) EPUB은 열 수 없습니다.",
  EPUB_UNSUPPORTED_ZIP: "이 앱이 읽지 못하는 ZIP 형식입니다(ZIP64, 여러 조각으로 나눈 압축, 지원하지 않는 압축 방식).",
  NO_PERMISSION: "이 위치에 쓸 권한이 없습니다. 다른 위치를 고르세요. 만들다 만 폴더는 남기지 않았습니다.",
  NO_SPACE: "저장 공간이 부족합니다. 공간을 비우거나 다른 위치를 고르세요. 만들다 만 폴더는 남기지 않았습니다.",
  INVALID_REQUEST: "고른 파일이나 위치가 더는 유효하지 않습니다. EPUB 파일을 다시 골라 주세요.",
};
const COLLISION_TEXTS: Record<string, string> = {
  DUPLICATE: "EPUB 안에 같은 이름의 항목이 두 번 들어 있습니다.",
  CASE: "대소문자만 다른 이름의 항목이 있습니다. Windows 폴더에는 함께 둘 수 없습니다.",
  FILE_AND_FOLDER: "한 항목의 이름이 다른 항목의 폴더 이름과 같습니다. 같은 자리에 파일과 폴더를 함께 만들 수 없습니다.",
  APP_DIR: "EPUB 안에 앱 전용 폴더와 같은 이름(.epub-studio)의 항목이 있습니다.",
};

/** EPUB 열기 실패의 이유 문장. 파일 목록은 따로 보여 주므로 넣지 않는다. */
export function epubErrorText(error: AppError, folderName = ""): string {
  if (error.code === "FOLDER_EXISTS")
    return `이 위치에 '${error.path ?? folderName}' 폴더가 이미 있고 비어 있지 않습니다. 덮어쓰지 않습니다. 다른 폴더 이름을 적거나 다른 위치를 고르세요. 이미 풀어 둔 책이라면 "프로젝트 열기"로 여세요.`;
  if (error.code === "NAME_COLLISION") return COLLISION_TEXTS[error.detail ?? ""] ?? "이름이 서로 겹치는 항목이 있어 한 폴더에 함께 풀 수 없습니다.";
  if (error.code === "EPUB_LIMIT" && error.limit) {
    const { max, actual } = error.limit;
    const line = {
      FILE_SIZE: `.epub 파일이 ${bytesText(max)}를 넘습니다.${actual !== null ? ` (이 파일: ${bytesText(actual)})` : ""}`,
      ENTRY_COUNT: `안에 든 항목이 ${countText(max)}개를 넘습니다.${actual !== null ? ` (이 파일: ${countText(actual)}개)` : ""}`,
      TOTAL_SIZE: `풀었을 때의 전체 크기가 ${bytesText(max)}를 넘습니다.${actual !== null ? ` (이 파일: ${bytesText(actual)})` : ""}`,
      ENTRY_SIZE: `풀었을 때 ${bytesText(max)}를 넘는 파일이 있습니다.`,
    }[error.detail ?? ""];
    return `열 수 있는 크기를 넘었습니다. ${line ?? ""}`.trim();
  }
  return EPUB_TEXTS[error.code] ?? `파일을 읽거나 쓰는 중에 문제가 생겼습니다. (오류 코드: ${error.code})`;
}

// ---- 일반 편집을 막은 이유(design.md 7.4의 Reason) ----

const NODE_NAMES: Record<string, string> = { comment: "주석", cdata: "CDATA 구간", pi: "처리 지시문" };

/** 코드 편집 전용인 이유. 위치를 알면 줄과 칸을 붙인다. */
export function richReasonText(reason: Reason): string {
  const at = reason.line ? ` (${reason.line}번째 줄${reason.column ? ` ${reason.column}번째 칸` : ""})` : "";
  switch (reason.code) {
    case "XML_ERROR": return `XHTML 문법 오류가 있습니다${at}.${reason.detail ? ` ${reason.detail}` : ""}`;
    case "NO_BODY": return "본문(<body>)을 찾지 못했습니다.";
    case "BLOCKED_ELEMENT": return `일반 편집이 지원하지 않는 <${reason.name}> 요소가 있습니다${at}.`;
    case "BLOCKED_ATTRIBUTE": return `일반 편집이 보존하지 못하는 ${reason.name} 속성이 있습니다${at}.`;
    case "BLOCKED_NODE": return `본문 안에 ${NODE_NAMES[reason.name ?? ""] ?? reason.name}이 있습니다${at}.`;
    case "WHITESPACE_CSS": {
      const where = reason.detail === "LINKED_CSS" ? `${basename(reason.path ?? "")}${reason.line ? `의 ${reason.line}번째 줄` : ""}`
        : reason.detail === "HEAD_STYLE" ? `문서 머리의 <style>${at}` : `요소의 style 속성${at}`;
      return `공백이나 줄바꿈의 표시 방식을 바꾸는 CSS(${reason.name})가 적용되어 있습니다: ${where}.`;
    }
    case "OUTSIDE_SPINE": return "읽기 순서 밖의 문서(목차 문서 등)는 코드 편집으로만 고칩니다.";
    case "ROUNDTRIP_MISMATCH":
      return reason.detail === "INLINE_NESTING"
        ? `서식 요소가 겹친 순서를 일반 편집이 그대로 유지할 수 없습니다${at}.`
        : `일반 편집이 원래 구조를 그대로 유지할 수 없는 부분이 있습니다${at}.`;
  }
}
