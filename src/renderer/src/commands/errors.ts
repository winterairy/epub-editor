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
