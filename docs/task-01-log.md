# TASK-01 개발 진행 기록

[design.md 10절](design.md#10-개발-순서-제안)의 개발 단위를 어떻게 진행했는지 적은 기록입니다. 계획과 규칙은 design.md에 있고, 여기에는 실제로 한 일과 결과, 계획과 달라진 점만 적습니다. renderer 계층 분리(조각 1~7)는 [계층 분리 진행 기록](layer-split-log.md)에 따로 있습니다.

## 요약

| 날짜 | 커밋 | 단위 | 한 일 | 테스트 |
| --- | --- | --- | --- | --- |
| 2026-12-09 | fed7971 | 1 공통 기반 | `shared/paths`, `shared/xml-scan`, `shared/ipc`, `shared/project-file`, `shared/text-codec`, `shared/limits` | `tests/shared-*.spec.ts` 12개 |
| 2026-12-09 | 92058ae | 2 파일 계층 | `core/fs-port`, `main/node-fs`, `core/memory-fs` | `tests/node-fs.spec.ts` 6개 |
| 2026-12-09 | e181164 | 3 프로젝트 열기·만들기 | `core/opf`, `core/project`, `core/new-book` | `tests/core-project.spec.ts` 11개 |
| 2026-12-09 | 8d3d43c | 6·9·10의 core 부분 | `core/opf-edit`, `core/session`, `core/recovery`, `core/backend` | `tests/core-save.spec.ts` 12개 |
| 2026-12-09 | 86d789f | 4·5·7·8·9·10의 화면과 Electron 연결 | `shared/store-api`, `store/`(ElectronStore·BrowserStore), `state/project-state`, `commands/`, main·preload 다시 쓰기, 시작 화면 | 화면 테스트 다시 쓰기 |
| 2026-12-09 | 2b1672a | 문구·색 정리 | 상태 색 토큰, destructive 버튼 대비, 파일 탭 포커스 외곽선 | AC-01-50, 51 테스트 |

단위 0(XHTML 표본 검증)은 아직 시작하지 않았습니다. 사용자가 줄 EPUB 표본(U-03)을 아직 받지 않았고, 표본 검증은 DOM이 필요해 브라우저 테스트 페이지에서 해야 합니다. 단위 4~10은 계획 순서(4 → 5 → 6 …)가 아니라 **core의 저장·휴지통·복구본(6·9·10의 core)을 먼저 만들고 그다음 화면을 한 번에 바꾸는** 순서로 했습니다. 계획 순서대로 하면 화면을 바꾼 뒤 저장·휴지통이 동작하지 않는 기간이 생기고 그동안 기존 화면 테스트를 빼야 했기 때문입니다(아래 "단위 4 전에 정한 것"). 단위 11 이후(EPUB 열기, 코드 편집, 판별과 차단, 일반 편집 보존)는 TASK-14·TASK-04의 범위라 이번에 하지 않았습니다.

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

### 단위 4~10: 저장 계층 교체와 Electron 연결

**core (`src/core/`)**

- `opf-edit.ts`: OPF를 다시 만들지 않고 스캐너가 준 위치에 맞춰 잘라 붙입니다. 책 정보 바꾸기(없으면 요소 추가), manifest 항목·spine 항목 더하기와 빼기, 겹치지 않는 id 만들기. 쓰기 전에 `verifyOpf`로 결과를 다시 읽어 확인합니다. 고친 곳 밖의 글자는 바이트 단위로 그대로입니다.
- `session.ts`: 열린 책 하나의 세션. 저장은 사전 검사(경로·충돌·OPF 확인)를 모두 통과해야 시작하고, 새 파일 → 바뀐 파일 → OPF → `project.json` 순서로 쓰며 처음 실패한 곳에서 멈춰 쓴 파일만 알려 줍니다. 고치지 않은 파일은 쓰지 않습니다. 이미지는 고르면 세션에 대기시키고 저장 때 `images/`에 씁니다. 휴지통 이동·복원·영구 삭제는 저장과 상관없이 바로 디스크에 반영하고, 도중에 실패하면 되돌립니다.
- `recovery.ts`: 복구본을 사용자 데이터 폴더의 `recovery/<경로의 SHA-256>/`에 둡니다(프로젝트 폴더 안에는 만들지 않음). 쓰기는 한 번에 하나씩 차례로 합니다. 저장에 모두 성공하면 지우고, "저장 안 함"으로 다른 책을 열면 새 책을 여는 데 성공한 **뒤**에 지웁니다.
- `backend.ts`: `createBackend(platform)`이 24개 요청을 모두 처리합니다. Electron과 브라우저 개발 모드는 `Platform`(사용자 데이터 폴더, 폴더 고르기, 이미지 고르기 등)만 다릅니다. EPUB 관련 요청은 TASK-14 전까지 "지원하지 않음"으로 답합니다.

**Electron (`src/main/`, `src/preload/`)**

- main은 `node-fs` 위에 backend를 만들고, 모든 IPC 입력을 `shared/ipc`의 Zod 스키마로 검사한 뒤 넘깁니다. 네이티브 폴더·이미지 선택 대화상자를 씁니다.
- 메뉴: 프로젝트 열기(Ctrl+O), EPUB 열기(Ctrl+Shift+O. 지금은 안내만), 최근 프로젝트, 저장(Ctrl+S).
- 창 닫기: 미저장 변경이 있으면 화면에 물어보고 답을 받은 뒤에만 닫습니다. 화면이 응답하지 않으면 네이티브 대화상자로 묻습니다.
- preload는 `shared/store-api`의 채널 목록에서 만들어 `window.desktop`(= `ProjectStore`)로 내놓습니다. 임의 경로를 받는 함수는 없습니다.

**화면 (`src/renderer/src/`)**

- `store/`: `ProjectStore` 하나를 두 가지로 구현합니다. Electron에서는 `window.desktop`, 브라우저 개발 모드(`pnpm run dev:web`)에서는 같은 core backend를 IndexedDB 위의 가상 폴더(`epub-studio-web` DB)로 돌리는 `BrowserStore`. 브라우저에서는 폴더 선택 대신 가상 폴더 목록 대화상자가 뜹니다. IndexedDB 쓰기가 실패하면 메모리도 되돌립니다.
- `state/`(Zustand): `project-state`(열린 책, 문서, 책 정보, 휴지통, 최근 목록, 진행 중 표시), `prompt-state`(질문 대화상자. `ask()`가 답을 Promise로 돌려줌), `browser-picker-state`. 화면 배치 상태(`workbench-state`)는 계층 분리 때 만든 것을 그대로 씁니다.
- `commands/`: 열기·만들기·최근 목록·시작(`open-book`), 저장(`save`), 추가·삭제·복원·영구 삭제(`items`), 복구본 동기화(`recovery-sync`. 입력이 1초 멈추거나 5초가 지나면 보냄), 메뉴 명령 분배(`dispatch`).
- 시작 화면: 열린 책이 없으면 "새 책 만들기", "프로젝트 열기", 최근 프로젝트 목록만 보입니다. 샘플 책은 없앴습니다. 책이 없을 때 저장·내보내기 등은 아무것도 하지 않습니다.
- 미저장 변경 질문(저장 / 저장 안 함 / 취소), 복구 질문(복구 / 버리기. 버리기는 한 번 더 확인), 저장 실패 안내, 복구본 보관 실패 표시(상태바).
- 일반 편집은 `<body>` 안쪽만 고칩니다(`lib/xhtml-body.ts`). 코드 편집은 파일을 그대로 보여 주고, 열 때 정렬하지 않습니다.
- 휴지통은 책마다 따로이고 다른 책 복원이 없습니다. 추가 메뉴에서 텍스트 파일 종류를 뺐습니다. 새 페이지 이름은 `N장`(`chapter-NNN.xhtml`), 새 CSS는 `스타일 N`.
- "(데모)", "UI PROTOTYPE" 문구를 없애고, 브라우저 개발 모드에서는 제목 표시줄에 "브라우저 개발 모드"를 표시합니다.
- 색: 상태 색 토큰(success·warning·info와 옅은 배경), destructive 버튼은 어두운 글자로 바꿔 대비 4.5:1 이상(AC-01-50), 파일 탭은 키보드 포커스 때 다른 버튼과 같은 2px 외곽선(AC-01-51).
- 지운 파일: `main/workspace-store.ts`, `lib/useWorkspace.ts`, `lib/workspace-storage.ts`, `lib/sample-book.ts`와 그 테스트. 프로토타입 보관 데이터는 읽지도 지우지도 않습니다(AC-01-42, 45).

## 계획과 달라진 점

| 대상 | 계획 | 실제 | 이유 |
| --- | --- | --- | --- |
| OPF 읽기 | xmlbuilder2(3.1, ADR-05) | `shared/xml-scan`의 요소 트리(`parseXml`) | xmlbuilder2 4.0.3은 `<a><b></a>`처럼 태그 짝이 틀린 XML을 오류 없이 받아들여 "OPF를 읽을 수 없음"(AC-01-11)을 판단할 수 없었습니다. 쓰기(단위 6)에 필요한 위치 정보도 주지 않습니다. 하나의 파서로 읽고 쓰면 브라우저 번들 문제(R-07)도 없어집니다. design.md의 3.1과 ADR-05를 고쳤습니다 |
| 예약 이름의 폴더 이름 | "끝에 `_` 추가"(2.5) | 첫 마침표 앞에 `_`(`nul.txt` → `nul_.txt`, `CON` → `CON_`) | Windows는 첫 마침표 앞까지를 예약 이름과 비교하므로 `nul.txt_`도 예약 이름입니다. 테스트가 찾았습니다. design.md 2.5를 고쳤습니다 |
| 새 책의 저자 | (정하지 않음) | `dc:creator`를 넣지 않음. 책 정보의 저자는 빈 값 | `project:create`는 제목만 받습니다. 저자는 책 설정에서 넣고 저장 때(단위 6) 요소를 더합니다(3.1의 "없으면 요소 추가") |
| 새 책 본문의 처음 내용 | (정하지 않음) | `<h1>제목</h1>`과 빈 문단 | 프로토타입의 새 책과 비슷하게 두었습니다 |
| `OBFUSCATED_FONTS` 경고 | 열기 결과의 경고 | 아직 만들지 않음 | `META-INF/encryption.xml`을 읽는 일은 EPUB 열기(단위 11)와 함께 합니다 |
| 단위 순서 | 4 → 5 → 6 → … | core의 6·9·10 → 화면과 Electron(4·5·7·8과 6·9·10의 화면) | 화면을 바꾼 뒤 저장·휴지통이 비는 기간을 없애려고. 기존 화면 테스트를 빼지 않고 새 동작에 맞춰 다시 썼습니다 |
| `trash:move` 입력 | 경로와 내용 | 표시 이름(`displayName`, 선택)을 더함 | 저장하지 않은 새 파일은 `project.json`에 이름이 없어, 휴지통에서 "2장" 대신 파일 이름이 보였습니다. `shared/ipc`의 스키마를 고쳤습니다 |
| 복원 위치 | 원래 자리 | 지울 때 바로 앞에 있던 항목(`afterIdref`) 뒤 | 앞 항목도 지워졌다면 맨 뒤로 갑니다. 여러 개를 지우고 거꾸로 복원하면 순서가 원래와 다를 수 있습니다. 테스트는 이 동작에 맞췄습니다 |
| EPUB 요청 | (TASK-14) | 채널과 메뉴는 있고 "지원하지 않음"으로 답함 | 단위 11에서 채웁니다 |
| 편집기 연결(4단계의 4) | 판별에 걸리면 코드 편집 | 일반 편집은 `<body>` 안쪽만 고치고 열 때 정렬하지 않음. 판별은 아직 없음 | 판별과 보존은 단위 13·14(TASK-04)입니다. 그때까지 일반 편집에서 class 등이 사라질 수 있습니다 |
| 같은 경로의 다른 책 | (정하지 않음) | `revision` 값으로 편집기를 다시 그림 | 두 책에 같은 `chapter-001.xhtml`이 있으면 편집기가 이전 책의 내용을 들고 있었습니다 |

## 테스트 결과와 환경

- 단위 4~10 뒤(2b1672a): `pnpm run typecheck`, `pnpm run build` 통과. 전체 79개 가운데 78개 통과. 실패 1개는 아래의 재실행 테스트입니다(이 환경에서 HEAD 이전부터 실패).
- 다시 쓴 화면 테스트: editor, ui(미저장 질문, 설정, AC-01-50·51), formatting, pages, trash, resources, persistence. `tests/helpers.ts`에 `createBook`, `addPage`, `save`, `deleteItem`을 모았습니다.
- 단위 1~3 때: 단위마다 `pnpm run typecheck` 통과. 단위 1~3의 Node 테스트 29개 통과. 화면 테스트를 포함한 전체 63개 가운데 61개 통과.
- 실패 2개는 이번 변경과 무관합니다(단위 1~3은 화면 코드를 바꾸지 않음).
  - `persistence.spec.ts`의 "브라우저 프로세스를 종료하고 같은 프로필로 재실행해도 휴지통을 복원한다": 계층 분리 전부터 이 클라우드 환경에서 실패합니다([계층 분리 진행 기록](layer-split-log.md#테스트-결과와-환경)).
  - `persistence.spec.ts`의 "손상된 브라우저 보관 데이터도 자동 초기화하지 않는다": 전체 실행에서 한 번 실패했고 단독으로는 세 번 모두 통과했습니다. 타이밍에 따라 흔들리는 테스트로 보입니다.
- 실행 방법은 계층 분리 진행 기록과 같습니다(`CHROMIUM_PATH`를 지정해 `pnpm run test:e2e`).
- Windows에서만 확인할 수 있는 것(실제 NTFS의 예약 이름·대소문자·긴 경로·정션, 백신이 잠근 파일)은 아직 확인하지 않았습니다(C-06).

## PR 뒤에 더한 테스트 (2026-12-10)

테스트가 없던 수용 기준 넷에 브라우저 화면 테스트를 더했습니다. 전체 83개 가운데 82개 통과(실패 1개는 위의 재실행 테스트).

| 수용 기준 | 테스트 | 결과 |
| --- | --- | --- |
| AC-01-22 | `pages.spec.ts`: 본문을 모두 지우고 저장·새로고침 | **고친 곳 있음.** 본문 묶음에 목차 문서(`nav.xhtml`)가 늘 있어 "페이지가 없습니다" 안내가 나오지 않았습니다. 읽기 순서의 페이지가 없으면 안내하도록 `ResourceExplorer`를 고쳤습니다 |
| AC-01-29 | `persistence.spec.ts`: 가상 폴더를 지운 뒤 최근 항목 고르기 | 통과. "목록에 두기"와 "목록에서 지우기" 모두 열린 책과 미저장 편집을 건드리지 않음 |
| AC-01-37 | `persistence.spec.ts`: `recovery/` 쓰기만 실패시킴 | 통과. 상태바에 "복구본 보관 실패", 편집과 저장은 계속됨 |
| AC-01-43 | `ui.spec.ts`: 시작 화면, 새 책·프로젝트 열기·최근 프로젝트 대화상자, 저장 뒤 상태바·제목 표시줄 | 통과. 내보내기의 "(데모)"는 남음 |

## 단위 4 전에 정한 것

계획 순서대로 하면 단위 4 뒤 단위 6·9·10이 끝날 때까지 브라우저 화면에서 저장·자동 보관·휴지통이 동작하지 않는 기간이 생깁니다. 사용자가 진행을 맡겨, core의 저장·휴지통·복구본을 먼저 만들고 화면을 한 번에 바꾸는 순서를 골랐습니다. 기존 화면 테스트는 빼지 않았습니다.

## 남은 일

- 테스트로 확인하지 못한 수용 기준: AC-01-01·05·08(네이티브 대화상자와 한글·공백 경로), 09·40(탐색기에서 폴더 옮기기). Electron은 이 클라우드 환경에서 실행할 수 없어 Windows에서 확인해야 합니다(C-06).
- 단위 0(XHTML 표본 검증)과 단위 11~15(TASK-14, TASK-04).
