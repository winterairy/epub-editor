# renderer 계층 분리 진행 기록

[design.md 구조 설계 13절](design.md#구조-설계)(D-17)의 renderer 계층 분리를 어떻게 진행했는지 적은 기록입니다. 계획과 규칙은 design.md에 있고, 이 문서는 실제로 한 일과 결과, 계획과 달라진 점만 적습니다.

## 요약

| 날짜 | 커밋 | 한 일 | `App.tsx` |
| --- | --- | --- | --- |
| 2026-12-08 | 24681c0 | 옮기기 전에 빠져 있던 테스트 둘(끌어서 크기 조절, Ctrl+S·Ctrl+J) 추가 | 1,045줄 |
| 2026-12-08 | c9eb1de | 조각 1: 순수 함수(`lib/plain-text`, `lib/diff-docs`) | |
| 2026-12-08 | 62c754c | 조각 3: 가장자리 화면(`TitleBar`, `ActivityBar`, `StatusBar`, `WelcomeScreen`) | 983줄 |
| 2026-12-09 | 6175832 | 상태 관리 방식 결정(D-18, Zustand)과 `zustand` 5.1.0 설치·보안 확인 | |
| 2026-12-09 | 4ae3fdf | 조각 2: 레이아웃 상태와 크기 조절 | 866줄 |
| 2026-12-09 | 이 기록과 같은 커밋 | 조각 4~7: 하단 패널, 사이드바, 편집 영역, 남은 화면 상태 | 318줄 |

남은 것: 조각 8(명령 계층, 단위 4 끝). 그 전에 TASK-01의 개발 단위 0~4를 진행합니다.

## 진행 방식

- 조각 하나(또는 묶음)를 옮길 때마다 `pnpm run typecheck`와 `pnpm run test:e2e` 전체를 돌렸습니다. 테스트 파일은 고치지 않았습니다.
- 클래스 이름, `aria-*`, `role`, DOM의 부모·자식 순서, 화면 문구를 그대로 두었습니다. 화면을 고치는 작업이 아니라 옮기는 작업이므로 `style.css`도 건드리지 않았습니다(13.8).
- 상태 관리는 D-18에 따라 Zustand로 했고 13.3.2의 범위를 따랐습니다: 상태는 `state/`의 `…-state.ts`, 상태를 구독하는 일은 `connect/`의 연결 컴포넌트, `components/`는 props만 받습니다.

## 결과

### 상태 (`state/`)

| 파일 | 담는 것 |
| --- | --- |
| `workbench-state.ts` | 활동, 사이드바·미리보기·하단 패널의 표시와 크기(localStorage의 기존 키 `sidebar-width`, `panel-height`로 기억), 검색어, 탭과 활성 파일, 편집 모드, 열린 대화상자와 입력값, 상태바 안내 문구. 대화상자의 포커스 복귀 대상은 상태 값이 아닌 이 파일의 변수 `dialogReturnFocus` |
| `review-demo-state.ts` | 내보내기 형식, 기준본, 내보내기 기록, 검증 데모 결과. TASK-09·11에서 실제 구현으로 바뀜 |

두 상태는 서로를 import하지 않습니다. 둘 다 만드는 함수(`createWorkbenchState`, `createReviewDemoState`)와 앱이 쓰는 하나(`workbenchState`, `reviewDemoState`)를 함께 내보냅니다.

### 연결 컴포넌트 (`connect/`)

`ConnectedActivityBar`, `ConnectedSidebar`, `ConnectedEditor`(파일 탭·편집 영역·하단 패널을 감싸는 가운데 열), `ConnectedBottomPanel`, `ConnectedStatusBar`, `ConnectedDialogs`. 계획의 8개 중 제목 줄은 상태를 보지 않아 `App`이 `TitleBar`를 직접 그리고, 편집 영역과 파일 탭은 `Tabs` 하나로 묶여 있어 `ConnectedEditor` 하나로 했습니다.

### 화면 컴포넌트 (`components/`)

- `workbench/Resizer` (조각 2. 사이드바와 하단 패널에 두 번 적혀 있던 끌기·방향키 처리를 하나로)
- `sidebar/`: `Sidebar`(틀), `ExplorerPanel`, `SearchPanel`, `MediaPanel`, `TemplatesPanel`
- `panel/`: `BottomPanel`, `ChangesPanel`, `ValidationPanel`, `HistoryPanel`
- `editor/`: `FileTabs`, `EditorToolbar`, `EditorArea`, `RichEditor`, `FormatToolbar`, `CodeEditor`, `ImageViewer`, `PreviewPane`

### `App.tsx`에 남은 것 (318줄)

- 책의 내용(`useWorkspace`)과 그것을 바꾸는 항목 동작(추가·복제·이미지 가져오기·삭제·복원·영구 삭제, 새 책, 내보내기 데모): 단위 4의 2단계에서 `state/project-state`와 `state/item-actions`로 옮깁니다.
- 명령 분배(`command`)와 메뉴 IPC·단축키 수신(`commandRef`): 조각 8에서 `commands/`로 옮깁니다. 150줄 목표(AC-01-53)는 그때 확인합니다.
- 연결 컴포넌트 배치. 책의 내용(`docs`, `trash`, 책 정보)과 위 동작은 아직 props로 연결 컴포넌트에 넘깁니다.

## 계획과 달라진 점

| 대상 | 계획 | 실제 | 이유 |
| --- | --- | --- | --- |
| 검색어 | `SearchPanel`의 지역 상태(13.3.2) | `workbench-state`의 `searchQuery` | 지금은 활동을 바꾸거나 사이드바를 접어도 검색어가 남습니다. 지역 상태로 두면 사이드바가 내려갈 때 지워져 동작이 바뀝니다 |
| Tiptap 인스턴스 | 항상 떠 있는 `EditorArea`에 둠(13.7) | 항상 떠 있는 `ConnectedEditor`에 둠 | `EditorArea`는 열린 파일이 없으면 시작 화면으로 바뀌어 내려갑니다. 편집기 수명(앱이 켜져 있는 동안 하나)을 바꾸지 않으려고 한 단계 위에 두었습니다 |
| `newBook`의 `editor.commands.setContent` | 빼고 테스트로 확인(13.7) | 뺐습니다 | 새 책은 항상 새 활성 파일 id를 만들어 "활성 파일이 바뀔 때 내용 넣기" 효과가 같은 일을 합니다. editor·ui 테스트의 새 책 흐름이 통과했습니다 |
| `CodeEditor`의 다시 만들기 | 파일 식별자를 `key`로 | `파일 id:모드`를 `key`로 | 지금의 효과가 `activeId`와 `mode`에 걸려 있어 CSS 파일에서 모드를 바꿔도 다시 만들어집니다. 같게 했습니다 |
| 탭의 처음 값 | (계획에 없음) | `lib/sample-book.ts`의 `initialTabs`를 `main.tsx`가 렌더 전에 상태에 넣음 | 복구한 작업이면 첫 문서 하나, 샘플이면 1장과 스타일을 여는 지금 동작을 지키려면 상태를 만들기 전이 아니라 불러온 뒤에 정해야 합니다. 샘플 책 데이터도 이 파일로 옮겼습니다 |
| 잠금 파일 | (계획에 없음) | zustand 항목 27줄만 직접 더함 | 잠금 파일이 Windows에서 만들어져 Linux의 pnpm이 무관한 줄(`libc`, `supports-color`)을 다시 씁니다. `pnpm install --frozen-lockfile`이 받아들이는 것을 확인했습니다 |

## 테스트 결과와 환경

- 조각마다 타입 검사 통과, 화면 테스트 34개 중 33개 통과. 테스트 파일은 고치지 않았습니다.
- 실패한 1개(`persistence.spec.ts`의 "브라우저 프로세스를 종료하고 같은 프로필로 재실행해도 휴지통을 복원한다")는 계층 분리 전 코드(1497843)에서도 같은 클라우드 환경에서 실패했습니다. 재실행한 브라우저가 보관 데이터를 읽지 못하는 증상입니다. 이 환경의 Chromium(빌드 1243)이 Playwright 1.64가 기대하는 빌드(1248)와 달라 생기는 것으로 보이지만 원인은 확인하지 않았습니다. **Windows나 로컬 환경에서 한 번 확인이 필요합니다.**
- 클라우드 환경에서의 실행: Node 22(프로젝트 요구는 24라 경고가 나옴), `ELECTRON_SKIP_BINARY_DOWNLOAD=1 pnpm install --frozen-lockfile`, `CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome pnpm run test:e2e`.
- 브라우저 화면을 눈으로 확인하지는 않았습니다. 13.7에서 테스트가 부족하다고 적은 곳(미디어·템플릿 사이드바, 상태바의 글자 수, 보관 중 화면 잠금, 복원 뒤 포커스, 실행 취소 기록, Electron 네이티브 메뉴)은 사람이 한 번 눌러 보는 확인이 남아 있습니다.

## 다음

1. 위 실패 테스트를 Windows·로컬에서 확인합니다.
2. TASK-01 개발 단위 0~3(`src/shared`, `src/core`, `src/main`, 테스트 페이지). `App.tsx`를 건드리지 않습니다.
3. 단위 4(저장 계층 교체): 2단계에서 `App`의 책 내용과 항목 동작을 `state/project-state.ts`와 `state/item-actions.ts`로 옮깁니다. 연결 컴포넌트가 props로 받던 `docs` 등을 상태에서 직접 고르게 바뀝니다.
4. 단위 4 끝에 조각 8: `commands/run.ts`(보통 함수, `getState()`로 읽음), `commands/shortcuts.ts`, `commands/useCommandListeners.ts`. `commandRef`를 없애고 `App.tsx` 150줄 이하를 확인합니다.
