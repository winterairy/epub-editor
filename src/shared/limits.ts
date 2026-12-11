// 한도 값(D-14와 design.md 4.3, 5.1). main과 core가 검증에, renderer가 안내 문구의 숫자에 같은 값을 쓴다.

const MiB = 1024 * 1024;
const GiB = 1024 * MiB;

/** 앱 전용 정보(project.json, app-state.json)의 형식 버전. 스키마가 바뀌면 올린다(2.5). */
export const FORMAT_VERSION = 1;

/** 프로젝트 폴더의 절대 경로를 포함한 전체 경로의 최대 길이(UTF-16 단위, D-14). */
export const MAX_TOTAL_PATH = 247;
/** 경로 구성요소 하나의 최대 길이. */
export const MAX_COMPONENT = 255;
/** 폴더 이름을 책 제목에서 만들 때 자르는 길이(2.5). */
export const MAX_FOLDER_NAME = 80;

/** 글로 편집할 수 있는 파일의 최대 크기(2.6). */
export const MAX_TEXT_BYTES = 16 * MiB;
/** 저장 요청 하나의 항목 수와 합계 크기(4.3). */
export const MAX_SAVE_ITEMS = 200;
export const MAX_SAVE_BYTES = 64 * MiB;
/** 책 제목의 최대 길이(4.3). */
export const MAX_TITLE = 500;
/** 이미지 한도(4.3, 지금 값 유지). */
export const MAX_IMAGE_BYTES = 20 * 1000 * 1000;
export const MAX_IMAGE_BATCH_BYTES = 50 * 1000 * 1000;
/** 이미지 보기로 읽는 최대 크기(4.3의 file:readBytes). */
export const MAX_READ_BYTES = 64 * MiB;

/** EPUB 열기의 한도(D-14). */
export const EPUB_LIMITS = {
  fileSize: 1 * GiB,
  entryCount: 10_000,
  totalSize: 2 * GiB,
  entrySize: 512 * MiB,
} as const;

/** 복구본 보관 주기(5.1, D-12). */
export const RECOVERY_IDLE_MS = 1_000;
export const RECOVERY_MAX_INTERVAL_MS = 5_000;
