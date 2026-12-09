# TASK-01 개발 진행 기록

[design.md 10절](design.md#10-개발-순서-제안)의 개발 단위를 어떻게 진행했는지 적은 기록입니다. 계획과 규칙은 design.md에 있고, 여기에는 실제로 한 일과 결과, 계획과 달라진 점만 적습니다. renderer 계층 분리(조각 1~7)는 [계층 분리 진행 기록](layer-split-log.md)에 따로 있습니다.

## 요약

| 날짜 | 커밋 | 단위 | 한 일 | 테스트 |
| --- | --- | --- | --- | --- |
| 2026-12-09 | fed7971 | 1 공통 기반 | `shared/paths`, `shared/xml-scan`, `shared/ipc`, `shared/project-file`, `shared/text-codec`, `shared/limits` | `tests/shared-*.spec.ts` 12개 |
| 2026-12-09 | 92058ae | 2 파일 계층 | `core/fs-port`, `main/node-fs`, `core/memory-fs` | `tests/node-fs.spec.ts` 6개 |
| 2026-12-09 | 이 기록과 같은 커밋 | 3 프로젝트 열기·만들기 | `core/opf`, `core/project`, `core/new-book` | `tests/core-project.spec.ts` 11개 |

단위 0(XHTML 표본 검증)은 아직 시작하지 않았습니다. 사용자가 줄 EPUB 표본(U-03)을 아직 받지 않았고, 표본 검증은 DOM이 필요해 브라우저 테스트 페이지에서 해야 합니다. 단위 1~3은 화면(`src/renderer`)을 건드리지 않았습니다. 화면은 아직 프로토타입 보관 방식 그대로입니다.

## 단위별 결과

### 단위 1: 공통 기반 (`src/shared/`)

| 파일 | 내용 |
| --- | --- |
| `paths.ts` | 3.5의 경로 규칙(형태, Windows 금지 문자·예약 이름·끝 글자, 구성요소 255자·전체 247자), 경로 목록의 충돌(같은 이름 → 대소문자 → 파일과 폴더 자리), 책 제목에서 폴더 이름 만들기(2.5), OPF `href` ↔ 프로젝트 기준 경로 |
| `xml-scan.ts` | 위치를 돌려주는 XML 토큰 스캐너, 태그 짝·이름공간까지 확인하는 작은 요소 트리. 사용자 정의 엔티티는 펼치지 않음 |
| `ipc.ts` | 오류 코드 25개와 `detail` 키 검사, `Result`, `FileEntry`·`ProjectSnapshot` 등 주요 타입, 24개 채널의 입력 Zod 스키마 |
| `project-file.ts` | `project.json`·`app-state.json` 스키마. 형식 버전을 Zod 검증보다 먼저 봄 |
| `text-codec.ts` | UTF-8(BOM 유무)·BOM 있는 UTF-16 해석과 되돌리기, 줄 끝 기억, Web Crypto의 SHA-256 |
| `limits.ts` | D-14와 4.3의 한도 값 |

### 단위 2: 파일 계층

- `core/fs-port.ts`: `FsPort`(프로젝트 폴더 하나)와 `LocationPort`(사용자가 고른 위치 하나. 그 바로 아래 새 폴더 하나만 만듦), 4.2 코드를 싣는 `FsError`.
- `main/node-fs.ts`: 모든 읽기·쓰기 직전에 4.1의 4 순서로 검증(문자열 규칙 → `resolve` 결과가 뿌리 안 → 실제로 있는 가장 깊은 상위 폴더의 `realpath`가 뿌리 안 → 대상이 링크가 아님). 교체는 `.epub-studio/tmp/`의 임시 파일 → 이름 바꾸기, `EPERM`/`EBUSY`/`EACCES`면 100ms부터 5번 다시 시도. 새 프로젝트 폴더는 위치 안의 숨긴 임시 이름으로 다 채운 뒤 이름을 바꿔 확정하고, 실패하면 임시 폴더를 지움.
- `core/memory-fs.ts`: 같은 약속의 메모리 구현. core 테스트와 브라우저 UI 모드(단위 4)의 바탕.
- 테스트에서 이름 바꾸기 실패(잠김)와 쓰는 도중 실패(공간 부족)를 주입해, 원래 파일이 그대로이고 임시 파일·반쯤 쓰인 파일이 남지 않는 것을 확인했습니다. 폴더 밖 경로, 링크를 거쳐 밖으로 나가는 경로, 링크 파일 자체는 모두 거부되고 밖의 파일은 바뀌지 않습니다.

### 단위 3: 프로젝트 열기·만들기 (`src/core/`)

- `opf.ts`: `container.xml`의 첫 OPF rootfile, OPF의 책 정보(첫 `dc:title`·`dc:creator`·`dc:language`, `unique-identifier`가 가리키는 식별자, 버전), manifest, spine, NCX와 표지 표시.
- `project.ts`: `openProject(fs)`. 읽기만 합니다. 파일마다 역할(`body`, `xhtml-other`, `style`, `image`, `unmanaged`), 표시 이름, 없는 파일, 편집 가능 여부, 표시(`nav`, `ncx`, `cover`, `opf`)를 정하고 경고(없는 파일, `mimetype`, rootfile 여러 개, 원격 자원, 폴더 밖 `href`)를 모읍니다. 휴지통 항목은 5.5의 해석(끝나지 않은 삭제는 무시)을 따릅니다.
- `new-book.ts`: 2.1의 표준 배치로 EPUB 3 새 책을 만듭니다(`mimetype`, `container.xml`, `content.opf`, `nav.xhtml`, `text/chapter-001.xhtml`, `styles/style.css`, `.epub-studio/project.json`). 표시 이름은 `1장`, `스타일`. 본문 파일 틀은 2.6대로(EPUB 2용 틀도 있음).
- 테스트로 확인한 수용 기준(파일 부분): AC-01-02, 03, 04, 06, 07, 09, 10, 11, 12, 13, 14. AC-01-01은 네이티브 폴더 선택이 빠진 부분까지.

## 계획과 달라진 점

| 대상 | 계획 | 실제 | 이유 |
| --- | --- | --- | --- |
| OPF 읽기 | xmlbuilder2(3.1, ADR-05) | `shared/xml-scan`의 요소 트리(`parseXml`) | xmlbuilder2 4.0.3은 `<a><b></a>`처럼 태그 짝이 틀린 XML을 오류 없이 받아들여 "OPF를 읽을 수 없음"(AC-01-11)을 판단할 수 없었습니다. 쓰기(단위 6)에 필요한 위치 정보도 주지 않습니다. 하나의 파서로 읽고 쓰면 브라우저 번들 문제(R-07)도 없어집니다. design.md의 3.1과 ADR-05를 고쳤습니다 |
| 예약 이름의 폴더 이름 | "끝에 `_` 추가"(2.5) | 첫 마침표 앞에 `_`(`nul.txt` → `nul_.txt`, `CON` → `CON_`) | Windows는 첫 마침표 앞까지를 예약 이름과 비교하므로 `nul.txt_`도 예약 이름입니다. 테스트가 찾았습니다. design.md 2.5를 고쳤습니다 |
| 새 책의 저자 | (정하지 않음) | `dc:creator`를 넣지 않음. 책 정보의 저자는 빈 값 | `project:create`는 제목만 받습니다. 저자는 책 설정에서 넣고 저장 때(단위 6) 요소를 더합니다(3.1의 "없으면 요소 추가") |
| 새 책 본문의 처음 내용 | (정하지 않음) | `<h1>제목</h1>`과 빈 문단 | 프로토타입의 새 책과 비슷하게 두었습니다 |
| `OBFUSCATED_FONTS` 경고 | 열기 결과의 경고 | 아직 만들지 않음 | `META-INF/encryption.xml`을 읽는 일은 EPUB 열기(단위 11)와 함께 합니다 |

## 테스트 결과와 환경

- 단위마다 `pnpm run typecheck` 통과. 단위 1~3의 Node 테스트 29개 통과. 화면 테스트를 포함한 전체 63개 가운데 61개 통과.
- 실패 2개는 이번 변경과 무관합니다(단위 1~3은 화면 코드를 바꾸지 않음).
  - `persistence.spec.ts`의 "브라우저 프로세스를 종료하고 같은 프로필로 재실행해도 휴지통을 복원한다": 계층 분리 전부터 이 클라우드 환경에서 실패합니다([계층 분리 진행 기록](layer-split-log.md#테스트-결과와-환경)).
  - `persistence.spec.ts`의 "손상된 브라우저 보관 데이터도 자동 초기화하지 않는다": 전체 실행에서 한 번 실패했고 단독으로는 세 번 모두 통과했습니다. 타이밍에 따라 흔들리는 테스트로 보입니다.
- 실행 방법은 계층 분리 진행 기록과 같습니다(`CHROMIUM_PATH`를 지정해 `pnpm run test:e2e`).
- Windows에서만 확인할 수 있는 것(실제 NTFS의 예약 이름·대소문자·긴 경로·정션, 백신이 잠근 파일)은 아직 확인하지 않았습니다(C-06).

## 다음: 단위 4 전에 정할 것

단위 4(renderer 작업 상태 교체)는 화면이 쓰는 저장 방식을 프로토타입 보관에서 프로젝트 폴더로 바꿉니다. 계획 순서대로 하면 단위 4가 끝난 뒤 단위 6(저장)·9(복구본)·10(휴지통)이 끝날 때까지 브라우저 화면에서 저장·자동 보관·휴지통이 동작하지 않는 기간이 생기고, 그 기능을 보는 기존 화면 테스트(persistence, trash, resources)를 고치거나 잠시 빼야 합니다. 진행 방식은 사용자에게 묻습니다.
