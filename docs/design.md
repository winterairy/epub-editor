# 화면 구조와 설계

상태: 화면 구조는 0단계에서 확정했습니다. 이 문서는 "화면이 어떻게 생겼고 어떻게 움직여야 하는가"를 적습니다. 1단계(TASK-01, 14, 04)에서 바뀌는 화면은 "(1단계)"로 표시했고 [1단계에서 바뀌는 화면](#1단계에서-바뀌는-화면)에 모았습니다. 표시가 없는 것은 0단계에서 확정한 지금의 화면입니다. 어떤 동작이 지금 실제로 되고 어떤 것이 데모인지는 [README의 현재 구현 범위](../README.md#현재-구현-범위)에, Task와 수용 기준·용어 정의는 [개발 계획](development-tasks.md)에 있습니다.

## 방향

VS Code 같은 코드 에디터와 비슷한 어두운 작업실 구조입니다. 메뉴바, 활동 바, 사이드바, 파일 탭, 편집 영역, 접을 수 있는 하단 패널, 상태바로 이루어집니다. VS Code 확장 호환성은 제공하지 않습니다.

```text
┌──────────────────────────────────────────────────────────────┐
│ 파일  편집  보기  책  도구  도움말                    메뉴바 │
├────┬─────────────┬───────────────────────────────────────────┤
│    │ 책 탐색기   │ 1장.xhtml ×  스타일.css ×                 │
│활동│ 책 제목   + ├───────────────────────────────────────────┤
│바  │ ▾ 본문      │ 본문 / 1장.xhtml [일반|코드] [미리보기] [내보내기] │
│    │ ▾ 스타일    │                                           │
│    │ ▾ 이미지    │        편집 영역         │ 선택적 미리보기 │
│    │ ▾ 그 밖의 파일 │                       │                │
│    │ ▾ 휴지통    ├───────────────────────────────────────────┤
│    │             │ 변경 내용  검증 결과  내보내기 기록     ▾ │
│    │             │           선택한 하단 패널                │
├────┴─────────────┴───────────────────────────────────────────┤
│ 저장 상태 · 안내                보관 상태 · 글자 수 · 편집 모드 │
└──────────────────────────────────────────────────────────────┘
```

그림의 책 탐색기는 1단계가 끝난 뒤의 모습입니다. "그 밖의 파일" 묶음은 1단계에서 생깁니다. 지금 화면에는 그 자리(스타일과 이미지 사이)에 텍스트 파일용 "파일" 묶음이 있고 1단계에서 없앱니다(확정된 결정 D-11).

## 영역별 역할

| 영역 | 구성과 동작 |
| --- | --- |
| 메뉴바 | 앱 제목 줄 안의 앱 메뉴. Electron과 브라우저 UI 개발 모두 같은 메뉴(D-20). Electron에서는 Windows 제목 표시줄을 숨기고 창 버튼만 Windows가 겹쳐 그림 |
| 활동 바 | 책 탐색기, 전체 검색, 미디어, 템플릿 전환과 책 설정 버튼. 선택된 항목을 다시 누르면 사이드바를 접음 |
| 사이드바 | 선택한 기능의 목록. 접기와 너비 조절 |
| 파일 탭 | 열어 둔 본문·스타일·이미지 파일의 선택과 닫기. 미저장 변경이 있는 파일에 ● 표시 |
| 편집 영역 | 위쪽 줄에 파일 종류와 이름, 일반 편집/코드 편집 전환(본문 파일에서만), 미리보기 버튼, 내보내기 버튼. 그 아래에 편집기 |
| 오른쪽 영역 | 미리보기. 필요할 때만 여는 분할 화면이며 본문 파일에서만 내용을 보여 줌 |
| 하단 패널 | 변경 내용, 검증 결과, 내보내기 기록 |
| 상태바 | 왼쪽에 저장 상태와 안내 문구. 오른쪽에 복구본 보관 상태, 글자 수(공백 포함), 편집 모드 |
| 시작 화면 | 열린 파일이 없을 때 편집 영역 자리에 새 책 만들기, 최근 프로젝트, DOCX 가져오기 버튼. (1단계) 열린 책이 없을 때의 화면으로 바뀌며 새 책 만들기, 프로젝트 열기, EPUB 열기, 최근 프로젝트 목록을 보여 줌 |

CSS 파일은 코드 편집으로만 엽니다. 이미지 파일은 보기만 합니다. 일반/코드 전환은 본문 파일에만 적용합니다.

크기: 창의 최소 크기는 800×600입니다. 사이드바 너비는 기본 240, 범위 180~360입니다. 하단 패널 높이는 기본 220, 범위 120~420이며 창이 낮으면 편집 영역과 상태바를 가리지 않도록 최댓값이 줄어듭니다. 두 크기는 끌거나 방향키(20씩)로 바꾸고 마지막 값을 기억합니다.

## 책 탐색기와 항목 관리

- 책 제목 아래에 본문, 스타일, 이미지 폴더와 휴지통이 있습니다. 폴더는 접고 펼 수 있고, 항목이 없으면 빈 상태 안내를 보여 줍니다.
- 책 제목 옆 `+` 메뉴에서 책 페이지, CSS, 이미지를 골라 추가합니다. 이미지는 파일 선택 뒤에 추가됩니다.
- 지금 화면에 있는 텍스트 파일 종류("파일" 폴더, `+` 메뉴와 우클릭 메뉴의 텍스트 파일 추가)는 1단계에서 없앱니다(확정된 결정 D-11).
- (1단계) "그 밖의 파일" 묶음이 생깁니다. 앱이 편집하지 않는 파일(글꼴, 오디오·영상, `toc.ncx`, `.txt` 등)은 이름만 보이고, 읽기 순서 밖의 XHTML(목차 문서 등)은 코드 편집으로만 열립니다. 이 묶음의 항목은 1단계에서 지울 수 없습니다(구조 설계 5.5).
- 항목을 우클릭하거나 `Shift+F10`을 누르면 종류별 메뉴(열기, 추가, 복제, 삭제)가 나옵니다. 본문 파일은 "다음에 페이지 추가"로 바로 다음 자리에 추가합니다. 폴더 제목을 우클릭해도 그 종류를 추가할 수 있습니다.
- 복제본은 원본과 따로 편집됩니다. 삭제는 확인을 거쳐 휴지통으로 옮깁니다.
- 순서 변경과 이름 변경 화면은 아직 없습니다(TASK-02).

### 휴지통

- 삭제한 항목은 사이드바 휴지통에 남습니다. 복원하면 편집 내용과 원래 위치가 돌아오고, 이름이 겹치면 덮어쓰지 않고 다른 이름으로 복원합니다.
- 자동으로 비우지 않습니다. 사용자가 확인한 개별 영구 삭제와 비우기로만 없어집니다.
- 이동·복원·영구 삭제는 디스크에 반영되는 데 성공해야 화면에 반영합니다. 실패하면 알리고 항목을 그대로 둡니다. (1단계) 이 조작은 저장(Ctrl+S)을 기다리지 않고 바로 프로젝트 폴더에 반영하며 "저장 안 함"으로 되돌려지지 않습니다(확정된 결정 D-01).
- 휴지통은 프로젝트 폴더마다 따로 둡니다. 다른 책의 항목을 현재 책으로 복원하는 기능은 두지 않습니다(확정된 결정 D-05. TASK-01에서 적용).

## 편집

- 일반 편집의 서식 도구: 굵게, 기울임, 밑줄, 취소선, 인라인 코드 / 소제목(H2), 작은 소제목(H3), 목록, 번호 목록, 인용, 구분선.
- 서식 버튼은 한 번 누르면 적용하고 다시 누르면 그 서식만 풉니다. 선택 영역이나 커서 위치의 서식 상태를 `aria-pressed`와 녹색 배경·테두리로 보여 줍니다. 구분선은 본문에 선을 넣는 동작이라 눌림 상태가 없습니다.
- 코드 편집은 XHTML과 CSS를 다루며 글꼴은 D2Coding입니다.
- 줄 정렬(블록 태그마다 줄 나눔): 지금 화면은 본문 파일을 열 때부터 정렬해 코드 편집과 변경 내용에 정렬된 상태로 보여 줍니다. (1단계) 연 파일은 원문 그대로 보여 주고 열기만으로는 바꾸지 않습니다. 정렬은 일반 편집을 거쳐 다시 쓰는 본문과 코드 편집의 "문서 정렬" 명령에만 적용합니다. 일반 편집을 거치며 생긴 줄 나눔 차이는 변경으로 보지 않고, 코드 편집에서 사용자가 직접 바꾼 줄 나눔은 변경입니다. 변경 내용의 비교는 줄 나눔 차이를 무시합니다. 조건은 [TASK-04](development-tasks.md#53-task-04-xhtml-보존과-코드-편집)의 AC-04-07, 23, 27, 28에 있습니다.
- (1단계) 일반 편집이 지원하지 않는 구조가 있는 본문 파일은 코드 편집 전용입니다(확정된 결정 D-04, D-13). 안내 화면은 TASK-04의 디자인 명세에서 정합니다.
- 미리보기는 정리한 HTML을 편집 영역 오른쪽에 보여 줍니다. 책의 실제 쪽 배치와 사용자 CSS 적용은 아직 계획에 배정되지 않았습니다([개발 계획 U-13](development-tasks.md#6-미정-사항)).

## 하단 패널 동작

- 하나의 패널에서 선택한 탭의 내용만 보여 줍니다. 여러 탭을 동시에 펼치지 않습니다.
- 닫힌 상태에서 탭을 누르면 그 내용을 펼칩니다.
- 펼친 상태에서 선택된 탭을 다시 누르거나 접기 버튼을 누르면 접습니다.
- 다른 탭을 누르면 열린 채로 내용만 바꿉니다.
- 패널 경계를 끌어 높이를 바꾸고 마지막 높이를 기억합니다.
- 패널을 접어도 편집 내용과 작업 결과는 유지합니다.
- 키보드로 탭 선택, 패널 열기·접기를 할 수 있습니다.

탭의 내용:

| 탭 | 내용 |
| --- | --- |
| 변경 내용 | 마지막 내보내기(EPUB·PDF 공통의 기준본 하나)와 현재 내용의 차이. 파일별로 추가·수정·삭제를 보여 주고 텍스트는 줄 단위로 비교합니다. 내보낸 적이 없으면 "첫 내보내기 · 전체 내용 확인". 탭에 변경된 항목 수를 표시합니다. 이 탭에는 내보내기 버튼이 없습니다 |
| 검증 결과 | 책 검증의 결과와 파일 위치. 항목을 누르면 해당 파일을 엽니다 |
| 내보내기 기록 | 내보낸 형식과 시각 |

## 메뉴와 단축키

확정한 메뉴(앱 메뉴. 정의는 `src/shared/menu.ts` 한 곳, D-20):

| 메뉴 | 항목 |
| --- | --- |
| 파일 | 새 책… (Ctrl+N), 열기… (Ctrl+O. 최근 프로젝트 대화상자를 엶), DOCX 가져오기…, 저장 (Ctrl+S), EPUB/PDF 내보내기…, 종료. (1단계) 새 책… (Ctrl+N), 프로젝트 열기… (Ctrl+O), EPUB 열기… (Ctrl+Shift+O), 최근 프로젝트…, DOCX 가져오기…, 저장 (Ctrl+S), EPUB/PDF 내보내기…, 이 프로젝트 삭제…, 종료 |
| 편집 | 책 전체 검색 (Ctrl+Shift+F). 실행 취소·복사 등은 메뉴에 두지 않고 편집기의 키로 처리(D-20) |
| 보기 | 일반 편집, 코드 편집, 사이드바 표시/숨기기 (Ctrl+B), 하단 패널 표시/숨기기 (Ctrl+J), 미리보기 표시/숨기기 |
| 책 | 메타데이터·표지·목차(책 설정), 템플릿·스타일 |
| 도구 | 책 검증, 변경 내용 확인, 주석 정리… |
| 도움말 | 사용 안내·앱 정보 |

- 단축키는 renderer가 창 전체에서 먼저(캡처 단계) 받아 명령으로 보냅니다. 그래서 코드 편집기나 일반 편집기에 포커스가 있어도 앱 단축키가 먼저 처리됩니다.
- Alt만 눌렀다 떼거나 F10을 누르면 첫 메뉴("파일")로 포커스가 가고 방향키로 움직입니다.
- 브라우저 UI 모드에서는 브라우저가 가져가는 Ctrl+N, Ctrl+O, Ctrl+Shift+O를 처리하지도 표시하지도 않고, "종료" 항목이 없습니다.
- (1단계) Ctrl+O의 뜻이 "최근 프로젝트 대화상자 열기"에서 "프로젝트 열기"(폴더 선택)로 바뀝니다. 최근 프로젝트는 메뉴의 하위 목록으로 펼치지 않고, "최근 프로젝트…" 항목이 지금과 같은 대화상자를 엽니다(이유는 구조 설계 ADR-14). 항목의 순서와 문구는 디자인 명세가 정합니다.
- (1단계) "EPUB 열기…"의 단축키는 Ctrl+Shift+O입니다(사용자 확정 2026-12-08, AC-14-32). 코드 편집기(Monaco)가 같은 키에 건 "기호로 이동"보다 앱 단축키가 먼저 받습니다. 브라우저 UI 모드는 이 키를 처리하지도 표시하지도 않습니다(Chrome이 가져감). 자세한 것은 구조 설계 4.3.
- 대화상자는 Escape로 닫고, 닫으면 포커스가 열기 전 위치로 돌아갑니다.
- 적용할 수 없는 명령(예: CSS 파일에서 일반 편집)은 지금은 안내 문구로 알립니다. 비활성화로 바꿀지는 미정입니다([개발 계획 U-13](development-tasks.md#6-미정-사항)).

후속 Task에서 메뉴에 더할 항목:

| 항목 | 담당 |
| --- | --- |
| 프로젝트 열기…(폴더 선택. Ctrl+O를 넘겨받음), 최근 프로젝트…(지금의 "열기…"가 이 이름으로 바뀌고 단축키가 없어짐. 대화상자를 엶) | TASK-01 |
| EPUB 열기… (Ctrl+Shift+O) | TASK-14 |
| 본문 순서 변경·이름 변경 | TASK-02 |
| 이미지 넣기 | TASK-07 |
| 찾기·바꾸기 | TASK-12 |

## 대화상자

| 대화상자 | 내용 |
| --- | --- |
| 새 책 만들기 | 책 제목, 기본 템플릿(빈 책·소설·에세이). 지금 책의 편집 내용을 버리게 되면 확인을 한 번 더 받고, 취소하면 원고와 입력값을 유지. (1단계) 책 제목과 저장 위치를 받고 빈 책 하나를 만듦. 템플릿 선택은 TASK-08에서 다시 넣음. 버리기 확인은 미저장 변경 질문(저장 / 저장 안 함 / 취소)으로 바뀜 |
| 최근 프로젝트 (열기) | 최근에 연 책의 목록. (1단계) 프로젝트 폴더 열기와 EPUB 열기가 따로 생김. 이 대화상자는 파일 → 최근 프로젝트…로 열고(Ctrl+O는 프로젝트 열기가 됨), 항목을 고르면 그 책을 엶 |
| Word 원고 가져오기 | DOCX 파일 선택 |
| 책 설정 | 책 제목, 저자, 언어(한국어·영어). 표지와 목차 설정은 TASK-02 |
| EPUB/PDF 내보내기 | 출력 형식 선택, 변경 요약 한 줄("첫 내보내기입니다" / "변경된 항목 N개" / "변경된 내용이 없습니다"), «변경 내용 보기»(하단 패널을 엶), «내보내기» |
| 안내 | 사용 안내와 단축키 |

## 주요 흐름

1. 시작: 새 책 만들기, 프로젝트 열기, EPUB 열기, DOCX 가져오기. (프로젝트 열기와 EPUB 열기는 TASK-01, TASK-14에서 추가)
2. 책 만들기: 빈 책 또는 템플릿 선택, 제목 입력. (1단계) 제목과 저장 위치를 정해 빈 책을 만듦.
3. 작업실: 본문 파일 구성, 일반/코드 편집, 미디어 추가, 선택적 미리보기.
4. 책 설정: 제목·저자·언어.
5. 저장: Ctrl+S 또는 파일 메뉴.
6. 내보내기: (선택) 하단 «변경 내용»에서 마지막 내보내기 이후의 변경 확인 → 편집 영역 위 «내보내기» 또는 파일 메뉴 → 대화상자에서 형식 선택과 변경 요약 확인 → 내보내기.

보관·저장·내보내기의 뜻은 [개발 계획의 용어](development-tasks.md#3-용어)를 따릅니다. 저장할 때마다 변경 확인을 요구하지 않습니다. 내보내기에 성공했을 때만 기준본을 바꾸고 취소·실패 때는 그대로 둡니다. 내보내기 전 변경 확인을 필수로 할지는 미정입니다([개발 계획 U-10](development-tasks.md#6-미정-사항)). 화면 용어는 «변경 내용», «마지막 내보내기와 비교», «내보내기»입니다.

## 1단계에서 바뀌는 화면

TASK-01, TASK-14, TASK-04가 끝나면 지금 화면에서 다음이 바뀝니다. 근거가 되는 결정과 수용 기준은 [개발 계획](development-tasks.md)에, 화면의 문구와 배치는 디자인 명세에 있습니다.

| 바뀌는 것 | 지금 | 1단계 뒤 | 근거 |
| --- | --- | --- | --- |
| 시작 화면 | 샘플 책이 열림. 열린 파일이 없으면 새 책 만들기·최근 프로젝트·DOCX 가져오기 | 열린 책이 없으면 새 책 만들기·프로젝트 열기·EPUB 열기·최근 프로젝트 | AC-01-31 |
| 새 책 만들기 | 제목과 템플릿. 현재 책을 교체 | 제목과 저장 위치. 빈 책 하나를 새 폴더에 만듦 | AC-01-01 |
| 책을 바꾸거나 닫을 때 | 편집 내용을 버릴지 확인 | 저장 / 저장 안 함 / 취소. "저장 안 함"을 골라도 다음 책이 열리기 전에는 편집 내용을 버리지 않음 | AC-01-24, 25, AC-01-05, AC-14-25 |
| 파일 메뉴의 열기 | "열기…"(Ctrl+O)가 최근 프로젝트 대화상자를 엶 | "프로젝트 열기…"(Ctrl+O, 폴더 선택), "EPUB 열기…", "최근 프로젝트…"(대화상자) | AC-01-28, 31, AC-14-01 |
| 텍스트 파일 | "파일" 묶음과 추가 메뉴 | 없음 | D-11, AC-01-44 |
| 그 밖의 파일 | 없음 | 편집하지 않는 파일과 읽기 순서 밖 XHTML의 묶음 | AC-14-11, 12, 29 |
| 휴지통 | 앱에 하나. 다른 책 항목을 복원할 수 있음 | 책마다 하나. 다른 책 항목 없음. 조작은 저장 없이 바로 반영 | D-05, AC-01-38, 39, 47 |
| 줄 정렬 | 열 때부터 정렬해 보여 줌 | 열 때는 원문 그대로. 일반 편집을 거친 본문과 "문서 정렬" 명령에만 적용 | D-08, AC-04-07 |
| 코드 편집 전용 | 없음(일반 편집에서 고치면 지원하지 않는 구조가 사라짐) | 지원 범위 밖의 본문 파일은 일반 편집을 막고 이유를 알림 | D-13, AC-04-11 |
| 상태바의 보관 상태 | 로컬 보관 상태 | 복구본 보관 상태 | AC-01-37 |
| "(데모)"·"샘플 상태"·"UI PROTOTYPE" 문구 | 있음 | 저장·새 책·열기에서 없앰 | AC-01-43 |

## 아직 화면을 정하지 않은 상태

0단계에서 확인하지 않고 넘긴 화면과 상태입니다. 담당 Task에서 구현 전에 디자인 명세로 정합니다.

| 화면·상태 | 담당 |
| --- | --- |
| 열린 책이 없는 시작 화면, 저장 위치 선택, 프로젝트 열기, 최근 프로젝트 목록과 없어진 경로 | TASK-01 |
| 미저장 변경 질문(저장 / 저장 안 함 / 취소), 저장 진행과 실패, 복구 제안 | TASK-01 |
| EPUB 열기의 진행·취소·실패 안내 | TASK-14 |
| 코드 편집 전용 안내, XHTML 문법 오류 표시 | TASK-04 |
| 본문 순서 변경·이름 변경, 표지 | TASK-02 |
| 링크·표 편집 | TASK-03 |
| 외부에서 바뀐 파일의 안내 | TASK-05 |
| DOCX 가져오기 결과(나눈 본문 확인) | TASK-06 |
| 본문에 이미지 넣기, 대체 텍스트, 이미지 교체 비교 | TASK-07, TASK-11 |
| 검증 오류에서 파일의 해당 위치로 이동, 내보내기 진행·실패·재시도 | TASK-09 |
| PDF 옵션(용지·여백) | TASK-10 |
| 내보내기 기록의 항목(형식·시각·결과·저장 위치) | TASK-11 |
| 본문 파일과 이미지가 많은 책 | 각 Task의 성능 조건 |

## 컴포넌트 규칙

작업실의 어두운 색과 편집기 배치를 유지하면서 공통 컨트롤에 shadcn/ui(Radix UI)와 Heroicons를 씁니다.

| 영역 | 구현 |
| --- | --- |
| 활동 바·파일·서식 아이콘 | `@heroicons/react` |
| 공통 액션·아이콘 설명 | `Button`, `Tooltip`, `IconButton` |
| 브라우저 대체 메뉴 | `StudioMenubar` / `Menubar` |
| 새 책·최근 프로젝트·가져오기·책 설정·내보내기·안내 | `StudioDialogs` / `Dialog`. 내보내기는 출력 형식 `ChoiceSelect`, 변경 요약, «변경 내용 보기» |
| 되돌릴 수 없는 동작의 확인(새 책으로 교체, 삭제, 영구 삭제, 비우기) | `AlertDialog`. 취소하면 원고와 입력값 유지 |
| 검색·책 정보 입력 | `Input`, `Label`, `Select`, `ChoiceSelect` |
| 일반·코드 편집 전환 | 단일 선택 `ToggleGroup` |
| 파일 탭·하단 패널 | `Tabs`. 방향키 이동과 하단 패널 접기 지원 |
| 책 항목 관리 | `ResourceExplorer`. 책 제목 옆 Radix `DropdownMenu` 추가 메뉴, 폴더·항목별 `ContextMenu`. 본문·CSS·이미지의 메뉴를 구분. (1단계) 텍스트 파일 메뉴를 없애고 "그 밖의 파일" 묶음을 더함 |
| 휴지통 | `TrashBin`. 복원, 우클릭 메뉴, 개별 영구 삭제와 비우기 확인 |
| 보관 상태 | `useWorkspace`. 프로토타입의 자동 보관을 차례대로 처리하고, 성공한 뒤에 휴지통 변경을 화면에 반영하며, 상태 표시와 실패 재시도를 제공. (1단계) 프로젝트 폴더 저장과 복구본을 다루는 `useProject`로 바뀜(구조 설계 1절, 9절) |

- `components.json`은 컴포넌트를 `src/renderer/src/components/ui`에 추가하도록 설정되어 있습니다. 생성된 컴포넌트의 기본 아이콘도 Heroicons로 바꾸고, 클래스 병합은 `lib/utils.ts`의 `cn`을 씁니다.
- Tailwind Vite 플러그인을 웹과 Electron renderer 설정 모두에 등록합니다. 테마 토큰은 `ui.css`에 둡니다. 편집 중인 본문과 코드 편집기에 전역 초기화 스타일이 영향을 주지 않도록 Tailwind Preflight를 쓰지 않고 컨트롤에 필요한 기본 스타일만 정의합니다. 기존 CSS의 강조색은 `--studio-accent`로 구분합니다.
- 새 화면은 키보드 조작, 닫은 뒤의 포커스 복귀, `aria` 상태 표시를 기존 화면과 같은 수준으로 지킵니다([개발 계획의 공통 완료 조건](development-tasks.md#모든-task에-공통인-완료-조건)).

화면 테스트(`tests/`): `editor`(편집·하단 패널·내보내기 흐름·줄 나눔), `ui`(메뉴·탭·편집 모드의 키보드 조작, 설정 폼, 툴팁, 삭제 확인), `formatting`(서식 버튼), `pages`(본문 추가·복제·삭제), `resources`(CSS·텍스트 파일·이미지), `trash`(휴지통), `persistence`(재시작 후 복구, 보관 실패), `workspace-store`(브라우저 없이 main의 파일 쓰기 모듈을 직접 검증). (1단계) `resources`의 텍스트 파일 부분은 D-11에 따라 고치고, `persistence`와 `workspace-store`는 프로토타입 보관 방식을 검증하는 테스트여서 구조 설계 8절·9절에 따라 프로젝트 폴더 저장과 복구본 검증으로 바뀝니다. 실행 명령은 [README의 개발 환경](../README.md#개발-환경)에 있습니다.

## 구조 설계

상태: 1단계(TASK-01, TASK-14, TASK-04) 설계. 승인1에서 승인되었습니다(2026-12-07). TASK-01 부분(단위 1~10)은 코드에 반영했습니다(2026-12-09. 달라진 점은 [TASK-01 개발 진행 기록](task-01-log.md#계획과-달라진-점)). TASK-14, TASK-04 부분(단위 0, 11~15)은 아직입니다. 작성: 설계 BOT, 2026-12-07.

- 무엇을 보장해야 하는지는 [개발 계획](development-tasks.md)의 수용 기준(AC)이 정하고, 이 절은 어떻게 만들지를 정합니다. 확정된 결정 D-01~D-15와 어긋나면 결정이 우선합니다.
- "가정"은 사용자나 책임자가 확정하지 않아 설계 BOT이 둔 전제입니다. "확인 필요"는 코드를 읽거나 문서로 판단했을 뿐 실행해서 확인하지 않은 것입니다.
- 텍스트 파일(.txt) 종류는 없앱니다(D-11). 앱이 만드는 항목은 본문 파일(XHTML), 스타일(CSS), 이미지 세 가지입니다.
- 패키지 관리자는 pnpm입니다(U-15 확정). 이 절의 명령은 pnpm 기준입니다.
- 13절(renderer 계층 분리)은 승인1 뒤에 더했고 사용자가 2026-12-08에 채택했습니다(D-17). 13.3(상태 관리 방식)은 사용자가 2026-12-09에 Zustand((라)안, 13.3.2의 범위)로 정했습니다(D-18).
- 보완(설계 BOT, 2026-12-08. 책임자 검토 전): 1단계 화면 명세([ui-project-storage.md](team/ui-project-storage.md) 7.1의 1~7, 10번)가 찾은 빈틈을 메웠습니다. 고친 곳은 4.1(선택 토큰의 수명), 4.2(오류의 구분 값), 4.3(열기 요청의 `discardUnsaved`, `recovery.changedOutside`, `open` 명령), 4.4와 5.4("저장 안 함"으로 버리는 때), 5.5(휴지통 대상), 6.2·6.3(EPUB 열기의 구분 값, 확정 전 읽기 확인), 7.4·7.5(`Reason`의 형태와 CSS 위치), 8(이벤트 구독 함수), 11.1(R-17~R-19), 12(ADR-11~15)입니다. 그 밖의 승인된 내용은 그대로입니다.

### 1. 전체 구조

```mermaid
flowchart LR
  subgraph R["renderer (sandbox, Node 없음)"]
    UI["App · 화면 컴포넌트"] --> UP["useProject\n작업 상태 · 미저장 판단"]
    UP --> X["lib/xhtml\n분리 · 판별 · 직렬화 · 줄 정렬"]
    UP --> PS{{"ProjectStore 인터페이스"}}
    PS --> ES["ElectronStore\nwindow.desktop 호출"]
    PS --> BS["BrowserStore\ncore + IndexedDB 가상 폴더"]
  end
  ES -- "IPC (이름이 정해진 채널만)" --> PL["preload\n채널별 함수만 노출"]
  PL --> MI["main/ipc\n발신 창 확인 · Zod 검증"]
  MI --> SE["main/session\n프로젝트 폴더 경로 · 선택 토큰"]
  MI --> CO["core\nProjectService · OPF · EPUB 열기 · 복구본"]
  BS --> CO
  CO --> FP{{"FsPort"}}
  FP --> NF["main/node-fs\n경로 검증 · 안전한 교체"]
  FP --> IF["renderer/idb-fs\n(브라우저 UI 모드 전용)"]
  NF --> D1[("프로젝트 폴더")]
  NF --> D2[("사용자 데이터 폴더\n앱 상태 · 복구본")]
```

| 위치 | 책임 | 하지 않는 것 |
| --- | --- | --- |
| `src/shared/` | IPC 채널 이름과 입출력 Zod 스키마, 오류 코드, 상대 경로 규칙, `project.json` 스키마, 일반 편집 지원 표(F-23), XML 토큰 스캐너 | Node·Electron·DOM API 사용 |
| `src/core/` (신설) | 프로젝트 열기·만들기·저장, OPF 읽기와 부분 수정, EPUB 검사와 풀기, 휴지통, 복구본. 모두 `FsPort`를 통해서만 파일을 다룸 | `node:fs`, `electron`, DOM을 직접 import |
| `src/main/` | 창, 메뉴, 네이티브 대화상자, 세션(열린 프로젝트의 절대 경로), IPC 처리, `FsPort`의 실제 파일 구현(경로 검증·안전한 교체), 앱 상태 파일 | 편집 중 내용 보관(메모리 상태는 renderer가 가짐) |
| `src/preload/` | 채널마다 이름 붙은 함수 하나씩을 `window.desktop`에 노출. `electron`만 import | 검증 로직, 범용 `invoke(channel)` 노출, `ipcRenderer` 노출 |
| `src/renderer/` | 화면, 작업 상태(`useProject`), XHTML 분리·판별·직렬화·줄 정렬(DOM이 필요해서 여기에 둠), Tiptap·Monaco | 절대 경로를 만들거나 보내는 일, 파일 직접 접근 |

`core`를 main과 분리하는 이유는 브라우저 UI 모드(A-07)가 같은 로직을 그대로 쓰게 하기 위해서입니다(8절, ADR-07).

### 2. 프로젝트 폴더 구조와 파일 형식

#### 2.1 새 책의 표준 배치

```text
<프로젝트 폴더>/                  폴더 이름은 책 제목에서 만든 안전한 이름(2.5)
  mimetype                        "application/epub+zip" (줄바꿈 없음)
  META-INF/container.xml          OPF 위치를 가리킴
  OEBPS/
    content.opf                   책 정보와 본문 순서의 원본 (D-02)
    nav.xhtml                     EPUB 3 목차 문서. 만들 때 한 번 쓰고 1단계에서는 자동 갱신하지 않음 (D-15)
    text/chapter-001.xhtml        본문 파일. 완전한 XHTML 문서
    styles/style.css
    images/                       이미지를 처음 추가할 때 만듦
  .epub-studio/                   앱 전용 (2.3)
    project.json
```

새 책은 EPUB 3으로 만듭니다. AC-01-01의 "본문 파일 1개와 스타일 파일 1개"는 `chapter-001.xhtml`과 `style.css`입니다. `nav.xhtml`은 책 탐색기의 "그 밖의 파일" 묶음에 보입니다(3.2).

#### 2.2 연 EPUB과 직접 푼 폴더

- ZIP 안의 모든 항목을 원래 경로와 이름, 원래 바이트로 풉니다. 폴더를 옮기거나 이름을 바꾸지 않습니다(D-03, AC-14-03). 더하는 것은 `.epub-studio/`뿐입니다.
- OPF의 위치와 이름은 가정하지 않습니다. 항상 `META-INF/container.xml`의 첫 번째 `rootfile`(media-type이 `application/oebps-package+xml`)에서 읽습니다. **A-12의 처리:** `content.opf`는 새 책을 만들 때 쓰는 기본 이름일 뿐이고, 코드의 어느 곳도 이 이름을 전제로 하지 않습니다. D-02·AC-01-02·AC-01-19의 "`content.opf`"는 연 EPUB에서는 "그 책의 OPF"로 읽습니다.
- 연 EPUB에 새 항목을 추가할 때의 배치: 본문 파일은 바로 앞 본문 파일과 같은 폴더(본문이 없으면 OPF가 있는 폴더), CSS는 기존 CSS가 가장 많은 폴더(없으면 OPF 폴더), 이미지는 기존 이미지가 가장 많은 폴더(없으면 `<OPF 폴더>/images/`). 파일 이름은 `chapter-NNN.xhtml`, `style-N.css`, 이미지의 원래 이름을 안전하게 바꾼 이름이며 같은 폴더에서 대소문자를 무시하고 겹치지 않게 번호를 붙입니다.
- `.epub-studio/`가 없는 EPUB 구조 폴더(사용자가 직접 푼 것)는 그대로 엽니다. 열 때는 아무것도 만들지 않습니다(AC-01-14). `.epub-studio/`는 처음 저장하거나 휴지통을 쓸 때 만듭니다.

#### 2.3 `.epub-studio/` (프로젝트 폴더와 함께 움직이는 앱 전용 정보)

| 경로 | 내용 | 쓰는 때 | 담당 |
| --- | --- | --- | --- |
| `project.json` | 형식 버전, 출처, 표시 이름, 휴지통 목록 (3.3) | 만들 때, 표시 이름이나 휴지통이 바뀔 때. 본문만 고친 저장에서는 쓰지 않음 | 1단계 |
| `trash/<항목 ID>/<파일>` | 휴지통에 있는 파일의 내용 | 휴지통 이동·복원·영구 삭제 때 | 1단계 |
| `tmp/` | 안전한 교체에 쓰는 임시 파일. 책 구조 안에 찌꺼기를 남기지 않기 위해 여기에 둠 | 저장 중 | 1단계 |
| `baseline/` | 기준본 (D-06) | 자리만 | TASK-11 |
| `exports.json` | 내보내기 기록 | 자리만 | TASK-11 |
| `pdf.json` | PDF 설정 | 자리만 | TASK-10 |

내보내기(TASK-09)는 `.epub-studio/`를 뺀 나머지를 묶습니다. 연 EPUB의 최상위에 `.epub-studio`라는 항목이 이미 있으면 열지 않고 알립니다(이름 충돌).

#### 2.4 사용자 데이터 폴더 (프로젝트 폴더 밖, 이 PC에만 있는 정보)

```text
<userData>/
  app-state.json                  최근 프로젝트, 마지막으로 연 책, 정리할 임시 폴더 목록
  recovery/<키>/                  책별 복구본 (5.4). 키 = 프로젝트 폴더 실제 경로의 SHA-256 앞 32자
    meta.json
    files/<n>.txt                 미저장 본문·CSS의 현재 내용
    blobs/<stageId>               추가했지만 아직 저장하지 않은 이미지
  local-workspace/workspace-v1.json   프로토타입 보관 파일. 읽지도 쓰지도 지우지도 않음 (9절)
```

복구본을 프로젝트 폴더가 아니라 여기에 두는 이유는 ADR-03에 있습니다. 탭·열린 파일 같은 "최근 화면 상태"는 1단계에서 저장하지 않습니다(어느 AC도 요구하지 않고, 프로젝트 폴더에 쓰면 AC-01-17과 부딪칩니다).

#### 2.5 프로젝트 식별과 형식 버전

- **프로젝트인지 판단:** 폴더에 `META-INF/container.xml`이 있고, 그것이 가리키는 OPF를 읽을 수 있으면 프로젝트입니다. `container.xml`이 없으면 "프로젝트가 아님"(AC-01-10), OPF를 못 읽으면 "책 정보를 읽을 수 없음"(AC-01-11)입니다. 판단 과정은 읽기만 합니다.
- **형식 버전:** `project.json`의 `formatVersion`(정수, 지금은 1) 하나만 둡니다. 스키마가 조금이라도 바뀌면 올립니다.
  - 파일 없음: 그대로 엽니다. 표시 이름과 휴지통이 빈 상태로 봅니다.
  - 값이 이 앱이 아는 것보다 큼: 열지 않고 "새 버전에서 만든 책"으로 알립니다(AC-01-13). Zod 검증보다 먼저 이 값만 확인합니다.
  - 값이 작음: 메모리에서 올려 읽고, 다음에 `project.json`을 써야 할 때 새 형식으로 씁니다. 열기만으로는 쓰지 않습니다.
  - JSON이 깨졌거나 스키마에 맞지 않음: 열지 않고 어떤 파일이 문제인지 알립니다. 자동으로 초기화하지 않습니다. (가정. 이 경우 사용자가 책을 못 여는 문제는 11.1의 R-09)
- **폴더 이름(AC-01-03):** 책 제목은 OPF에 입력한 그대로 넣고, 폴더 이름만 다음 순서로 만듭니다. 금지 문자(`\ / : * ? " < > |`와 제어 문자)를 `_`로 바꿈 → 앞뒤 공백과 끝의 마침표 제거 → 비었으면 `새로운 책` → 80자로 자름 → Windows 예약 이름이면 첫 마침표 앞에 `_` 추가 → 3.5의 경로 길이 검사. (2026-12-09 구현 때 고침: Windows는 첫 마침표 앞까지를 예약 이름과 비교하므로 `nul.txt`는 끝에 `_`를 붙여도(`nul.txt_`) 여전히 예약 이름입니다. 그래서 `nul_.txt`처럼 넣습니다. 마침표가 없는 `CON`은 전과 같이 `CON_`입니다. 자르기를 예약 이름 검사 앞으로 옮긴 것은 자른 결과가 예약 이름이 되는 경우를 막기 위해서입니다.)

#### 2.6 본문 파일의 형식과 본문 조각의 경계

- 디스크의 본문 파일은 **완전한 XHTML 문서**입니다(XML 선언, DOCTYPE, `html`, `head`, `body`). 메모리에서도 파일 하나는 **문서 전체 문자열 하나**(`text`)로 다룹니다. 코드 편집은 이 문자열을 그대로 보여 주고 그대로 저장합니다(AC-04-23). 열 때 줄 정렬을 하지 않습니다(AC-04-07).
- 일반 편집은 `<body>` 안쪽만 다룹니다. 문서 문자열을 세 조각으로 **자르기만** 합니다(파싱 결과를 다시 직렬화하지 않음).

  | 조각 | 범위 | 일반 편집에서 |
  | --- | --- | --- |
  | `prefix` | 문서 처음부터 `<body …>` 여는 태그 끝까지 | 한 바이트도 바꾸지 않음 (AC-04-04) |
  | `bodyInner` | `<body>`와 `</body>` 사이 | 고쳤을 때만 새로 직렬화한 내용으로 바꿈 |
  | `suffix` | `</body>`부터 문서 끝까지 | 한 바이트도 바꾸지 않음 |

  경계는 `shared/xml-scan`(주석·CDATA·처리 지시문·따옴표를 구분하는 토큰 스캐너, 토큰마다 시작·끝 위치를 돌려줌)으로 찾습니다. 접두사가 붙은 `body`처럼 경계를 확실히 찾지 못하면 그 파일은 코드 편집 전용입니다.
- 새 본문 파일의 틀: EPUB 3 책은 `<?xml version="1.0" encoding="utf-8"?>` + `<!DOCTYPE html>` + `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang xml:lang>`, EPUB 2 책은 XHTML 1.1 DOCTYPE에 `epub` 이름공간 없이 만듭니다. `head`의 스타일 연결은 바로 앞 본문 파일의 `<link rel="stylesheet">`를 상대 경로만 맞춰 그대로 따릅니다(첫 파일이면 책의 CSS 전부). 본문 파일과 CSS의 연결 관계는 따로 모델에 두지 않고 각 파일의 `head`가 원본입니다.
- 인코딩: main이 바이트를 읽어 UTF-8(BOM 유무 기억) 또는 BOM 있는 UTF-16으로 해석해 문자열로 넘기고, 저장할 때 같은 인코딩·BOM으로 되돌립니다. 해석할 수 없거나 16 MiB를 넘는 파일은 "편집하지 않는 파일"로 다룹니다. 줄 끝(CRLF/LF)은 파일별로 많은 쪽을 기억해 앱이 새로 쓰는 본문 조각에 씁니다.

### 3. 데이터 모델

#### 3.1 OPF(원본)와 메모리의 책 모델

OPF가 원본이고 메모리 모델은 OPF에서 읽어 만든 것입니다. 앱은 아래 표의 "쓰기" 칸에 있는 것만 고치고, OPF의 나머지(모르는 `meta`, `guide`, `bindings`, 주석, 공백)는 건드리지 않습니다.

| OPF | 책 모델 | 읽기 | 쓰기 (1단계) |
| --- | --- | --- | --- |
| `package@version` | `book.epubVersion` (`"2"`/`"3"`) | 예 | 아니오 |
| 첫 `dc:title` | `book.title` | 예 | 책 설정 저장 때 그 요소의 글만 |
| 첫 `dc:creator` | `book.author` | 예 | 같음. 없으면 요소 추가 |
| 첫 `dc:language` | `book.language` | 예 | 같음 |
| `package@unique-identifier`가 가리키는 `dc:identifier` | `book.identifier` | 예 | 아니오 (난독화 글꼴의 열쇠이므로 6.4 참고) |
| `manifest/item` (`id`, `href`, `media-type`, `properties`) | `files[]`의 항목 | 예 | 항목 추가(새 파일), 삭제(휴지통 이동) |
| `spine/itemref` (`idref`, `linear`) | `spine[]` (경로의 순서), `linear` | 예 | 추가·삭제. 순서 바꾸기는 TASK-02 |
| `spine@toc`, `properties="nav"`, `properties="cover-image"`, `meta name="cover"`, `guide` | 역할 표시만(`nav`, `ncx`, `cover`) | 예 | 아니오 (TASK-02, TASK-09) |

- `href`는 OPF 폴더 기준의 URL입니다. 퍼센트 인코딩을 풀고 `#` 뒤를 떼고 `..`을 정리해 프로젝트 기준 상대 경로로 바꿉니다. 프로젝트 폴더 밖을 가리키거나 원격 주소면 파일로 다루지 않고 경고 목록에 넣습니다.
- 파일의 식별자는 **프로젝트 기준 상대 경로**(`/` 구분, 예 `OEBPS/text/chapter-001.xhtml`)입니다. manifest에 없는 파일도 식별할 수 있어야 하기 때문입니다.
- **OPF 쓰기 방식(ADR-05):** 읽기는 `xml-scan` 위의 요소 트리(`parseXml`)로 하고(2026-12-09 구현 때 바꿈. ADR-05 참고), 쓰기는 문서 전체를 다시 직렬화하지 않고 `xml-scan`으로 찾은 위치에 해당 요소만 끼워 넣거나 빼거나 글만 바꿉니다. 고친 문자열을 다시 읽어 기대한 모델과 같은지 확인한 뒤에만 디스크에 씁니다. 확인에 실패하면 OPF를 쓰지 않고 저장 실패로 알립니다.
- OPF 모델이 디스크와 같으면 OPF를 쓰지 않습니다(AC-14-06).

#### 3.2 파일 항목과 역할

```ts
type FileRole = "body" | "xhtml-other" | "style" | "image" | "unmanaged";
type FileEntry = {
  path: string;              // 프로젝트 기준 상대 경로. 식별자
  role: FileRole;
  displayName: string;       // 3.4
  manifestId: string | null; // manifest에 없으면 null
  mediaType: string | null;
  inSpine: boolean;
  linear: boolean;           // itemref linear="no"면 false
  size: number;
  missing: boolean;          // OPF에는 있는데 폴더에 없음 (AC-01-12, AC-14-22)
  editable: boolean;         // 글로 해석 가능하고 크기 한도 안
  marks: ("nav" | "ncx" | "cover" | "opf" | "obfuscated")[];
};
```

| 역할 | 기준 | 책 탐색기 | 편집 |
| --- | --- | --- | --- |
| `body` | spine에 있는 `application/xhtml+xml` | 본문 (spine 순서. `linear="no"`는 표시를 붙임) | 일반/코드 |
| `xhtml-other` | manifest에 있지만 spine에 없는 XHTML(nav 문서 등) | 그 밖의 파일 | 코드 편집만 (D-13, AC-14-29) |
| `style` | `text/css` | 스타일 | 코드 |
| `image` | `image/png`, `jpeg`, `gif`, `webp`, `svg+xml` 등 `image/*` | 이미지 | 보기만 (SVG는 이름만 표시. 6.5) |
| `unmanaged` | 그 밖의 전부: 글꼴, 오디오·영상, 스크립트, `toc.ncx`, `.txt`, OPF 자신, `mimetype`, `META-INF/*`, manifest에 없는 파일 | 그 밖의 파일 (이름만, AC-14-11) | 불가. 저장·휴지통 대상이 아니어서 바이트가 바뀌지 않음 (AC-14-10) |

앱이 새로 만들 수 있는 것은 `body`, `style`, `image`뿐입니다. 연 EPUB에 들어 있던 `.txt`는 `unmanaged`로 보존되고 내보낼 때 함께 나갑니다.

#### 3.3 앱 전용 메타데이터 (`.epub-studio/project.json`, Zod)

```ts
const relPath = z.string().min(1).max(1024);   // 내용 검사는 3.5의 규칙 함수로 한 번 더
const trashEntry = z.object({
  id: z.string().uuid(),
  originalPath: relPath,
  role: z.enum(["body", "xhtml-other", "style", "image"]),
  displayName: z.string().max(200).nullable(),
  deletedAt: z.string().datetime(),
  storedName: z.string().min(1).max(255),      // trash/<id>/ 안의 파일 이름
  size: z.number().int().nonnegative(),
  manifest: z.object({ itemXml: z.string().max(4096) }).nullable(),          // 지운 <item …/> 원문
  spine: z.object({ itemrefXml: z.string().max(4096), index: z.number().int().nonnegative(),
                    afterIdref: z.string().max(512).nullable() }).nullable(), // 원래 자리
}).strict();
export const projectFileSchema = z.object({
  formatVersion: z.literal(1),
  createdBy: z.string().max(50),               // 앱 버전
  origin: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("new") }),
    z.object({ kind: z.literal("epub"), fileName: z.string().max(255) }),    // 원본 파일 이름만. 절대 경로는 저장하지 않음
    z.object({ kind: z.literal("folder") }),
  ]),
  displayNames: z.record(relPath, z.string().min(1).max(200)),
  trash: z.array(trashEntry).max(10000),
  order: z.array(z.string().min(3).max(1100)).max(20000).optional(),         // 휴지통 자리표까지 포함한 읽기 순서(5.5)
  notesPage: relPath.optional(),                                              // 책 설정에서 고른 주석 페이지(2026-12-11 TASK-03)
}).strict();
```

저장할 때마다 바뀌는 값(수정 시각 등)은 넣지 않습니다. 본문만 고친 저장이 `project.json`을 건드리지 않게 하기 위해서입니다.

앱 상태(`<userData>/app-state.json`):

```ts
export const appStateSchema = z.object({
  formatVersion: z.literal(1),
  recent: z.array(z.object({ id: z.string().uuid(), path: z.string().max(1024),
                             title: z.string().max(500), openedAt: z.string().datetime() })).max(10),
  lastOpenId: z.string().uuid().nullable(),
  pendingTempDirs: z.array(z.string().max(1024)).max(50),  // 6.3
}).strict();
```

`recent`은 정규화한 실제 경로로 중복을 없애고 최근 순으로 10개까지 둡니다(AC-01-27). 파일이 깨졌으면 `app-state.broken-<시각>.json`으로 이름을 바꿔 남기고 빈 상태로 시작합니다.

#### 3.4 표시 이름과 파일 이름 (D-09)

- 표시 이름 = `displayNames[path]`가 있으면 그것, 없으면 파일 이름(폴더 제외).
- 새 책: 본문 `chapter-001.xhtml`의 표시 이름은 `1장`, `style.css`는 `스타일`. 앱이 추가하는 파일은 파일 이름을 영문·숫자로 만들고 표시 이름을 `displayNames`에 넣습니다.
- 연 EPUB: 원래 파일에는 표시 이름을 만들지 않습니다. 파일 이름이 그대로 보입니다(예 `chapter01.xhtml`). 목차나 `<title>`에서 이름을 추측해 넣지 않습니다. 사용자가 이름을 붙이는 화면은 TASK-02입니다. 연 EPUB에 앱으로 추가한 파일만 `displayNames`에 들어갑니다.
- 이미지는 사용자가 고른 파일의 원래 이름이 표시 이름, 안전하게 바꾼 이름이 파일 이름입니다.
- 화면 문구에서 파일을 가리킬 때는 표시 이름을 쓰고, 오류 안내처럼 실제 파일을 찾아야 할 때는 경로를 함께 보여 줍니다.

#### 3.5 경로 규칙 (`shared/paths`, 순수 함수)

renderer가 보내는 `path`, ZIP 항목 이름, OPF의 `href`, 폴더 이름에 **같은 함수**를 씁니다.

| 검사 | 거부하는 것 |
| --- | --- |
| 형태 | 빈 문자열, `/`나 `\`로 시작, `\` 포함, `:` 포함(드라이브 문자, NTFS 대체 스트림), 제어 문자(U+0000~U+001F), 빈 구성요소(`a//b`), `.` 또는 `..` 구성요소 |
| Windows 금지 문자 | `< > " \| ? *` |
| Windows 예약 이름 | 구성요소에서 확장자를 뗀 이름이 `CON`, `PRN`, `AUX`, `NUL`, `COM0`~`COM9`, `LPT0`~`LPT9`, `CONIN$`, `CONOUT$` (대소문자 무시) |
| 끝 글자 | 구성요소가 마침표나 공백으로 끝남 |
| 길이 | 구성요소 255자 초과, 또는 프로젝트 폴더의 절대 경로와 합쳐 **247자** 초과(UTF-16 단위). Windows의 260자 한도에서 임시 이름 여유를 뺀 값(D-14) |
| 충돌 | (목록 검사에서) 대문자로 바꿨을 때 같은 두 경로, 한 경로가 다른 경로의 폴더 자리인 경우 |

유니코드 정규화는 하지 않습니다(디스크의 이름과 달라지면 안 됨). 이 규칙은 OS와 무관한 순수 함수라 Linux의 테스트에서도 Windows 조건을 검증할 수 있습니다.

### 4. 모듈 경계와 IPC

#### 4.1 renderer가 임의 경로를 넘기지 못하게 하는 방식

1. **절대 경로는 main만 가집니다.** 열린 프로젝트의 폴더는 `main/session`에만 있고, renderer는 `sessionId`(열 때마다 새로 만드는 무작위 값)와 프로젝트 기준 상대 경로만 보냅니다. `sessionId`가 현재 세션과 다르면 거부합니다(책을 바꾼 뒤 늦게 도착한 요청 차단).
2. **폴더·파일 선택은 main의 네이티브 대화상자로만 받습니다**(`dialog.showOpenDialog`). 결과 경로는 renderer에 **토큰**(무작위 값)과 **표시용 문자열**로만 돌려줍니다. renderer는 표시용 문자열을 화면에 보여 줄 수 있지만 그것을 다시 보내 열 수는 없습니다. 토큰의 수명은 다음과 같습니다(AC-01-04, AC-14-23의 "다른 이름이나 위치를 고를 수 있다"를 위해 실패한 뒤에도 살려 둡니다. ADR-12).
   - 토큰은 세 종류이고 종류마다 **가장 최근에 고른 것 하나만** 유효합니다: 새 책의 위치(`project:pickCreateLocation`), EPUB 파일(`epub:pick`), EPUB을 풀 위치(`epub:pickLocation`). 같은 종류를 다시 고르면 앞의 토큰은 폐기합니다. EPUB을 풀 위치의 토큰은 그것을 고를 때 낸 `epubToken`에 묶이며, `epub:pick`을 다시 하면 함께 폐기합니다.
   - 채널마다 받는 종류가 정해져 있습니다. `project:create`는 새 책의 위치 토큰만, `epub:open`은 EPUB 파일 토큰과 그 토큰에 묶인 위치 토큰만 받습니다.
   - 요청이 **실패하거나(`ok: false`) 취소되어도 토큰은 폐기하지 않습니다.** renderer는 같은 토큰으로 `folderName`만 바꿔 다시 요청할 수 있습니다. `epub:open`은 요청마다 6.2의 검사를 처음부터 다시 하므로, 그 사이에 원본 파일이 바뀌어도 검사하지 않은 내용을 풀지 않습니다.
   - 폐기하는 때: 그 토큰을 쓴 요청이 성공했을 때, 어떤 책이든 열려 세션이 바뀌었을 때(모든 토큰), 창이 닫히거나 renderer가 다시 로드될 때(모든 토큰).
   - 모르는 토큰, 폐기된 토큰, 종류가 맞지 않는 토큰은 `INVALID_REQUEST`로 거부합니다. renderer는 위치나 파일을 다시 고르게 합니다.
   - `folderName`은 3.5의 규칙을 통과하는 구성요소 하나여야 합니다(`/`·`\`·`..` 불가). 그래서 토큰을 여러 번 쓰더라도 만들 수 있는 것은 "사용자가 방금 고른 폴더 바로 아래의 새 폴더 하나"뿐입니다.
3. **최근 프로젝트는 main이 소유**하고 renderer는 항목의 `id`로만 엽니다.
4. **상대 경로 검증(main, `node-fs`)**은 모든 읽기·쓰기 직전에 다음 순서로 합니다.
   - 3.5의 규칙 함수로 문자열 검사.
   - `path.resolve(root, rel)` 결과가 `root + 구분자`로 시작하는지 확인(Windows는 대소문자 무시).
   - 실제로 있는 가장 깊은 상위 폴더의 `realpath`가 `realpath(root)` 안인지 확인(심볼릭 링크·정션으로 밖으로 나가는 것 차단).
   - 대상 자체가 심볼릭 링크(재분석 지점)면 읽지도 쓰지도 않고 거부. 앱은 링크를 만들지 않습니다.
   - 쓰기 대상의 역할 확인: `file`/`save`/`trash` 채널은 `body`, `xhtml-other`, `style`, `image`와 OPF·`project.json`(앱 내부 경로)만 씁니다. `unmanaged` 파일과 `.epub-studio/` 아래는 renderer가 지정할 수 없습니다. `trash:move`는 1단계에서 `xhtml-other`도 받지 않습니다(5.5).
5. **입력 검증은 main에서만** 합니다. preload는 sandbox라 `electron` 외 모듈을 불러올 수 없고, renderer는 신뢰 경계 밖입니다. 모든 처리기는 `checkSender`(지금의 발신 창·메인 프레임 확인) → Zod 검증 → 크기 한도 확인 → 처리 순서를 따릅니다.
6. 창 설정(`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`), 새 창 거부, `will-navigate` 차단, 단일 인스턴스, 현재 CSP는 그대로 유지합니다. 1단계에서 CSP를 넓히지 않고 사용자 정의 프로토콜도 등록하지 않습니다(ADR-06).

#### 4.2 결과와 오류 형식

`ipcMain.handle`에서 던진 오류는 renderer에 내용이 제대로 전달되지 않으므로, 예상한 실패는 값으로 돌려줍니다.

```ts
type Result<T> = { ok: true; value: T } | { ok: false; error: AppError };
type AppError = { code: ErrorCode; path?: string; paths?: string[]; detail?: string;
                  limit?: { max: number; actual: number | null } };   // EPUB_LIMIT에서만
type ErrorCode =
  | "NOT_A_PROJECT" | "OPF_UNREADABLE" | "APP_META_UNREADABLE" | "NEWER_FORMAT"
  | "FOLDER_EXISTS" | "FOLDER_MISSING" | "NO_PERMISSION" | "NO_SPACE" | "FILE_LOCKED" | "READ_ONLY"
  | "PATH_REJECTED" | "PATH_TOO_LONG" | "NAME_INVALID" | "NAME_COLLISION" | "NAME_UNDECODABLE"
  | "NOT_EPUB" | "EPUB_DAMAGED" | "EPUB_PROTECTED" | "EPUB_LIMIT" | "EPUB_UNSUPPORTED_ZIP"
  | "CANCELLED" | "STALE_SESSION" | "TOO_LARGE" | "INVALID_REQUEST" | "IO_ERROR";
```

화면 문구는 renderer가 코드에서 만듭니다(문구는 디자인 명세). `detail`에는 절대 경로를 넣지 않습니다. 사용자가 대화상자를 취소한 것은 오류가 아니라 `null`입니다.

한 코드 안에서 이유가 갈리는 경우는 `detail`에 **정해진 키**를 넣습니다. 키는 `shared/ipc`의 상수이고 Zod 스키마가 코드와 키의 짝을 검사합니다. 아래 두 코드에서는 `detail`이 반드시 있습니다. 그 밖의 코드에서 `detail`은 있을 수도 없을 수도 있는 진단용 글이며 화면은 그것으로 문구를 고르지 않습니다.

| 코드 | `detail`의 키 | 뜻 | 함께 오는 값 |
| --- | --- | --- | --- |
| `EPUB_LIMIT` | `FILE_SIZE` | `.epub` 파일 크기가 한도를 넘음 | `limit.max`와 `limit.actual`은 바이트 |
| | `ENTRY_COUNT` | 항목 수가 한도를 넘음 | `limit`은 개수 |
| | `TOTAL_SIZE` | 풀린 크기의 합이 한도를 넘음 | `limit`은 바이트. 풀다가 누적 크기로 걸린 경우(6.3의 2)는 `actual: null` |
| | `ENTRY_SIZE` | 항목 하나의 풀린 크기가 한도를 넘음 | `limit`은 바이트이고 `actual`은 넘은 항목 중 가장 큰 것. `paths`에 넘은 항목 |
| `NAME_COLLISION` (EPUB 열기) | `DUPLICATE` | 같은 이름이 두 번 나옴 | `paths`에 그 이름 |
| | `CASE` | 대소문자만 다른 이름 | `paths`에 서로 겹치는 이름 모두 |
| | `FILE_AND_FOLDER` | 한 항목의 이름이 다른 항목의 폴더 자리와 겹침(3.5) | `paths`에 두 이름 |
| | `APP_DIR` | 최상위에 `.epub-studio`가 있음 | `paths`에 그 항목 |

- `FOLDER_EXISTS`(`project:create`, `epub:open`)는 `path`에 **겹친 폴더의 이름만** 싣습니다(구성요소 하나. 상위 경로와 절대 경로는 싣지 않음). 사용자가 폴더 이름을 비워 main이 책 제목에서 이름을 만든 경우(2.5)에도 화면이 "'{폴더 이름}' 폴더가 이미 있습니다"를 보여 주고 그 이름을 입력창에 채워 고치게 할 수 있습니다. 이 경우의 `path`는 프로젝트 기준 경로가 아니라 고른 위치 바로 아래의 이름입니다. `folderName`을 보낸 요청이면 보낸 값과 같습니다.
- `limit.max`는 `shared`의 한도 상수(6.2)와 같은 값입니다. 화면은 이 값으로 문구의 숫자를 만들고 한도를 따로 적어 두지 않습니다.
- 한 파일이 여러 이유에 걸려도 오류는 하나입니다. 6.2의 검사 순서에서 먼저 걸린 것을 답합니다(한도는 `FILE_SIZE` → `ENTRY_COUNT` → `TOTAL_SIZE` → `ENTRY_SIZE`, 이름 충돌은 `DUPLICATE` → `CASE` → `FILE_AND_FOLDER` → `APP_DIR`). `paths`에는 그 이유에 해당하는 것만 넣습니다.

#### 4.3 IPC 채널 (요청·응답 26개, 이벤트 2개)

모든 요청은 `ipcRenderer.invoke`입니다. `S`는 `{ sessionId: string }`을, `L`은 `{ discardUnsaved: boolean }`을 뜻합니다(`L`은 책을 여는 네 요청에 붙으며 뜻은 4.4). 기존 `workspace:load`, `workspace:save` 채널은 없앱니다.

| # | 채널 | 입력 | 출력 | 기능·AC | 대화상자 |
| --- | --- | --- | --- | --- | --- |
| 1 | `app:getState` | 없음 | `{ recent: RecentItem[]; lastOpenId: string \| null; appVersion: string }` | F-05, F-06 | |
| 2 | `app:setDirty` | `{ dirty: boolean }` | `void` | F-04 (창 닫기 판단) | |
| 3 | `app:closeDecision` | `{ proceed: boolean }` | `void` | F-04 | |
| 4 | `recent:remove` | `{ id }` | `RecentItem[]` | AC-01-29 | |
| 5 | `project:pickCreateLocation` | 없음 | `{ locationToken; displayPath } \| null` | F-01 | 폴더 선택 |
| 6 | `project:create` | `L & { title: string(≤500); locationToken; folderName?: string }` | `Result<ProjectSnapshot>` | F-01, AC-01-01~06 | |
| 7 | `project:pickAndOpen` | `L` | `Result<ProjectSnapshot> \| null` | F-02, AC-01-07~14 | 폴더 선택 |
| 8 | `project:openRecent` | `L & { id }` | `Result<ProjectSnapshot>` | AC-01-28, 29, 33 | |
| 9 | `project:close` | `S` | `void` | 세션 종료 | |
| 10 | `project:save` | `SaveRequest` | `SaveResult` | F-03, F-08, AC-01-15~23 | |
| 11 | `file:readText` | `S & { path }` | `Result<{ text; hash; encoding; bom: boolean; eol: "\n" \| "\r\n" }>` | 본문·CSS 열기 | |
| 12 | `file:readBytes` | `S & { ref: { kind: "file"; path } \| { kind: "staged"; stageId } }` | `Result<{ bytes: Uint8Array; mediaType }>` | 이미지 보기 (역할이 `image`이고 64 MiB 이하만) | |
| 13 | `image:pickAndStage` | `S` | `Result<StagedImage[]> \| null` | AC-01-21 | 파일 선택(여러 개) |
| 14 | `trash:move` | `S & { path; text?: string }` | `Result<{ entry: TrashEntry; opfHash }>` | F-09, AC-01-38, 41 | |
| 15 | `trash:restore` | `S & { id }` | `Result<{ file: FileEntry; spineIndex: number \| null; opfHash }>` | AC-01-38, 40, 41 | |
| 16 | `trash:purge` | `S & { ids: string[] \| "all" }` | `Result<{ removed: string[] }>` | AC-01-41 | |
| 17 | `recovery:put` | `S & { path; text: string \| null }` (`null`은 그 파일의 복구 내용 삭제) | `Result<void>` | F-07, AC-01-37 | |
| 18 | `recovery:putState` | `S & { state: RecoveryState }` | `Result<void>` | F-07 | |
| 19 | `recovery:load` | `S` | `Result<{ state: RecoveryState; texts: Record<string, string> }>` | AC-01-34 | |
| 20 | `recovery:discard` | `S` | `Result<void>` | AC-01-34, 35 | |
| 21 | `epub:pick` | 없음 | `{ epubToken; fileName; displayParent; suggestedFolderName } \| null` | F-11, AC-14-01 | 파일 선택(`.epub`) |
| 22 | `epub:pickLocation` | `{ epubToken }` | `{ locationToken; displayPath } \| null` | F-11 | 폴더 선택 |
| 23 | `epub:open` | `L & { epubToken; locationToken?; folderName?: string }` | `Result<ProjectSnapshot>` | F-12~F-16 | |
| 24 | `epub:cancel` | 없음 | `void` | F-17, AC-14-25 | |
| 25 | `project:delete` | `S` | `Result<{ displayPath }>` | 2026-12-11 사용자 요청 | 열린 프로젝트 폴더를 Windows 휴지통으로 보냄(`shell.trashItem`. 휴지통을 못 쓰면 실패를 알리고 영구 삭제로 바꾸지 않음). 복구본을 버리고 최근 목록에서 지운 뒤 세션을 닫음. 브라우저 UI 모드는 가상 폴더를 지움 |
| 26 | `project:setNotesPage` | `S` + `path: string \| null` | `Result<null>` | 2026-12-11 TASK-03 | 책 설정에서 고른 주석 페이지를 `project.json`의 `notesPage`에 바로 씀(null이면 지움). 다시 열면 `ProjectSnapshot.notesPage`로 돌려줌 |
| 이벤트 | `app:close-requested` (main→renderer) | 없음 | | F-04 | |
| 이벤트 | `epub:progress` (main→renderer) | `{ phase: "inspect" \| "extract" \| "read"; done: number; total: number }` | | F-17 | |

주요 타입:

```ts
type RecentItem = { id: string; title: string; displayPath: string; exists: boolean };
type ProjectSnapshot = {
  sessionId: string;
  displayPath: string;                      // 표시용
  book: { title: string; author: string; language: string; identifier: string | null; epubVersion: "2" | "3" | "unknown" };
  opfPath: string; opfHash: string;
  files: FileEntry[];
  spine: string[];                          // 본문 순서(경로)
  trash: TrashEntry[];
  warnings: { code: "MISSING_FILES" | "MIMETYPE" | "MULTIPLE_ROOTFILES" | "OBFUSCATED_FONTS" | "REMOTE_RESOURCE" | "HREF_OUTSIDE"; paths?: string[] }[];
  recovery: { updatedAt: string; fileCount: number; changedOutside: string[] } | null;   // 있으면 복구를 제안. 값의 뜻은 5.4
};
type StagedImage = { stageId: string; suggestedPath: string; displayName: string; mediaType: string; size: number };
type SaveRequest = {
  sessionId: string;
  book?: { title: string; author: string; language: string };  // 바뀌었을 때만
  writes: { path: string; text: string; baseHash: string }[];   // 고친 기존 파일만
  creates: ({ path: string; role: "body" | "style"; text: string; displayName: string; insertAfter: string | null }
          | { path: string; role: "image"; stageId: string; displayName: string })[];
};
type SaveResult = Result<{
  files: { path: string; status: "written" | "unchanged" | "failed"; hash?: string; error?: AppError }[];
  opf: { status: "written" | "unchanged" | "failed"; hash?: string; error?: AppError };
}>;
type RecoveryState = { book: SaveRequest["book"] | null; creates: SaveRequest["creates"] };
```

한도(main이 검증): 글 하나 16 MiB, `writes`+`creates` 합계 200개·64 MiB, `title` 500자, 이미지 파일당 20 MB·한 번에 50 MB(지금 값 유지). `baseHash`는 읽을 때의 디스크 내용 SHA-256이며 1단계에서는 실어 보내기만 하고 TASK-05가 외부 변경 판단에 씁니다.

명령과 메뉴(최근 프로젝트): `Command`는 인자가 없는 이름입니다. 그래서 메뉴는 "어떤 책을 열지"를 실어 보낼 수 없고, 최근 프로젝트는 메뉴의 하위 목록이 아니라 대화상자로 엽니다(ADR-14). 파일 메뉴의 "프로젝트 열기…"(Ctrl+O)는 `openProject`, "EPUB 열기…"는 `openEpub`, "최근 프로젝트…"는 `open`을 보냅니다. renderer는 `open`을 받으면 `app:getState`를 다시 불러 목록과 `exists`를 새로 받은 뒤 대화상자를 열고, 고른 항목을 `project:openRecent`로 엽니다. main은 최근 목록이 바뀌어도 메뉴를 다시 만들지 않습니다.

"EPUB 열기…"의 단축키 Ctrl+Shift+O(AC-14-32):

- Electron: renderer의 단축키 처리가 받습니다(D-20. 네이티브 메뉴는 없음).
- 코드 편집기: Monaco는 Ctrl+Shift+O를 "기호로 이동"에 씁니다. 앱 단축키가 캡처 단계에서 먼저 받아 전파를 멈추므로 Monaco에는 키가 가지 않습니다.
- 브라우저 UI 모드: Chrome이 Ctrl+Shift+O(북마크 관리자)를 가져가므로 이 키를 처리하지 않고 대체 메뉴에도 단축키 글을 보이지 않습니다(Ctrl+N, Ctrl+O와 같음). 명령 자체는 메뉴와 시작 화면의 버튼으로 실행합니다. 그래서 이 단축키는 브라우저 화면 테스트(8절의 ②)로 검증하지 못합니다.
- Windows에서 확인: 코드 편집기와 일반 편집기에 포커스가 있을 때 메뉴 단축키가 편집기보다 먼저 처리되어 EPUB 열기가 실행되는지, 한글 조합 중에 눌렀을 때의 동작(C-06).

#### 4.4 미저장 변경 보호와 창 닫기 (F-04)

- 질문("저장 / 저장 안 함 / 취소")은 앱 화면 안의 `AlertDialog`입니다(컴포넌트 규칙, 브라우저 테스트 가능). 새 책·프로젝트 열기·EPUB 열기는 renderer가 명령을 실행하기 전에 스스로 묻습니다(AC-01-24~26, AC-14-26). 대화상자(파일 선택)는 이 질문을 통과한 뒤에 엽니다. 최근 프로젝트는 목록에서 책을 고른 뒤, `project:openRecent`를 부르기 전에 묻습니다.
- 창 닫기·앱 종료: main이 `close` 이벤트를 막고, `app:setDirty`로 받아 둔 값이 `false`면 바로 닫습니다. `true`면 `app:close-requested`를 보내고 renderer가 질문한 뒤 `app:closeDecision`으로 답합니다. renderer가 응답 없음 상태(`unresponsive`)면 main이 네이티브 메시지 상자로 "기다리기 / 저장하지 않고 닫기"를 묻습니다(복구본은 남아 있음).
- "저장"을 고르면 `project:save`가 전부 성공한 뒤에만 다음으로 갑니다. 하나라도 실패하면 멈춥니다(AC-01-25).
- **"저장 안 함"은 고른 순간에는 아무것도 버리지 않습니다.** 미저장 편집(renderer 메모리)과 복구본을 그대로 둔 채 다음 단계로 가고, 실제로 버리는 때를 아래로 늦춥니다. "저장 안 함" 뒤에 새 책 대화상자나 파일 선택을 취소해도 열려 있던 책이 미저장 편집까지 그대로여야 하기 때문입니다(AC-01-05, AC-14-25, C-03. ADR-11).

  | 경우 | 버리는 때 | 버리는 쪽 |
  | --- | --- | --- |
  | 책을 바꿈(새 책, 프로젝트 열기, EPUB 열기, 최근 프로젝트에서 고름) | 다음 책이 열리는 데 **성공한** 때 | 복구본은 main이 세션을 바꾸면서 지움. 메모리의 편집은 renderer가 새 `ProjectSnapshot`으로 작업 상태를 바꾸면서 없어짐 |
  | 창 닫기·앱 종료 | 창이 실제로 닫히기 직전 | renderer가 `recovery:discard`를 부른 뒤 `app:closeDecision { proceed: true }`로 답함(뒤에 취소할 단계가 없으므로 지금 방식 그대로). `recovery:discard`가 실패해도 닫습니다. 복구본이 남으면 다음에 그 책을 열 때 복구를 묻습니다 |

- 책을 바꾸는 흐름의 순서:
  1. renderer가 질문합니다. "취소"면 끝납니다. "저장"이면 저장이 전부 성공한 뒤 `discardUnsaved: false`로, "저장 안 함"이면 저장하지 않고 `discardUnsaved: true`로 다음 단계에 갑니다. 미저장 변경이 없어 묻지 않은 경우는 `false`입니다. 이 값은 그 흐름의 책을 여는 요청 하나(`project:create`, `project:pickAndOpen`, `project:openRecent`, `epub:open`)에만 싣습니다.
  2. 다음 단계가 취소되거나(`null`, 대화상자 닫기, `CANCELLED`) 실패하면(`ok: false`) main은 세션과 복구본을 건드리지 않고, renderer도 작업 상태를 바꾸지 않습니다. 미저장 표시, `app:setDirty`의 값, 복구본 보관 주기가 그대로 이어집니다. "저장 안 함"을 골랐다는 사실은 그 흐름과 함께 잊습니다. 다시 책을 바꾸려 하면 다시 묻습니다.
  3. 다음 책이 열리면 main은 새 책을 읽는 데 성공한 **뒤**, 새 책의 복구본 유무를 확인하기 **전**에 이전 책의 복구본을 지웁니다(`discardUnsaved: true`일 때만). 이 순서여야 같은 폴더를 다시 연 경우에 방금 버린 편집이 복구 질문으로 되돌아오지 않습니다. 진행 중인 복구본 쓰기가 있으면 끝난 뒤에 지웁니다. 지우기에 실패해도 열기는 성공으로 답합니다(남은 복구본은 다음에 그 책을 열 때 복구 질문으로 나옵니다).
  4. `discardUnsaved: false`면 main은 이전 책의 복구본을 지우지 않습니다. 저장에 성공했으면 이미 없고(5.2의 7), 그렇지 않은데 남아 있다면 지우지 않는 쪽이 안전합니다(예: 복구 질문에 답하기 전에 다른 책을 여는 명령이 온 경우).
  5. 세션이 바뀐 뒤 늦게 도착한 이전 책의 `recovery:put`은 `STALE_SESSION`으로 거부되므로 지운 복구본이 다시 생기지 않습니다.
- 브라우저 UI 모드의 `BrowserStore`도 같은 순서를 따릅니다(8절).

### 5. 저장과 복구

#### 5.1 네 가지 상태가 갱신되는 때

| 상태 | 있는 곳 | 갱신되는 때 |
| --- | --- | --- |
| 편집 중 내용 | renderer 메모리(`useProject`): 파일별 `text`와 `savedText`, 책 정보, 아직 저장하지 않은 새 파일 목록 | 입력할 때마다. 일반 편집의 문서 문자열 반영은 150ms 모아서 |
| 복구본 | `<userData>/recovery/<키>/` | 바뀐 파일만, 입력이 멈춘 뒤 1초 또는 계속 입력 중이면 5초마다. 구조 변경(새 파일, 책 정보)은 바로 |
| 프로젝트 파일 | 프로젝트 폴더 | Ctrl+S/파일 → 저장(D-01). 예외는 휴지통 조작(5.5) |
| 기준본 | `.epub-studio/baseline/` | 내보내기 성공 때만(TASK-11) |

미저장 판단: 파일은 `text !== savedText`, 책은 책 정보가 디스크 OPF와 다르거나 `creates`가 비어 있지 않을 때. `savedText`는 디스크에서 읽은 그대로의 문자열이므로 열기만 한 파일은 미저장이 되지 않습니다.

**허용 손실 시간(D-12):** 강제 종료 직전 최대 약 5초의 입력(쓰기 시간 포함해 약 6초). 값은 `shared`의 상수로 둡니다.

#### 5.2 저장 순서 (`project:save`)

1. renderer: 조합 중인 한글이 있으면 조합이 끝난 뒤에(7.6), 일반 편집의 대기 중인 반영을 비운 뒤 `SaveRequest`를 만듭니다. 바뀐 것이 없으면 호출하지 않습니다(AC-01-17). main도 빈 요청이면 아무것도 하지 않습니다.
2. main 사전 검사(디스크를 바꾸기 전에 전부): 모든 경로 검증, `writes` 대상이 있고 링크가 아닌지, `creates` 대상이 없는지(대소문자 무시), 새 OPF 문자열 만들기와 검증(3.1). 여기서 실패하면 아무 파일도 쓰지 않습니다.
3. 쓰기 순서: 새 파일(`creates`) → 고친 파일(`writes`) → OPF → `project.json`(표시 이름이 생겼을 때만). OPF를 마지막에 써서 "OPF가 가리키는데 없는 파일"이 생기지 않게 합니다.
4. 파일마다 안전한 교체(5.3). 쓰기 직전에 디스크 바이트와 같으면 쓰지 않고 `unchanged`로 답합니다(D-08의 이중 확인).
5. 여러 파일을 한 묶음으로 되돌리는 처리는 하지 않습니다. 중간에 실패하면 거기서 멈추고 파일별 결과를 돌려줍니다. renderer는 `written`인 파일만 `savedText`를 갱신하고 나머지는 미저장으로 남기며, 실패한 파일과 이유를 알립니다(AC-01-18). 각 파일은 이전 내용 전체이거나 새 내용 전체입니다.
6. 다시 저장하면 남은 것만 보냅니다. `creates`의 대상이 이미 있고 바이트가 같으면 성공으로 봅니다(새 파일은 썼는데 OPF에서 실패한 경우의 재시도).
7. 전부 성공하면 그 책의 복구본을 지웁니다(AC-01-35). 일부만 성공하면 실패한 파일의 복구 내용은 남깁니다.

문법 오류가 있는 본문 파일도 2~4를 그대로 거칩니다. 내용을 검사해 막지 않습니다(AC-04-21). 알림은 renderer가 판별 결과로 띄웁니다.

#### 5.3 안전한 파일 교체 (`node-fs.replaceFile`)

1. `<프로젝트>/.epub-studio/tmp/<UUID>`를 배타 생성(`wx`)해 전체 내용을 쓰고 `sync` 후 닫습니다. 같은 볼륨이어야 이름 바꾸기로 교체되므로 프로젝트 폴더 안에 둡니다.
2. 대상 경로로 `rename`합니다. Windows에서 대상이 다른 프로그램(백신, 색인, 동기화)에 잠깐 열려 있으면 `EPERM`/`EBUSY`/`EACCES`가 납니다. 100ms부터 간격을 늘려 5번(합계 약 1.5초) 다시 시도하고, 그래도 실패하면 임시 파일을 지우고 `FILE_LOCKED`(대상이 읽기 전용이면 `READ_ONLY`)로 답합니다. 재시도 확대와 남은 임시 파일 정리는 TASK-05입니다. 1단계에서는 저장을 시작할 때 `tmp/`의 하루 넘은 파일을 지웁니다.
3. 새 파일은 임시 파일 없이 대상 경로에 배타 생성합니다. 실패하면 만든 파일을 지웁니다.
4. `ENOSPC` → `NO_SPACE`, `EACCES`/`EPERM`(재시도 후) → `NO_PERMISSION`, 프로젝트 폴더 없음 → `FOLDER_MISSING`.

#### 5.4 복구본

- **키:** 프로젝트 폴더 실제 경로(Windows는 소문자로)의 SHA-256. 책마다 폴더가 다르므로 복구본이 섞이지 않습니다(AC-01-36). 폴더를 복사해 만든 두 책도 서로 다른 키가 됩니다. 폴더를 옮기거나 이름을 바꾸면(같은 PC 안에서도) 키가 달라져 복구를 묻지 않습니다(D-12, AC-01-48).
- **`project.json`의 식별자를 키로 쓰지 않는 이유:** 같은 PC 안의 이동은 따라가게 할 수 있지만, ① 폴더를 복사한 사본이 같은 식별자를 가져 한 책의 미저장 편집이 다른 책에 제안되고(AC-01-36 위반), ② `.epub-studio/`가 없는 직접 푼 폴더는 식별자가 없어 열거나 편집을 시작할 때 폴더에 써야 하며(AC-01-14와 부딪침), ③ `project.json`을 읽지 못하면 복구본도 찾지 못합니다. 경로 키는 폴더에 아무것도 쓰지 않고 이 세 가지를 피합니다. AC-01-48도 경로 방식을 전제로 합니다.
- **내용:** `meta.json`(`{ formatVersion: 1, projectDisplayPath, updatedAt, state: RecoveryState, files: { [path]: { blob, baseHash } } }`)과 파일별 내용. 바뀐 파일 하나만 다시 씁니다. 이미지 바이트는 선택한 순간 main이 `blobs/`로 복사하므로 renderer를 거치지 않습니다. 쓰기는 5.3과 같은 방식(임시 파일 → 교체)입니다.
- **프로토타입 방식과의 차이:** 전체를 통째로 보내지 않습니다. 글자를 고치면 그 파일의 글만(이미지 제외) 1~5초에 한 번 갑니다. 이미지는 base64로 만들지 않고 파일로만 다룹니다.
- **복구 흐름(AC-01-34):** 열기 결과의 `recovery`가 있으면 renderer가 "복구 / 버리기"를 묻습니다. 고르기 전에는 프로젝트 폴더를 바꾸지 않습니다. 복구 → `recovery:load`로 받은 내용을 미저장 상태로 올립니다(파일은 `savedText`는 디스크, `text`는 복구 내용). 버리기 → `recovery:discard`. 복구 내용의 `baseHash`가 지금 디스크와 다르면(앱 밖에서 고쳐짐) 그 사실을 복구 질문에 함께 알립니다. 어느 쪽을 살릴지 고르는 화면은 TASK-05입니다.
- **`ProjectSnapshot.recovery`의 값:** 책을 열 때 main(`core`)이 `meta.json`을 읽어 만듭니다. `updatedAt`은 `meta.json`의 값, `fileCount`는 `meta.json`의 `files`에 든 경로의 수(글이 보관된 본문·CSS 파일. 책 정보나 새로 추가한 항목만 있으면 0), `changedOutside`는 그 `files` 가운데 **보관한 뒤 앱 밖에서 바뀐 파일**의 프로젝트 기준 경로입니다(없으면 빈 배열). 바뀌었다고 보는 기준은 지금 디스크 내용의 SHA-256이 그 파일의 `baseHash`와 다르거나, 파일이 폴더에 없는 것입니다. 아직 저장하지 않은 새 파일(`state.creates`)은 비교할 디스크 내용이 없어 넣지 않습니다. 화면은 배열의 길이로 "앱 밖에서 바뀐 파일 n개"를 알립니다. 확인하려고 읽는 것은 복구본에 든 파일뿐이고, 읽지 못한 파일은 바뀐 것으로 칩니다.
- **실패:** `recovery:put`이 실패하면 상태바에 "복구본 보관 실패"를 표시하고 편집과 저장은 계속합니다(AC-01-37). 다음 주기에 다시 시도합니다.
- **정리:** 저장 전부 성공, "버리기", 그리고 "저장 안 함"을 고른 뒤 다음 책이 열리는 데 성공했거나 창이 닫힐 때(4.4) 그 책의 폴더를 지웁니다. "저장 안 함"을 고른 것만으로는 지우지 않습니다. 그 밖에는 자동으로 지우지 않습니다.

#### 5.5 휴지통 (F-09)

휴지통 이동·복원·영구 삭제는 **저장을 기다리지 않고 바로 디스크에 반영**합니다. 이미 확정된 화면 규칙("디스크에 반영되는 데 성공해야 화면에 반영")과 AC-01-41을 따른 것이며, "프로젝트 폴더는 저장할 때만 바뀐다"의 예외로 D-01에 확정되어 있습니다(AC-01-47, ADR-04).

| 조작 | 순서 (앞 단계가 실패하면 멈추고 앞에서 만든 것을 지움) |
| --- | --- |
| 이동 | ① 내용을 `trash/<id>/<파일>`에 씀(미저장 편집이 있으면 `text`, 없으면 원본 바이트 복사) ② `project.json`에 항목 추가. 읽기 순서에 있던 파일이면 `order`의 그 자리를 자리표로 바꿈 ③ 디스크의 OPF에서 `item`·`itemref`를 뺌 ④ 원래 파일 삭제. 아직 저장하지 않은 새 파일이면 ①②만 |
| 복원 | ① 원래 경로에 배타 생성(이름이 겹치면 번호를 붙인 다른 이름) ② OPF에 `item`·`itemref`를 원래 자리(아래 "복원 자리")에 넣음 ③ `project.json`에서 항목을 빼고 `order`의 자리표를 파일 경로로 바꿈 ④ `trash/<id>/` 삭제 |
| 영구 삭제 | ① `project.json`에서 항목과 `order`의 자리표 제거 ② `trash/<id>/` 삭제 |

**복원 자리 (2026-12-10 바꿈).** `project.json`의 `order`에 휴지통 항목까지 포함한 읽기 순서를 둡니다. 책에 있는 파일은 `p:<프로젝트 기준 경로>`, 휴지통으로 옮긴 파일은 그 자리에 `t:<휴지통 id>` 자리표로 남깁니다(숨김 표시 방식, `core/trash-order`).
- 쓰기 전마다 `order`를 지금 OPF spine에 맞춥니다. 책에 있는 파일의 순서는 언제나 spine을 따르고(다른 프로그램이 순서를 바꿨어도), 자리표는 `order`에서 바로 앞에 있던, 지금도 spine에 있는 파일 뒤에 둡니다(없으면 맨 앞). 영구 삭제된 항목과 spine에서 사라진 파일은 뺍니다.
- 복원할 때는 `order`에서 자리표의 앞쪽으로 가장 가까운 책의 파일 뒤에 넣습니다. 앞쪽에 없으면 뒤쪽으로 가장 가까운 파일 앞, 책에 파일이 하나도 없으면 끝입니다. 그래서 이웃한 파일을 여러 개 지운 뒤 어떤 순서로 복원해도 원래 순서로 돌아옵니다.
- 자리표가 하나도 없으면 `order`를 쓰지 않습니다. 저장(5.2)은 `order`를 바꾸지 않습니다(새 파일은 맞출 때 spine에서 들어옴).
- `order`에 자리표가 없는 항목(이 방식 전에 지운 항목, 저장하지 않은 새 파일)은 예전 방식대로 지울 때 기록한 `spine.afterIdref` 뒤, 없으면 `spine.index` 자리, 그것도 안 되면 끝에 넣습니다.
- 처음에는 항목마다 `afterIdref`만 기억했습니다. 이 방식은 앞 항목도 휴지통에 있으면 기준을 잃어, 예를 들어 1·2·3장 중 2장 → 1장 순으로 지우고 2장 → 1장 순으로 복원하면 1·3·2장이 되었습니다.

- 복원한 파일의 내용은 삭제할 때의 편집 내용이고, 복원 직후에는 미저장 표시가 없습니다.
- 다른 미저장 변경(다른 파일의 편집, 책 정보, 새 파일)은 휴지통 조작과 무관하게 미저장으로 남습니다. 저장은 "디스크의 OPF를 원하는 상태로 맞추는" 방식이라 휴지통 조작 뒤에도 그대로 동작합니다.
- 중간에 앱이 죽어 어긋난 상태는 열 때 고치지 않고 다음처럼 해석합니다: 휴지통 항목의 원래 경로에 파일이 있고 OPF에도 있으면 그 항목은 무시(끝나지 않은 삭제). 파일은 있는데 OPF에 없으면 휴지통 항목을 보여 주고 원래 파일은 `unmanaged`로 보입니다. 다음에 `project.json`을 쓸 때 정리합니다.
- 휴지통으로 옮길 수 있는 것은 `body`, `style`, `image`입니다. `unmanaged`와 `xhtml-other`(읽기 순서 밖의 XHTML)는 1단계에서 지울 수 없습니다. `trash:move`가 이 역할의 경로를 받으면 디스크를 바꾸지 않고 `INVALID_REQUEST`로 답하며, 화면에도 삭제 메뉴를 두지 않습니다.
- `xhtml-other`를 막는 이유(ADR-15): ① 이 역할의 대표가 목차 문서(`nav`)이고, 지우면 EPUB 3 책에 꼭 있어야 하는 항목이 없어집니다. 1단계는 목차를 다시 만들거나 갱신하지 않습니다(D-15). ② 앱이 새로 만들 수 있는 것은 `body`, `style`, `image`뿐이어서(3.2) 지운 뒤 다시 만들 길이 휴지통 복원밖에 없습니다. ③ 수용 기준은 이 파일을 "잃지 않는다"(AC-14-12)와 "코드 편집으로 고친다"(AC-14-29)만 요구하고 삭제를 요구하지 않습니다. 삭제를 허용할지는 본문 구성과 목차를 다루는 TASK-02에서 다시 정합니다.
- `project.json`의 `trashEntry.role`(3.3)에는 `xhtml-other`를 그대로 둡니다. 나중에 허용할 때 형식 버전을 올리지 않기 위해서입니다. 복원과 영구 삭제는 항목의 역할을 가리지 않습니다.

### 6. EPUB 열기 (TASK-14)

#### 6.1 흐름

```text
epub:pick ─ 파일 선택 → (renderer: 위치 확인 화면. 기본 = 원본과 같은 폴더의 같은 이름 폴더)
          └ epub:pickLocation (다른 위치를 고를 때만)
epub:open ─ ① 검사(디스크에 쓰지 않음) → ② 풀기(임시 폴더) → ③ 확정(이름 바꾸기) → ④ 프로젝트로 열기
```

원본 `.epub`은 읽기 전용으로 한 번 읽습니다. 쓰기용으로 열지 않습니다(AC-14-04).

#### 6.2 검사 (풀기 전에 전부 끝냄)

ZIP의 항목 목록은 `core/zip-read`(중앙 디렉터리를 읽는 작은 리더)로 읽고, 압축 해제에만 fflate를 씁니다(ADR-08). 순서대로 검사하고 하나라도 걸리면 폴더를 만들지 않습니다.

| # | 검사 | 실패 때 | AC |
| --- | --- | --- | --- |
| 1 | 파일 크기 0 초과, 한도 이하. ZIP 끝 기록(EOCD)이 있음 | `NOT_EPUB` / `EPUB_LIMIT` | 14-16, 21 |
| 2 | 중앙 디렉터리의 모든 위치·길이가 파일 범위 안. ZIP64, 여러 디스크 분할이 아님 | `EPUB_DAMAGED` / `EPUB_UNSUPPORTED_ZIP` | 14-16 |
| 3 | 항목 수, 선언된 풀린 크기의 합, 항목 하나의 크기가 한도 이하 | `EPUB_LIMIT` | 14-21 |
| 4 | 압축 방식이 0(저장) 또는 8(deflate). 암호화 표시(일반 목적 비트 0)가 없음 | `EPUB_UNSUPPORTED_ZIP` / `EPUB_PROTECTED` | 14-18 |
| 5 | 이름 해석: UTF-8 표시(비트 11)가 있거나 ASCII뿐이거나 올바른 UTF-8이면 통과. 아니면 거부(다른 인코딩을 추측하지 않음) | `NAME_UNDECODABLE` | 14-13 |
| 6 | 모든 이름이 3.5의 규칙 통과: `..`, 절대 경로, 드라이브 문자, `\`, 예약 이름, 금지 문자, 끝의 마침표·공백, 길이(고른 위치와 합쳐서), 대소문자 충돌, 중복 이름. 문제 파일 이름을 알림 | `PATH_REJECTED` / `NAME_INVALID` / `PATH_TOO_LONG` / `NAME_COLLISION` | 14-19, 20 |
| 7 | 최상위에 `.epub-studio`가 없음 | `NAME_COLLISION` | |
| 8 | `META-INF/container.xml`이 있고 읽히며 OPF를 가리키고, 그 OPF가 ZIP에 있고 읽힘(이 둘만 메모리에서 풀어 확인) | `NOT_EPUB`(container 없음) / `EPUB_DAMAGED` | 14-17 |
| 9 | `META-INF/encryption.xml`이 있으면 6.4의 판단 | `EPUB_PROTECTED` | 14-18 |
| 10 | 대상 폴더: 없거나 비어 있음. 상위 폴더에 쓸 수 있음. 빈 공간이 풀린 크기 합보다 큼(`fs.statfs`) | `FOLDER_EXISTS` / `NO_PERMISSION` / `NO_SPACE` | 14-23, 24 |

막지 않고 경고만 하는 것(AC-14-22): 첫 항목이 `mimetype`이 아님, `mimetype` 내용이 다름, OPF가 가리키는 파일이 ZIP에 없음(목록을 알림), `rootfile`이 여러 개(첫 번째를 씀).

`EPUB_LIMIT`와 `NAME_COLLISION`은 어느 한도, 어느 원인인지를 `detail`의 키로 구분해 답합니다(4.2). 3번 검사는 항목 수 → 크기의 합 → 항목 하나의 크기 순서로 보고, 6번의 충돌은 중복 이름 → 대소문자 충돌 → 파일과 폴더 자리의 겹침 순서로 봅니다.

**한도 값**(사용자 확정, D-14. `shared`의 상수로 둡니다. 보안 단계는 값이 아니라 이 한도가 구현에서 실제로 지켜지는지를 점검합니다. XML 크기 한도 세 가지는 D-14에 없는 설계값입니다):

| 항목 | 값 | 근거 |
| --- | --- | --- |
| `.epub` 파일 크기 | 1 GiB | 목표 규모(이미지 합계 500MB)의 두 배. 파일 전체를 메모리로 읽기 때문 |
| 항목 수 | 10,000 | 목표(본문 100 + 이미지 200)의 30배 이상 |
| 풀린 크기 합계 | 2 GiB | |
| 항목 하나의 풀린 크기 | 512 MiB | 한 번에 잡는 메모리의 상한 |
| `container.xml` / OPF / `encryption.xml` | 1 MiB / 16 MiB / 1 MiB | XML 파서에 넣는 크기 |

XML을 파서에 넣기 전에 스캐너로 DOCTYPE 안의 `<!ENTITY` 선언을 찾아, 있으면 읽을 수 없는 파일로 처리합니다(엔티티 확장 공격 차단).

#### 6.3 풀기와 확정

1. 임시 폴더 `<상위>/<폴더 이름>.~es-<8자>.tmp/`를 만들고, 그 절대 경로를 먼저 `app-state.json`의 `pendingTempDirs`에 적습니다.
2. 항목을 하나씩 처리합니다. 폴더 항목은 폴더를 만들고, 파일 항목은 `inflateSync`에 "선언 크기 + 1바이트" 버퍼를 주어 풉니다(fflate는 버퍼보다 큰 결과를 잘라 냄). 결과 길이가 선언 크기와 다르면 `EPUB_DAMAGED`로 중단합니다. 이렇게 하면 선언을 속인 압축 폭탄도 선언 크기(이미 한도 검사를 통과한 값)보다 많은 메모리나 디스크를 쓰지 못합니다. 실제로 쓴 바이트도 누적해 한도와 다시 비교합니다.
3. 파일은 항상 일반 파일로 배타 생성합니다. ZIP에 적힌 권한·심볼릭 링크 표시는 무시합니다. 쓰기 직전에 4.1의 경로 검증을 임시 폴더를 기준으로 다시 합니다.
4. 항목 사이마다 이벤트 루프에 제어를 돌려주고(`setImmediate`), 취소 표시를 확인하고, `epub:progress`를 보냅니다(100ms에 한 번 이하).
5. `.epub-studio/project.json`(`origin: { kind: "epub", fileName }`)을 임시 폴더 안에 씁니다. 이어서 **임시 폴더를 프로젝트로 읽어 봅니다.** `project:pickAndOpen`과 같은 읽기(`container.xml` → OPF → 파일 목록 → 경고)를 임시 폴더를 기준으로 하고 `ProjectSnapshot`에 들어갈 내용을 만들어 둡니다. 읽기만 하며 여기서 실패하면 7번으로 갑니다. 오류 코드는 책 정보 파일을 읽지 못한 것이면 `EPUB_DAMAGED`(검사 8번과 같은 코드), 파일을 읽다 난 문제면 그 코드(`IO_ERROR` 등)입니다.
6. 확정: 대상이 빈 폴더로 있으면 지우고, 임시 폴더를 대상 이름으로 `rename`합니다. Windows에서 방금 쓴 파일을 백신이 검사 중이면 실패할 수 있어 최대 10초까지 간격을 늘리며 다시 시도합니다. 성공하면 `pendingTempDirs`에서 뺍니다.
7. 실패·취소(어느 단계든): 임시 폴더를 통째로 지우고 목록에서 뺍니다. 대상 이름의 폴더는 만들어진 적이 없으므로 "만들다 만 폴더"가 남지 않습니다(AC-14-16, 21, 24, 25). 지우는 대상은 앱이 방금 만든 임시 폴더뿐입니다.
8. 앱이 풀다가 죽으면 임시 폴더가 남습니다. 다음 실행 때 `pendingTempDirs`에 적힌 경로 중 이름이 `.~es-`…`.tmp` 형태인 것만 지웁니다.
9. 확정 뒤에는 프로젝트 폴더를 다시 읽지 않습니다. 5번에서 만들어 둔 내용에 폴더의 위치(세션의 프로젝트 폴더, `displayPath`)만 대상 경로로 넣어 세션을 만들고 `ProjectSnapshot`으로 답합니다. 그래서 **"풀기는 끝났는데 책으로 열지 못한" 상태가 생기지 않습니다.** `epub:open`의 실패는 언제나 "프로젝트 폴더를 만들지 않았음"이고(AC-14-16), 화면은 폴더가 남은 경우를 따로 구분하지 않아도 됩니다(ADR-13). 확정 뒤에 하는 일은 세션 등록, 복구본 유무 확인(5.4), 최근 프로젝트 기록뿐이며 이들의 실패는 열기를 실패로 만들지 않습니다(복구본을 확인하지 못하면 `recovery: null`, 최근 목록을 쓰지 못하면 목록만 그대로).

새 책 만들기(`project:create`)도 같은 방식(임시 폴더에 다 만들고, 임시 폴더에서 프로젝트로 읽어 본 뒤, 이름 바꾸기)을 씁니다(AC-01-04~06).

압축 해제는 main의 이벤트 루프에서 동기로 합니다. 큰 항목 하나를 푸는 동안(수백 MB면 수 초) 창 이동과 메뉴가 잠깐 멈춥니다. 50MB EPUB을 10초 안에 여는 목표에는 문제가 없다고 보지만 측정하지 않았습니다(R-06).

#### 6.4 DRM과 난독화 글꼴 (D-14, AC-14-30)

- `META-INF/encryption.xml`을 읽어 모든 `EncryptedData`의 `EncryptionMethod@Algorithm`을 봅니다.
- 전부가 글꼴 난독화(`http://www.idpf.org/2008/embedding`, `http://ns.adobe.com/pdf/enc#RC`)이면 **엽니다.** 그 글꼴 파일과 `encryption.xml`은 `unmanaged`라 바이트가 바뀌지 않습니다. 열 때 "난독화된 글꼴이 있음"을 알리고 해당 파일에 `obfuscated` 표시를 붙입니다.
- 그 밖의 알고리즘이 하나라도 있거나 `encryption.xml`을 읽을 수 없으면 `EPUB_PROTECTED`로 거부합니다(AC-14-18). `rights.xml`만 있고 암호화 표시가 없으면 엽니다.
- 주의: IDPF 방식의 난독화 열쇠는 책의 고유 식별자(`dc:identifier`)에서 나옵니다. 식별자를 바꾸면 내보낸 책에서 글꼴이 깨집니다. 그래서 1단계는 식별자를 고치지 않으며(3.1), TASK-02·09는 `obfuscated` 표시가 있는 책의 식별자를 잠가야 합니다.

#### 6.5 EPUB 2와 3의 차이, 스크립트 미실행

| 구분 | EPUB 2 | EPUB 3 | 1단계 처리 |
| --- | --- | --- | --- |
| 목차 | `spine@toc` → `toc.ncx` | `properties="nav"`인 XHTML | 표시만. `ncx`는 `unmanaged`, nav 문서는 `xhtml-other`. 고치지 않음 |
| 표지 | `meta name="cover"` | `properties="cover-image"` | 표시만 (TASK-02) |
| 책 정보 | `dc:` 요소 | `dc:` 요소 + `meta refines` | 첫 `dc:title`/`creator`/`language`만 읽고 씀. `refines`는 보존 |
| 본문 | XHTML 1.1 | XHTML5 (XML 문법) | 둘 다 XML로 읽음. 새 파일의 틀만 다름 (2.6) |
| `guide`, `bindings`, `collection` | 있음/없음 | | 보존 |

스크립트를 실행하지 않는 보장(AC-14-15, TASK-04의 보안 조건):

1. 책의 XHTML·SVG·HTML을 **문서로 불러오는 곳이 없습니다.** iframe, webview, 새 창, `loadURL`·`loadFile`로 프로젝트 파일을 열지 않습니다.
2. 읽기는 `DOMParser`(실행하지 않는 문서)와 문자열 스캐너로만 합니다.
3. 일반 편집 화면은 Tiptap 스키마가 아는 요소만 그립니다. `script` 등은 차단 등급이라 일반 편집에 들어오지 않고, 보존한 속성 중 화면 DOM에 붙이는 것은 `class`, `id`, `lang`, `dir`, `title`뿐입니다. 링크는 눌러도 이동하지 않습니다(`openOnClick` 끔 + `will-navigate` 차단).
4. 미리보기는 `bodyInner`를 DOMPurify로 정리해 넣습니다(7.7). 이미지 `src`는 `file:readBytes`로 읽어 만든 Blob URL로 바꾸고, 바꾸지 못한 `src`(원격 주소 등)는 지웁니다.
5. CSP(`script-src 'self'`, `img-src 'self' data: blob:`, `connect-src`에 원격 없음)가 마지막 방어선입니다. 원격 이미지·글꼴·스타일은 CSP에서 막힙니다.
6. SVG 이미지는 1단계에서 화면에 그리지 않고 이름만 보여 줍니다(가정. SVG 안의 스크립트·외부 참조 검토는 TASK-07).
7. 책의 CSS는 1단계에서 앱 화면에 적용하지 않습니다(U-13). 7.5의 공백 검사는 CSS를 문서에 붙이지 않고 규칙만 읽습니다.

### 7. XHTML 보존과 일반 편집 (TASK-04)

#### 7.1 원칙

1. 사용자가 고치지 않은 파일은 문자열 그대로 두고 저장 대상에 넣지 않습니다.
2. 일반 편집은 `bodyInner`만 바꿉니다. 고친 파일의 `bodyInner`는 **전체가** 새로 직렬화되고 줄 정렬됩니다(고친 문단만 바뀌는 것이 아님). 요소·속성·글자·순서는 같고 줄 나눔·들여쓰기·문자 표기(`&#x2014;` → `—`)는 달라질 수 있습니다(A-13, AC-04-01, AC-04-09).
3. 일반 편집이 구조를 그대로 돌려줄 수 있는지는 규칙으로 추측하지 않고 **실제로 한 번 왕복시켜 비교**해서 정합니다(7.4의 왕복 검사). 왕복이 다르면 그 파일은 코드 편집 전용입니다. 그래서 스키마에 빈틈이 있어도 결과는 "내용 손실"이 아니라 "차단"입니다(D-04).

#### 7.2 Tiptap으로 F-23을 실현하는 방법

StarterKit 기본값을 그대로 쓰면 편집 등급조차 왕복이 깨집니다(코드와 타입 정의를 읽어 확인. 실행하지 않음). 아래 보완이 필요합니다.

| 문제 (StarterKit 기본 동작) | 보완 |
| --- | --- |
| `getHTML()`은 HTML 직렬화라 `<br>`, `<hr>`, `&nbsp;`가 나와 XML이 아님 | 저장용 직렬화기를 따로 둡니다(`lib/xhtml/serialize`). ProseMirror 문서(JSON)를 직접 XHTML 문자열로 씁니다. 빈 요소는 `<br/>`, 글은 `&amp; &lt; &gt;`, 속성값은 `&quot;`, 줄 바꿈 없는 공백은 `&#160;`, 그 밖은 UTF-8 그대로 (AC-04-08, 09) |
| 선언하지 않은 속성은 버려짐 | 모든 노드와 마크에 전역 속성 `xattrs` 하나를 둡니다. 원문의 속성을 `[이름, 값]` 목록으로 **순서대로 통째** 담고 직렬화 때 그대로 씁니다(`class`, `id`, `lang`, `xml:lang`, `dir`, `title`, `epub:type`, `style`, `role`, `data-*`, `aria-*`, 그리고 `href`, `src`, `alt`, `width`, `height`, `start`). 속성마다 스키마를 늘리지 않으므로 보존 속성의 범위는 지원 표(7.3)가 정합니다. 편집 화면의 DOM에 실제로 붙이는 것은 `class`, `id`, `lang`, `dir`, `title`뿐이고 `style` 등 나머지는 값만 들고 있다가 파일에 씁니다 (AC-04-02, AC-04-31) |
| `<b>`가 `<strong>`으로, `<i>`가 `<em>`으로 바뀜 | 굵게·기울임 마크에 `tag` 속성을 두어 원래 태그 이름을 기억합니다. 서식 버튼이 새로 만드는 것은 `strong`, `em` |
| `<li>글</li>`, `<blockquote>글</blockquote>`, `<div>글</div>`이 `<p>`로 감싸져 나옴 | "암시적 문단": 파싱 전에 작업용 DOM 사본에서, 블록을 담는 요소(`body`, `li`, `blockquote`, 묶음 요소, `figcaption`) 바로 아래의 글·인라인 요소 묶음을 표시가 붙은 `<p>`로 감쌉니다. 직렬화기는 이 표시가 있는 문단의 태그를 쓰지 않습니다. 편집으로 암시적 문단 둘이 나란히 놓이면(Enter로 나눔) 둘 다 보통 문단으로 바꿉니다(글이 붙어 버리지 않게) |
| 코드 블록이 항상 `<pre><code>`로 나옴 | `pre` 노드에 `code` 유무와 `code`의 속성을 기억해 원래 형태로 씁니다 |
| `TrailingNode`가 문서 끝에 빈 문단을 자동으로 붙임 | 끕니다(`trailingNode: false`). 켜 두면 열기만 해도 내용이 바뀝니다 |
| Link가 `target`, `rel`을 붙이고 누르면 엶 | `openOnClick: false`, 자동 링크 끔. 저장은 `xattrs`로만 하므로 붙인 속성이 파일에 들어가지 않습니다 |
| `div`, `section`, `article`, `aside`, `header`, `footer`, `figure`, `figcaption`을 모름 | `container` 노드 하나(속성 `tag`, 내용 `block*`)로 받습니다. 서식 도구로 만들 수는 없습니다 |
| `span`, `sup`, `sub`, `small`을 모름 | 마크로 추가합니다. `span`은 자기 자신과 겹칠 수 있게 둡니다 |
| `img`를 모름 | 인라인 원자 노드를 직접 정의합니다(새 의존성 없음). 화면에는 Blob URL로 보이고 파일에는 원래 `src`가 남습니다 |
| 붙여넣은 HTML의 `class` 등이 `xattrs`로 들어옴 | 붙여넣기는 DOMPurify로 편집 등급 요소만, 속성 없이 남긴 뒤 넣습니다. Word 붙여넣기의 정리 규칙은 TASK-06 |

파싱은 `DOMParser`(`application/xhtml+xml`)로 만든 XML DOM을 ProseMirror의 `DOMParser`에 넘기고, 스키마는 `@tiptap/core`의 `getSchema`로 확장 목록에서 얻습니다. 화면에 편집기를 띄우지 않고도 왕복 검사를 할 수 있습니다.

#### 7.3 지원 표와 실현 가능성 판단

지원 표는 `shared/rich-support.ts`에 데이터로 둡니다(요소별 등급, 허용 속성. 속성은 정확한 이름과 `data-`, `aria-` 같은 앞부분 일치를 함께 지원). 내용은 확정된 F-23 표(D-13)를 그대로 옮긴 것이고, 표본 결과로 등급을 옮기게 되면 이 표만 고칩니다.

| F-23의 항목 | 판단 | 조건·제약 |
| --- | --- | --- |
| 편집 등급 전체 (`p`, `h1`~`h6`, `ul`/`ol`/`li`, `blockquote`, `hr`, `br`, `strong`/`b`, `em`/`i`, `u`, `s`, `code`, `pre`, `a`) | 가능 | 7.2의 보완이 전제. `pre` 안에 인라인 요소가 있거나, `code`와 다른 서식이 겹치거나, `li`가 글 없이 블록으로 시작하면 왕복 검사에서 걸려 차단됨 |
| 보존 등급의 묶음 요소 (`div`, `section`, `article`, `aside`, `header`, `footer`, `figure`, `figcaption`) | 가능 | 글과 블록이 섞인 묶음도 암시적 문단으로 처리. 빈 묶음 요소 안에는 커서를 둘 수 없음 |
| 보존 등급의 `img` | 가능 | 지울 수는 있음(사용자의 편집). 바꾸기는 TASK-07 |
| 보존 등급의 인라인 (`span`, `sup`, `sub`, `small`)과 링크(`a`. 2026-12-11부터 편집 등급) | **부분 가능** | ProseMirror의 마크는 글자마다 "순서 없는 집합"이라 중첩 순서를 스키마 순서로 다시 정합니다. 원문의 중첩 순서가 스키마 순서와 같으면 보존되고(구현: 링크가 가장 바깥, 그다음 `span`·`small`·`sup`·`sub`, 그 안에 서식 요소), 다르면(`<em><span>…</span></em>`처럼 서식이 `span`을 감싼 경우 등) 왕복 검사에서 걸려 **그 파일이 차단**됩니다. 속성이 같은 이웃 요소 둘(`<span class="a">가</span><span class="a">나</span>`)도 하나로 합쳐져 차단됩니다 |
| 보존하는 속성 | 가능 | `xattrs`로 순서까지 보존 |
| `style`, `data-*`, `role`, `aria-*` 속성 (D-13으로 보존 확정) | 가능 | `xattrs`에 다른 보존 속성과 같이 담습니다(AC-04-31). `style` 값이 공백의 뜻이나 표시 방식을 바꾸면 7.5의 검사에 걸려 그 파일은 차단됩니다(AC-04-29) |
| 위에 없는 속성 (`on*` 이벤트 속성, 다른 이름공간 접두사가 붙은 속성, `xmlns` 등) | 차단 | 지원 표에 없으므로 7.4의 3단계에서 걸립니다(AC-04-12) |
| 본문 밖 (XML 선언, DOCTYPE, `html` 속성, `head`) | 가능 | 2.6의 자르기로 바이트 그대로 |
| 본문 안의 주석·CDATA·처리 지시문 (AC-04-13) | **차단** (D-13) | ProseMirror 파서가 버립니다. 보존하려면 전용 노드가 필요해 1단계 범위를 넘습니다 |

**주석 달기(TASK-03, 2026-12-11 사용자 결정).** 주석은 본문의 단어와 주석 페이지의 항목이 서로를 가리키는 양방향 링크입니다(본문 `<a href="caption.xhtml#b01" id="a01">`, 주석 `<p><a href="part1.xhtml#a01" id="b01">단어</a>: 설명</p>`). `lib/notes.ts`가 XML 토큰으로 읽고 글자 위치로 끼워 넣어, 주석 페이지의 나머지는 그대로 둡니다.
- 주석 페이지: 책 설정에서 고른 것(`project.json`의 `notesPage`), 없으면 다른 본문 페이지의 `#위치` 링크가 가장 많이 가리키고 자신도 본문 위치를 되가리키는 페이지. 그것도 없으면 주석 달기를 처음 쓸 때 `caption.xhtml`(제목 "주석")을 읽기 순서 끝에 새로 만듭니다.
- 모양: 이미 있는 첫 항목에서 번호 접두어·자릿수(`a01`/`b01`), 단어 뒤 구분 기호(`: `), `epub:type`(`noteref`·`footnote`) 사용 여부를 읽습니다. 항목이 없으면 `a`/`b`, 두 자리, `: `, `epub:type` 없음.
- 번호는 두 접두어로 쓰인 가장 큰 번호 다음이고 기존 번호는 바꾸지 않습니다. 항목은 되가리키는 본문 위치의 읽기 순서(페이지 순서, 페이지 안의 위치)에 맞는 자리에 넣습니다.
- 코드 편집: 입력 중 자동으로 만들지 않습니다(덜 쓴 id로 잘못된 항목이 생기므로). 문법 검사와 함께 0.5초 뒤 주석 페이지에 없는 `#위치`를 가리키는 링크에 경고 밑줄을 긋고, 전구(Ctrl+.)의 "주석 페이지에 항목 만들기"로 만듭니다(설명은 빈칸). 링크에 `id`가 없으면 되돌아오는 링크를 만들 수 없어 안내만 합니다.
- 주석 정리(도구 메뉴): 책 전체에서 항목이 없는 링크(기본 선택, 만들기)와 되가리키는 본문 위치가 사라진 항목(사용자가 골라 지우기)을 보여 줍니다.

**링크 편집과 속성 달기(TASK-03, 2026-12-11).** 링크 버튼과 Ctrl+K(편집기의 키 처리로 받음)로 대화상자를 엽니다. 주소는 http, https, mailto와 스킴 없는 상대 경로만 받습니다. 책 안의 페이지를 고르면 그 파일의 `<body>`에서 `id`가 붙은 요소를 "위치"로 보여 줍니다(`lib/xhtml/anchors.ts`). 링크와 "속성 달기"는 `id`, `class`, `epub:type`을 같은 방식으로 씁니다: `xattrs`에서 그 값만 그 자리에서 바꾸고, 없던 값은 끝에 더하고, 빈 값은 지웁니다(`lib/xhtml/attrs.ts`). 새 링크는 `href`를 먼저 씁니다. 속성 달기는 글을 골랐으면 `span` 마크, 커서만 있으면 그 블록 노드에 달고, 암시적 문단에 달면 `<p>`로 씁니다(`lib/xhtml/element-attrs.ts`). 남는 속성이 없는 `span`은 풉니다. `id`는 XML 이름 규칙과 페이지 안의 중복을 검사합니다. 커서가 링크나 `span`의 바로 앞뒤에 닿아 있어도 그것으로 봅니다.

**종합 판단:** F-23의 표는 그대로 실현할 수 있되, 보존 등급의 인라인 요소는 "중첩 순서가 맞을 때만"이라는 조건이 붙습니다. 이 조건 때문에 남이 만든 EPUB에서 차단되는 파일이 얼마나 되는지는 표본 없이는 알 수 없습니다. 그래서 개발 순서의 첫 단위를 표본 검증(AC-04-26)으로 둡니다(10절). 인라인 중첩으로 인한 차단이 많으면 2차 보완(마크에 원문의 중첩 깊이를 기억시켜 직렬화기가 그 순서로 쓰기)을 넣습니다. 이 보완은 스키마 구조를 바꾸지 않고 추가할 수 있습니다. 이 판단은 코드와 라이브러리의 타입 정의를 읽고 내린 것이며 편집기를 실행해 확인하지 않았습니다.

#### 7.4 판별 (F-21, A-15)

`checkRichEditable(text, path, readCss)`(`lib/xhtml/check.ts`)가 `{ ok: true, doc, parts, baseline }` 또는 `{ ok: false, reasons: Reason[] }`를 돌려줍니다. `path`는 본문 파일의 프로젝트 기준 경로이고, 판별은 `head`가 연결한 CSS를 이 경로로 찾아 `readCss(path)`로 편집 중인 지금 내용을 받습니다(코드 편집기에 보이는 줄 번호와 맞추기 위해). 결과는 `lib/xhtml/rich-cache.ts`가 본문과 연결 CSS의 내용별로 기억합니다. 앞 단계가 실패하면 뒤는 하지 않습니다.

```ts
type ReasonCode = "XML_ERROR" | "NO_BODY" | "BLOCKED_ELEMENT" | "BLOCKED_ATTRIBUTE" | "BLOCKED_NODE"
                | "WHITESPACE_CSS" | "ROUNDTRIP_MISMATCH" | "OUTSIDE_SPINE";
type Reason = { code: ReasonCode; line: number | null; column: number | null;
                name?: string; path?: string; detail?: string };
```

`line`과 `column`은 1부터 세며 `column`은 UTF-16 단위입니다(Monaco와 같음). `path`가 없으면 판별한 본문 파일의 문서 전체 문자열(`text`)에서의 위치이고, `path`가 있으면 그 파일에서의 위치입니다. 위치를 알 수 없으면 둘 다 `null`입니다. `name`·`path`·`detail`의 뜻은 코드마다 아래로 정해져 있고 표에 없는 칸은 넣지 않습니다. 화면은 이 값으로 문구를 고릅니다.

| 코드 | `name` | `detail` | `path` | 위치 |
| --- | --- | --- | --- | --- |
| `XML_ERROR` | | 파서의 설명(영어 원문) | | 오류 위치. 뽑지 못하면 `null`(R-11) |
| `NO_BODY` | | | | `null` |
| `BLOCKED_ELEMENT` | 요소 이름(파일에 적힌 그대로, 접두사 포함) | | | 처음 나오는 여는 태그 |
| `BLOCKED_ATTRIBUTE` | 속성 이름(적힌 그대로) | | | 그 속성이 붙은 여는 태그 |
| `BLOCKED_NODE` | `comment`(주석) / `cdata`(CDATA 구간) / `pi`(처리 지시문) | | | 그 토큰의 시작 |
| `WHITESPACE_CSS` | 걸린 CSS 속성: `white-space` / `display` | 규칙이 있는 곳: `LINKED_CSS`(연결된 CSS 파일) / `HEAD_STYLE`(`head`의 `style`) / `STYLE_ATTR`(요소의 `style` 속성) | `LINKED_CSS`일 때만 그 CSS 파일의 프로젝트 기준 경로 | `LINKED_CSS`는 그 CSS 파일 안의 규칙 위치, `HEAD_STYLE`은 본문 파일 안의 규칙 위치(찾지 못하면 그 `<style>` 태그), `STYLE_ATTR`은 그 요소의 여는 태그. 규칙 위치를 찾는 방법과 한계는 7.5 |
| `ROUNDTRIP_MISMATCH` | | 인라인 중첩이 원인이면 `INLINE_NESTING`, 아니면 없음 | | 처음 다른 요소 |
| `OUTSIDE_SPINE` | | | | `null`. 읽기 순서 밖의 XHTML(목차 문서 등, AC-14-29). 판별 단계를 거치지 않고 바로 이 이유 |

| # | 단계 | 걸리면 | AC |
| --- | --- | --- | --- |
| 1 | XML로 읽기(`DOMParser`, `application/xhtml+xml`). `parsererror`가 있으면 줄·열과 설명을 뽑음 | `XML_ERROR` | 04-19, 20, 22 |
| 2 | `body` 경계 찾기(2.6) | `NO_BODY` | |
| 3 | 지원 표 대조. 스캐너의 토큰을 따라가며 요소 이름과 속성 이름을 표와 비교. `style`, `role`, `data-*`, `aria-*`는 표에 있어 통과하고, `on*` 속성·접두사 붙은 이름·`xmlns` 속성은 표에 없으므로 차단. 토큰에 위치가 있어 "처음 나오는 위치"를 알림. 주석·CDATA·처리 지시문도 여기서 걸림 | `BLOCKED_ELEMENT`, `BLOCKED_ATTRIBUTE`, `BLOCKED_NODE` | 04-11~13 |
| 4 | 공백 민감 CSS 검사(7.5): 연결된 CSS 파일, `head`의 `style`, 요소의 `style` 속성 | `WHITESPACE_CSS` (걸린 규칙 또는 요소의 위치) | 04-29 |
| 5 | 왕복 검사: 암시적 문단 처리 → 스키마로 파싱 → 직렬화 → 원문 `bodyInner`와 **트리 비교**(요소 이름, 속성 목록과 순서, 글자. 공백은 연속한 공백·줄바꿈을 하나로 보고 블록 경계의 공백은 무시, `pre` 안은 그대로 비교) | `ROUNDTRIP_MISMATCH` (처음 다른 요소의 위치. 인라인 중첩이 원인이면 그 사실을 이유에 적음) | 04-01~03, 04-30, 04-31 |

판별하는 때:

| 때 | 하는 일 |
| --- | --- |
| 책을 연 직후 | 본문 파일을 한가할 때 하나씩 판별해 책 탐색기에 표시(AC-14-14, AC-04-17). 결과는 내용 해시로 기억 |
| 본문 파일을 열 때 | 아직 판별 전이면 바로 판별. 통과하면 일반 편집, 아니면 코드 편집으로 엶(AC-04-11, 22) |
| 코드 편집에서 내용이 바뀐 뒤 | 500ms 뒤 1~3단계를 다시 해 오류 표시(Monaco 마커)와 전환 버튼 상태를 갱신(AC-04-15, 19) |
| 일반 편집으로 바꾸려 할 때 | 지금 내용으로 1~5단계 전부. 저장 여부와 무관(AC-04-15) |

코드 편집 전용인 파일에서 일반 편집 명령은 내용을 건드리지 않고 이유만 알립니다(AC-04-14). XML 오류 설명은 Chromium 파서의 영어 문장이고 첫 오류 하나만 나옵니다(R-11).

#### 7.5 줄 정렬과 공백의 뜻이 바뀌는 CSS (D-08, A-16)

줄 정렬(`format-html.ts` → `lib/xhtml/format-xhtml.ts`)이 쓰이는 곳은 둘뿐입니다: 일반 편집을 거쳐 새로 쓴 `bodyInner`, 그리고 코드 편집에서 사용자가 실행한 "문서 정렬" 명령(Monaco의 정렬 명령을 이 함수로 연결하고 Monaco 자체 HTML 정렬은 끕니다). 파일을 열 때는 정렬하지 않습니다. 정렬 대상은 `bodyInner`뿐이어서 XML 선언·DOCTYPE·`head`는 정렬기를 지나지 않습니다.

지금 포매터를 XHTML에 맞게 고칠 점(AC-04-27):

| 입력 | 지금 | 고칠 방향 |
| --- | --- | --- |
| 자체 닫힘 `<script/>`, `<style/>`, `<pre/>`, `<textarea/>` | 원문 보존 처리가 먼저라 다음 닫는 태그나 문서 끝까지 한 줄로 삼킴 | `/>`로 끝나는지 먼저 확인해 태그 하나로 처리 |
| 문단 가운데의 CDATA·처리 지시문 | 별도 줄로 떼어 앞뒤 글 사이에 공백이 생김 | 주석과 같이 글의 일부로 둠 |
| `<hr>`, `<meta>` 등을 닫지 않는 요소로 가정 | HTML 규칙 | XML 규칙만 씀: `/>`로 끝나면 빈 요소, 아니면 닫는 태그가 있음. 정렬은 XML로 올바른 문서에만 실행 |
| 태그 이름을 소문자로 바꿔 비교 | 대소문자 무시 | XML은 대소문자를 구분하므로 그대로 비교. 접두사 붙은 요소는 인라인으로 취급해 건드리지 않음 |
| 공백 보존 요소 | `pre`, `script`, `style`, `textarea` | 여기에 `xml:space="preserve"`가 붙은 요소 추가 |
| 줄 끝 | 항상 `\n` | 파일의 줄 끝을 따름 |

정렬기가 지킬 약속: 블록 태그 사이와 블록의 양 끝에서만 공백을 넣거나 뺍니다. 글 안의 공백과 줄바꿈, 태그, 속성은 바꾸지 않습니다. 두 번 돌려도 결과가 같습니다.

**A-16 확인 결과: 영향이 있습니다.** CSS가 `white-space: pre`·`pre-wrap`·`pre-line`·`break-spaces`를 주거나 블록 요소를 `display: inline`류로 바꾸면, 정렬기가 넣은 줄바꿈·들여쓰기와 일반 편집의 공백 합치기가 화면의 글을 바꿉니다. 처리:

- 판별 4단계에서, 그 본문 파일의 `head`가 연결한 프로젝트 안의 CSS와 `head`의 `<style>`을 `CSSStyleSheet.replaceSync`로 읽습니다(문서에 붙이지 않음. `@import`는 무시됨). 규칙을 훑어 `white-space`가 위 값이거나 `display`가 `inline`으로 시작하는 규칙의 선택자를 본문 DOM에 `querySelector`로 대 봅니다. `pre` 외의 요소(공백) 또는 정렬기의 블록 목록에 든 요소(표시)가 걸리면 그 파일은 코드 편집 전용이고 "문서 정렬"도 막습니다.
- 요소의 `style` 속성도 같은 기준으로 봅니다. 본문의 `style` 속성 값마다, 문서에 붙이지 않은 임시 요소의 `style.cssText`에 넣어 브라우저가 해석한 `white-space`와 `display` 값을 읽습니다(문자열을 직접 뜯어보지 않음). `pre`가 아닌 요소의 `white-space`가 위 값이거나, 정렬기의 블록 목록에 든 요소의 `display`가 `inline`으로 시작하면 그 파일은 코드 편집 전용입니다. 그 밖의 `style`(색, 여백, 글꼴 등)은 걸리지 않고 7.2대로 보존됩니다(AC-04-31).
- `pre` 요소 자체와 `pre`에만 걸리는 규칙은 해당하지 않습니다.
- 선택자를 해석하지 못하면(리더 전용 문법 등) 안전한 쪽으로 차단합니다.
- **걸린 규칙의 위치(7.4의 `WHITESPACE_CSS`):** `CSSStyleSheet`의 규칙 객체는 원문에서의 위치를 알려 주지 않습니다. 그래서 차단 여부는 위와 같이 브라우저가 읽은 규칙으로 정하고, 위치만 원문에서 따로 찾습니다. 주석과 문자열을 구분하는 작은 스캐너로 CSS 원문의 선언 블록을 차례로 훑어, 걸린 속성(`white-space` 또는 `display`)의 선언이 들어 있고 선택자가 걸린 규칙의 `selectorText`와 같은(공백 차이는 무시) 첫 블록의 선택자 시작 위치를 `line`·`column`으로 답합니다. 찾지 못하면(브라우저가 선택자 표기를 바꿔 준 경우 등) `line`·`column`은 `null`이고 `path`와 `detail`만 답합니다. 화면은 이때 파일 이름까지만 알립니다(R-17). 새 의존성은 없습니다.
- 이 처리의 수용 기준은 AC-04-29입니다.

#### 7.6 왕복에서 바이트가 바뀌지 않게 하는 방법

| 상황 | 방법 | AC |
| --- | --- | --- |
| 열기만 함 | `text`를 디스크에서 읽은 그대로 두고, 편집기에 넣을 때 `emitUpdate: false`. 편집기가 스스로 고치는 확장(`TrailingNode`)은 끔 | 04-07 |
| 일반 ↔ 코드 전환 | 일반 편집에 들어갈 때 기준값 `R0 = 정렬(직렬화(파싱한 문서))`을 기억. 편집기 갱신마다(150ms 모음) `R = 정렬(직렬화(현재 문서))`를 구해, `R === R0`이면 `text`를 들어올 때의 문자열로 **되돌리고**, 다르면 `text = prefix + 줄 끝 + R + 줄 끝 + suffix`. 편집하지 않았으면 몇 번을 오가도 `text`가 같음 | 04-05 |
| 글자를 쳤다가 지움 | 위와 같은 비교로 원래 문자열로 돌아가 미저장 표시가 사라짐 | |
| 일반 편집으로 고침 | `prefix`, `suffix`는 그대로, `bodyInner`만 교체. 교체한 내용의 들여쓰기는 `<body>` 줄의 들여쓰기 + 2칸에서 시작 | 04-01, 04 |
| 코드 편집으로 고침 | Monaco의 내용이 곧 `text`. 저장하면 그대로 씀 | 04-23 |
| 한글 조합 중 Ctrl+S·모드 전환 | 편집기가 조합 중(`view.composing`)이면 명령을 `compositionend` 뒤로 미룸. 그 뒤 대기 중인 반영을 비우고 실행 | 04-10 `[사용자 확인]` |

미저장 판단은 `text !== savedText`(문자열 그대로 비교)입니다. 코드 편집에서 사용자가 직접 바꾼 줄 나눔은 미저장 변경입니다. 이 점은 AC-04-28의 문구와 다릅니다(11.2).

#### 7.7 DOMPurify가 보존에 주는 영향

- DOMPurify는 내용을 바꾸는 단계입니다. 기본 설정은 모르는 요소와 `epub:type` 같은 이름공간 속성을 지울 수 있습니다(확인 필요). 그래서 **DOMPurify의 결과는 화면에 그리는 데만 쓰고 `text`나 저장 경로에 넣지 않습니다.**
- 쓰는 곳은 둘입니다. ① 미리보기: `bodyInner`를 `PARSER_MEDIA_TYPE: "application/xhtml+xml"`로 정리하고 `style`, `link`, `base`, `form`, `iframe`, `object`, `embed`, `audio`, `video`, `source`와 `style`·`srcset` 속성을 금지 목록에 넣습니다. ② 일반 편집의 붙여넣기(7.2).
- 새 책 제목에서 태그를 떼는 지금의 용도는 없앱니다. 제목은 글로만 다루고 XHTML에 넣을 때 직렬화기가 이스케이프합니다.

#### 7.8 코드 편집과 CSS

- 본문 파일은 Monaco의 `html` 언어로 문서 전체를 엽니다(`head` 포함). XML 문법 오류는 7.4의 1단계 결과를 `monaco.editor.setModelMarkers`로 표시합니다(AC-04-19). 새 의존성은 없습니다.
- CSS 파일은 코드 편집으로만 열고(AC-04-24), 문법 오류는 Monaco에 이미 번들된 CSS 언어 서비스의 진단을 씁니다(AC-04-25. 확인 필요: 지금 설정에서 진단이 켜져 있는지).
- Monaco는 줄 끝이 섞인 파일을 한 가지로 맞춥니다. 내용 변경 이벤트가 오기 전에는 Monaco의 값을 `text`로 가져오지 않으므로 열기만 한 파일은 바뀌지 않습니다. 고친 파일은 줄 끝이 한 가지로 통일되어 저장됩니다.

### 8. 브라우저 UI 모드 (A-07)

- renderer는 저장을 `ProjectStore` 인터페이스로만 씁니다. 이 인터페이스는 4.3의 채널과 같은 이름·입출력을 가진 함수 묶음입니다(`window.desktop`의 타입과 동일).
- 4.3의 이벤트 2개는 **구독 함수**로 이 인터페이스에 들어갑니다. 모두 듣는 함수를 받아 구독을 끊는 함수를 돌려줍니다. preload도 이벤트마다 이름 붙은 구독 함수 하나씩만 노출하고 채널 이름을 받는 범용 `on(channel)`은 두지 않습니다(1절의 preload 규칙).

  ```ts
  onCloseRequested(listener: () => void): () => void;                           // app:close-requested
  onEpubProgress(listener: (progress: EpubProgress) => void): () => void;       // epub:progress의 { phase, done, total }
  readonly kind: "electron" | "browser";                                        // 브라우저가 가져가는 단축키를 뺄지 등 실행 환경 구분
  ```

  | 구독 함수 | `ElectronStore` | `BrowserStore` |
  | --- | --- | --- |
  | `onCloseRequested` | main이 창 닫기를 막고 보낸 요청을 전달 | 부르지 않음. `app:setDirty`로 받은 값이 `true`면 `beforeunload`에서 브라우저의 기본 확인을 띄움(앱 화면의 질문은 띄울 수 없음) |
  | `onEpubProgress` | main의 진행 이벤트를 전달 | `core`의 진행 콜백을 그대로 전달 |
- `ElectronStore`: `window.desktop`을 그대로 부릅니다.
- `BrowserStore`(`pnpm run dev:web`): **같은 `core` 코드**를 renderer 번들 안에서 `FsPort`의 IndexedDB 구현 위에 돌립니다. 가상 폴더는 새 데이터베이스 `epub-studio-web`에 둡니다(프로토타입의 `epub-studio-local`은 건드리지 않음). 대화상자 대체: 폴더 선택은 가상 폴더 목록을 보여 주는 앱 내 대화상자("브라우저 개발 모드" 표시), `.epub`·이미지 선택은 `<input type="file">`, 창 닫기 보호는 `beforeunload`. 한 프로필에서 한 창만 쓰는 잠금(`navigator.locks`)은 유지합니다.
- 번들 조건: `core`와 `shared`는 `node:` 모듈을 import하지 않습니다. xmlbuilder2와 fflate가 브라우저 번들에서 동작하는지는 확인 필요입니다(R-07).

검증 범위:

| 층 | 실행 | 확인할 수 있는 것 |
| --- | --- | --- |
| ① Node 모듈 테스트 (`tests/`에서 브라우저 없이. 지금의 `workspace-store.spec.ts` 방식) | Linux 클라우드, Windows | `core` + 실제 파일(`node-fs`): 고치지 않은 파일의 바이트·수정 시각(AC-01-16, 17, AC-14-05, 06, 10), 반쯤 쓰인 파일 없음(쓰기 실패를 주입), 경로 거부(AC-01-23), 열기만으로 쓰지 않음(AC-01-10, 14), 형식 버전(AC-01-13), 위험한 ZIP(AC-14-16~22), 만들다 만 폴더 정리(AC-01-06, AC-14-24, 25), 프로토타입 파일 보존(AC-01-42), 3.5의 Windows 이름 규칙(순수 함수) |
| ② 브라우저 화면 테스트 (Playwright) | Linux 클라우드, Windows | 화면 흐름 전부: 시작 화면, 새 책, 저장과 미저장 표시, 미저장 질문, 최근 프로젝트, 새로고침 뒤 복구 제안, 책별 휴지통, 표본 `.epub` 열기와 거부 안내, 진행·취소, 일반/코드 전환과 왕복, 차단 이유, 문법 오류 표시. XHTML 모듈(분리·판별·직렬화·정렬)은 DOM이 필요해 이 층에서 검증 |
| ③ Windows Electron | Windows에서 사람 또는 추후 자동화 | 네이티브 대화상자와 취소, 창 닫기·종료 질문, 다른 프로그램이 잠근 파일(AC-01-18), 강제 종료 뒤 복구(AC-01-34), 한글·공백 경로(C-04), 실제 NTFS의 대소문자·예약 이름·긴 경로·정션, 한글 입력기(AC-04-10), 백신이 켜진 상태의 폴더 이름 바꾸기, OneDrive 폴더, preload 노출 범위 |

②가 통과해도 ③을 대신하지 않습니다(C-06). ②는 `core`를 지나므로 OPF 처리와 EPUB 열기의 논리 오류는 잡지만, `node-fs`와 IPC·preload·대화상자는 지나지 않습니다.

### 9. 기존 데이터 (AC-01-42)

- 새 버전은 `<userData>/local-workspace/workspace-v1.json`과 브라우저의 IndexedDB `epub-studio-local`을 **읽지도 쓰지도 지우지도 않습니다.** 새 저장소는 이름이 다릅니다(`app-state.json`, `recovery/`, `epub-studio-web`). `workspace:load`·`workspace:save` 채널과 `src/main/workspace-store.ts`, `lib/workspace-storage.ts`, `lib/useWorkspace.ts`는 없앱니다.
- 프로토타입으로 써 둔 작업을 프로젝트로 옮겨 주는 안내는 U-05가 정해질 때까지 만들지 않습니다. 나중에 만들 경우를 위해 형식 정의(`src/shared/workspace.ts`)는 남깁니다. 옮기기는 그 파일을 읽기만 하고 `project:create`와 같은 경로로 새 프로젝트를 만드는 방식이 됩니다.
- 보관 파일과 그 휴지통에 있는 텍스트 파일(.txt) 항목: 텍스트 파일 종류를 없애도 보관 파일 안에 그대로 남습니다. 옮기기 기능을 만들게 되면 텍스트 파일 항목은 버리지 않고 사용자가 고른 위치에 일반 파일로 꺼내 주는 것을 기본으로 합니다(가정. U-05와 함께 결정).
- 기존 테스트 `persistence.spec.ts`, `workspace-store.spec.ts`, `resources.spec.ts`의 텍스트 파일 부분, `trash.spec.ts`의 다른 책 복원 부분은 결정에 따라 바뀌는 동작이므로 함께 고칩니다(C-07).

### 10. 개발 순서 제안

각 단위는 따로 구현·검증할 수 있습니다. 괄호는 그 단위가 만족시킬 수용 기준입니다.

| 순서 | 단위 | 내용 | 수용 기준 |
| --- | --- | --- | --- |
| 0 | XHTML 표본 검증 (먼저 시작) | `xml-scan`, 분리, 판별, 스키마 보완, 직렬화기의 시험판을 테스트 페이지에서 돌려 표본별 결과 표를 냄. F-23 조정 여부를 여기서 판단 | AC-04-26 (1차) |
| 1 | 공통 기반 | `shared/paths`, `shared/ipc`(스키마·오류 코드), `project.json`·`app-state.json` 스키마, `xml-scan` | AC-01-23·AC-14-19·20의 규칙 부분 |
| 2 | 파일 계층 | `FsPort`, `node-fs`(경로 검증, 안전한 교체), 메모리 구현. Node 테스트 | AC-01-16~18의 파일 부분 |
| 3 | 프로젝트 열기·만들기 (`core`) | container·OPF 읽기, 새 책 틀, 폴더 이름, 임시 폴더 → 확정 | AC-01-02~04, 06, 07, 09~14 |
| 4 | renderer 작업 상태 교체 | 아래 "App.tsx에서 저장 계층 떼어 내기" | AC-01-31, 32, 22 |
| 5 | Electron 연결 | main 세션·대화상자·IPC 처리기, preload, 메뉴에 프로젝트 열기·EPUB 열기 | AC-01-01, 05, 08 |
| 6 | 저장 | `project:save`, OPF 부분 수정, 미저장 표시, 책 정보, 새 파일 | AC-01-15~17, 19, 20, 18(일부), 46, 49 |
| 7 | 미저장 변경 보호 | 질문 대화상자, 창 닫기 연동 | AC-01-24~26 |
| 8 | 최근 프로젝트와 시작 화면, 문구 정리 | `app-state`, 시작 화면, "(데모)" 문구 제거, 텍스트 파일 종류 삭제 | AC-01-27~30, 33, 43~45 |
| 9 | 복구본 | 5.4 | AC-01-34~37, 48 |
| 10 | 이미지 추가와 휴지통 | 이미지 선택·보관·Blob URL 표시, 휴지통 세 조작 | AC-01-21, 38~41, 47 |
| 11 | EPUB 열기 | `zip-read`, 검사, 풀기, 진행·취소, DRM 판단 | AC-14-01~13, 16~28, 30 |
| 12 | 코드 편집 | 문서 전체 열기, XML 오류 표시, CSS, 줄 정렬기 수정과 "문서 정렬" | AC-04-19, 21~25, 27, AC-14-29 |
| 13 | 판별과 차단 | `checkRichEditable`, 탐색기·탭 표시, 전환 제어, 공백 CSS 검사(연결 CSS, `head`의 `style`, `style` 속성) | AC-04-11~18, 20, 29, 30, AC-14-14 |
| 14 | 일반 편집 보존 | 스키마 보완, 직렬화기, 왕복 유지, 미리보기 정리 | AC-04-01~10, 28, 31, AC-14-15 |
| 15 | 마무리 | 표본 표 최종본, Windows 확인, README 현재 구현 범위 갱신 | AC-04-26, C-06 |

단위 0은 1~3과 함께 진행하고, 결과에 따라 13·14의 범위를 조정합니다.

**App.tsx에서 저장 계층 떼어 내기(단위 4)의 순서.** 한 번에 한 단계씩, 단계마다 기존 화면 테스트를 돌립니다.

1. `ProjectStore` 인터페이스와 `BrowserStore`를 먼저 만듭니다. 화면은 아직 건드리지 않습니다.
2. `useProject` 훅을 만들어 App.tsx의 `useWorkspace` 사용을 대체합니다. 이때 자료 모양이 바뀝니다: 식별자가 `id`에서 `path`로, `saved`가 `savedText`로, 이미지가 base64 `text`에서 "항목 + 필요할 때 읽는 Blob URL"로, 텍스트 종류 삭제, 휴지통의 `originBookId` 삭제. 훑어야 할 곳은 `docs`·`trash`·`order`·`structureDirty`를 쓰는 함수들(`addDocument`, `importImages`, `deleteDocument`, `restoreDocument`, `purgeTrash`, `newBook`)입니다. 이 함수들을 App.tsx에서 훅으로 옮깁니다.
3. "열린 책 없음" 상태를 넣습니다. 지금 App.tsx는 문서가 항상 있다고 가정하고 샘플 책으로 시작합니다. `project === null`일 때 시작 화면만 그리도록 바꾸고 `initialDocs`와 샘플 책을 없앱니다.
4. 편집기 연결을 바꿉니다: Tiptap의 `onUpdate`(매 입력마다 전체 정렬)와 Monaco를 여는 효과(열 때 정렬하고 저장본까지 바꿈)를 `lib/xhtml`과 7.6의 방식으로 교체합니다. 이 단계에서는 스키마 보완 없이 "판별에 걸리면 코드 편집" 까지만 넣어도 됩니다(단위 13, 14에서 완성).
5. `main.tsx`의 시작 흐름(보관 파일 읽기)을 `app:getState` → 마지막 책 열기로 바꾸고, 옛 모듈을 지웁니다.
6. 화면 조각과 명령 계층 나누기는 13절을 따릅니다(사용자 채택 2026-12-08, D-17. 승인1 때의 "여유가 있으면 나눈다. 필수는 아니다"를 대신합니다). 옮기기 전에 빠져 있던 테스트 둘(끌어서 크기 조절, Ctrl+S·Ctrl+J)을 먼저 더합니다(AC-01-54). 화면 조각(13.5의 조각 1~7)은 단위 1~3과 함께 진행해 이 목록의 1단계보다 먼저 끝내고, 2단계에서 옮기는 함수는 `useProject`(책의 내용)와 `state/useItemActions`(탭 이동·안내 문구)로 나누며, 이 6단계에서는 명령 분배를 `commands/`로 옮겨 App.tsx를 조립만 하는 파일(목표 150줄, 상한 200줄. AC-01-53)로 만든 뒤 단위 5로 갑니다(13.5의 조각 8). 상태 관리 방식(13.3)은 미정이며(U-16) 정해지기 전에는 그 방식과 무관한 조각부터 진행합니다.

### 11. 위험과 미해결

#### 11.1 위험

| 번호 | 위험 | 영향 | 대응 |
| --- | --- | --- | --- |
| R-01 | 보존 등급 인라인 요소의 중첩 순서 제약(7.3) | 남이 만든 EPUB의 본문 다수가 코드 편집 전용이 될 수 있음 | 단위 0의 표본 결과로 판단. 2차 보완안 있음 |
| R-02 | 7.2의 보완이 편집 동작(목록 나누기, 암시적 문단 등)에서 예상과 다르게 움직일 수 있음. 실행해 확인하지 않음 | 일반 편집 범위 축소 | 왕복 검사가 손실 대신 차단으로 떨어뜨림. 단위 0에서 확인 |
| R-03 | 앱 밖에서 파일이 바뀐 것을 저장 때 알지 못하고 덮어씀 | 외부 편집 손실 | TASK-05 범위. `baseHash`를 이미 주고받으므로 인터페이스 변경 없이 추가 가능. 그때까지 README에 한계로 적을 것 |
| R-04 | 안전한 교체의 보장 범위. NTFS의 같은 볼륨 이름 바꾸기에 의존하며 전원 차단 시 보장, 네트워크 드라이브·exFAT에서의 동작은 확인하지 않음 | 드문 경우 파일 손상 | 복구본이 별도 위치에 있음. Windows에서 확인 항목 |
| R-05 | 경로 검사와 실제 쓰기 사이에 폴더가 링크로 바뀌는 경우(검사 시점과 사용 시점의 차이) | 폴더 밖 쓰기 | 같은 PC의 다른 프로그램이 의도적으로 해야 가능. 1단계는 수용하고 보안 단계에서 판단 |
| R-06 | 큰 항목의 압축 해제 중 main이 멈춤. 1 GiB 파일을 메모리로 읽음 | 큰 EPUB에서 수 초간 무응답 | 측정 후 필요하면 Electron `utilityProcess`로 옮김(인터페이스는 그대로) |
| R-07 | xmlbuilder2의 동작을 확인하지 않음: 브라우저 번들 가능 여부, 오류 보고 형태, DOCTYPE·엔티티 처리 | 브라우저 UI 모드 구성, XML 공격 방어 | `<!ENTITY` 사전 차단(6.2). 번들이 안 되면 브라우저 모드에서만 `DOMParser`로 읽는 구현을 둠 |
| R-08 | 복구본 키가 폴더 경로라, 비정상 종료 뒤 폴더를 옮기거나 이름을 바꾸고 열면(같은 PC 안에서도) 복구를 제안하지 않음(복구본은 지워지지 않고 남음) | 드문 경우 미저장 편집을 찾지 못함 | 확정된 동작(D-12, AC-01-48). 이유는 5.4. 남은 복구본을 보여 주는 화면은 TASK-05 |
| R-09 | `project.json`이 깨지면 책을 열 수 없음 | 사용자가 막힘 | "앱 전용 정보 없이 열기" 선택지를 둘지 디자인 명세에서 결정. 책 내용(EPUB 구조)은 온전함 |
| R-10 | 휴지통 조작은 "저장 안 함"으로 되돌려지지 않음(5.5) | 사용자 기대와 다를 수 있음 | 확정된 동작(D-01, AC-01-47). 안내 문구로 알림 |
| R-11 | XML 오류 설명이 영어이고 첫 오류만 나옴. 줄·열은 Chromium 오류 문장에서 뽑아 형식이 바뀌면 위치를 잃음 | 오류 안내 품질 | 위치를 못 뽑으면 설명만 표시 |
| R-12 | 목차(`nav.xhtml`, `toc.ncx`)는 1단계에서 갱신하지 않음. 새 본문 파일은 목차에 없고, 지운 파일을 가리키는 목차 항목이 남음 | 내보낸 책의 목차 불일치 | 확정된 동작(D-15, AC-01-49). TASK-02·09에서 처리(U-12). 1단계는 내보내기가 없어 사용자에게 드러나지 않음 |
| R-13 | UTF-8 표시 없이 CP949로 이름을 적은 옛 한글 EPUB은 열지 않음(6.2의 5) | 일부 한글 EPUB 거부 | 확정된 동작(D-14, AC-14-13) |
| R-14 | ZIP64 형식의 EPUB을 거부 | 일부 도구가 만든 EPUB 거부 | 표본에서 나오면 리더에 추가 |
| R-15 | 성능 수치(100개 파일, 500MB, 10만 자)는 설계로만 맞췄고 측정하지 않음 | | 이미지를 메모리에 올리지 않고 파일 단위로만 쓰는 구조. QA에서 측정(U-14) |
| R-16 | 배포 빌드의 CSP `connect-src`에 개발용 `ws://127.0.0.1:*`가 남아 있음(기존) | 낮음 | 보안 단계 확인 |
| R-17 | `WHITESPACE_CSS`에 걸린 규칙의 줄 위치를 원문에서 찾지 못할 수 있음(7.5. 브라우저가 선택자 표기를 바꿔 주는 경우, 같은 선택자가 여러 번 나오는 경우는 첫 번째를 가리킴). 실행해 확인하지 않음 | 안내가 파일 이름까지만 나오거나 같은 선택자의 다른 블록을 가리킴 | 차단 판단 자체는 영향 없음. 위치가 `null`일 때의 문구를 디자인 명세에 둠 |
| R-18 | 선택 토큰이 실패·취소 뒤에도 main에 남음(4.1. 대화상자를 닫았다는 것을 main에 알리지 않음) | 손상된 renderer가 마지막으로 고른 위치에 새 폴더 만들기를 다시 요청할 수 있음 | 종류마다 최근 하나만 유효하고, 성공 한 번·세션 교체·창 닫기에 폐기. 만들 수 있는 것은 사용자가 직접 고른 폴더 바로 아래의 새 폴더 하나뿐. 보안 단계에서 확인 |
| R-19 | **해결(D-19).** 복구본 키가 폴더 경로라(5.4), 비정상 종료 뒤 그 폴더를 지우고 같은 위치·같은 이름으로 새 책을 만들거나 EPUB을 풀면 옛 책의 복구본이 새 책에 제안될 수 있음 | 다른 책의 편집 내용이 복구로 올라올 수 있음 | `project:create`와 `epub:open`으로 방금 만든 폴더는 그 키에 남은 복구본을 제안하지 않음(`recovery: null`). 남은 옛 복구본은 지우지 않고 둠. 새 책에서 첫 복구본을 쓸 때 같은 키의 옛 복구본을 덮어쓰지 않도록, 옛 복구본이 있으면 먼저 `recovery/` 아래 다른 이름으로 옮겨 보관함(정리는 TASK-05) |

후속 Task를 막지 않는지: TASK-02(순서·이름 변경)는 `spine`과 `displayNames`를 고치고 경로가 바뀌면 `displayNames`의 키를 옮깁니다. TASK-05는 `baseHash`와 5.3의 교체 함수에 붙습니다. TASK-06·07은 이미지 보관(`blobs/`)과 `creates`를 씁니다. TASK-09는 `.epub-studio/`를 뺀 폴더를 그대로 묶으면 되어 "고치지 않은 책을 내보내면 안의 파일이 원본과 같음"이 구조적으로 성립합니다. TASK-10·11은 2.3의 자리를 씁니다. TASK-12는 `file:readText`로 읽습니다. 걸리는 것은 찾지 못했습니다.

#### 11.2 바꾸거나 더해야 할 요구사항·수용 기준 (반영됨, 2026-12-07)

승인1 뒤 기획 BOT이 아래 제안을 모두 [개발 계획](development-tasks.md)과 이 문서의 앞부분에 반영했습니다. 각 행 끝의 "반영됨" 뒤에 반영한 곳을 적었습니다.

| 대상 | 문제 | 제안 |
| --- | --- | --- |
| AC-04-28 | "줄 나눔과 들여쓰기만 다른 두 내용은 미저장 표시에 나타나지 않는다"를 코드 편집에 그대로 적용하면, 사용자가 코드에서 직접 줄을 정리해도 저장되지 않아 AC-04-23("저장한 내용은 코드 편집기에 보이던 내용과 같다")과 부딪칩니다 | "일반 편집을 거치면서 생긴 줄 나눔·들여쓰기 차이는 변경으로 보지 않는다. 코드 편집에서 사용자가 직접 바꾼 것은 변경이다. 변경 내용 목록의 비교(TASK-11)는 줄 나눔 차이를 무시한다"로 나눔. **반영됨**: AC-04-28 |
| TASK-04에 추가 (A-16) | 공백의 뜻을 바꾸는 CSS가 적용된 본문은 줄 정렬과 일반 편집이 화면의 글을 바꿈 | 새 기준: "`white-space`가 `pre` 계열이거나 블록 요소의 `display`를 인라인으로 바꾸는 CSS가 적용된 본문 파일은 코드 편집 전용이고 이유를 알린다. 이 파일에는 줄 정렬을 적용하지 않는다". **반영됨**: AC-04-29(요소의 `style` 속성도 포함) |
| AC-04-13 | 둘 중 하나를 고르게 되어 있음 | "차단"으로 확정(7.3). **반영됨**: AC-04-13, D-13 |
| F-23 보존 등급의 뜻 | "요소와 중첩이 그대로 남고"는 인라인 요소의 중첩 순서에 따라 지킬 수 없는 경우가 있음 | 표에 "인라인 요소의 중첩을 그대로 유지할 수 없는 본문 파일은 차단한다"를 덧붙임. 원칙(D-04)과 같은 방향. **반영됨**: F-23 표, AC-04-30 |
| AC-01-02, AC-01-19, D-02의 "`content.opf`" | 연 EPUB은 이름과 위치가 다름(A-12) | "책 정보 파일(새 책은 `content.opf`)"로 표기. **반영됨**: D-02, AC-01-02, AC-01-19 |
| AC-14-20 | "길이 제한"의 값이 없음 | 프로젝트 폴더를 포함한 전체 경로 247자(3.5). **반영됨**: AC-14-20, D-14(사용자가 값을 확정) |
| AC-14-21 | 한도 값이 없음 | 6.2의 제안값. **반영됨**: AC-14-21, D-14(사용자가 값을 확정) |
| AC-01-41 / D-01 | 휴지통 조작이 저장 없이 디스크를 바꿈 | D-01에 "휴지통 이동·복원·영구 삭제는 바로 반영한다"는 예외를 적음. **반영됨**: D-01, AC-01-47 |
| TASK-01 범위 | U-01 확정으로 텍스트 파일 추가 기능이 없어짐 | F-10 또는 범위에 "텍스트 파일 종류 삭제(추가 메뉴, 탐색기의 '파일' 묶음)"를 넣고 관련 테스트 수정을 명시. **반영됨**: TASK-01 범위, F-28, AC-01-44~46 |

이 문서의 앞부분(화면 구조)에서 사실과 다르거나 결정과 어긋났던 문장(**모두 반영됨**. 앞부분에서 "(1단계)" 표시와 "1단계에서 바뀌는 화면" 절로 고침):

- "편집" 절 4번째 항목 "본문 파일의 HTML은 블록 태그마다 줄을 나눈 형태로 다룹니다. 그래서 코드 편집과 변경 내용에서 처음부터 정렬된 상태로 보입니다": 열 때 정렬하면 AC-04-07(열기만 하면 바이트 동일)과 AC-04-23에 어긋납니다. 이 설계에서는 연 파일을 원문 그대로 보여 주고, 정렬은 일반 편집을 거친 내용과 "문서 정렬" 명령에만 적용합니다.
- "영역별 역할"·"책 탐색기와 항목 관리"·"컴포넌트 규칙"의 텍스트 파일 서술("파일(텍스트 파일)" 폴더, `+` 메뉴의 텍스트 파일, "CSS와 텍스트 파일은 코드 편집으로만"): U-01 확정으로 없어집니다. 책 탐색기에는 대신 "그 밖의 파일"(편집하지 않는 파일, 3.2) 묶음이 필요합니다.
- "영역별 역할"의 시작 화면("새 책 만들기, 최근 프로젝트, DOCX 가져오기"): AC-01-31은 "새 책 만들기, 프로젝트 열기, EPUB 열기, 최근 프로젝트"를 요구합니다.
- "대화상자"의 새 책 만들기("기본 템플릿(빈 책·소설·에세이)", "지금 책의 편집 내용을 버리게 되면 확인"): TASK-01의 새 책은 빈 책 하나이고 저장 위치 선택이 들어가며, 확인은 미저장 질문(저장/저장 안 함/취소)으로 바뀝니다.
- "컴포넌트 규칙"의 `useWorkspace` 행과 화면 테스트 목록의 `persistence`, `workspace-store` 설명: 9절대로 바뀝니다.

#### 11.3 수용 기준 대응

| 구분 | 수용 기준 |
| --- | --- |
| 설계가 다루고 자동 검증 경로(8절의 ①②)가 있는 것 | AC-01-02~07, 09~17, 19~23, 25~33, 35~49 / AC-14-02~12, 14~30 / AC-04-01~09, 11~31 |
| 설계는 다루지만 Windows에서 사용자 확인이 필요한 것 | AC-01-01, 08, 18(잠김), 24(창 닫기·종료), 34 / AC-14-01, 13 / AC-04-10 / C-04, C-06 |
| 설계가 조건부로만 만족시키는 것 | AC-04-19(첫 오류만, 설명은 영어). 승인1 전에 조건부였던 나머지는 수용 기준과 결정에 반영되어 조건이 없어졌습니다: 인라인 중첩(AC-04-30), 주석·CDATA(D-13), 줄 나눔 변경의 뜻(AC-04-28), 직전 약 5초 손실과 폴더 이동 뒤의 복구본(D-12, AC-01-48) |
| 설계가 다루지 않는 것 | 화면 문구와 배치(디자인 명세): 시작 화면, 질문 대화상자, 진행 표시, 차단 안내, 코드 편집 전용 표시(AC-04-17, 18의 모양). 공통 조건 C-01, C-05. 성능 수치의 측정(U-14). 표본 EPUB 자체(U-03) |

#### 11.4 사용자 판단이 필요한 결정 (확정, 2026-12-07)

사용자가 승인1에서 아래를 모두 확정했습니다. 7번만 설계의 기본값과 다르게 정해졌습니다. 개발 계획의 결정 번호를 함께 적었습니다.

| # | 결정할 것 | 설계의 기본값 | 결과 |
| --- | --- | --- | --- |
| 1 | 복구본을 프로젝트 폴더가 아니라 이 PC의 사용자 데이터 폴더에 두는 것 | 사용자 데이터 폴더(ADR-03). 폴더를 다른 PC로 옮기면 미저장 편집은 따라가지 않음 | 확정(2026-12-07). D-12 |
| 2 | 휴지통 이동·복원·영구 삭제를 저장 없이 바로 반영하는 것 | 바로 반영(ADR-04) | 확정(2026-12-07). D-01 |
| 3 | 허용 손실 시간 | 약 5초 | 확정(2026-12-07). D-12 |
| 4 | EPUB 열기 한도 | 6.2의 값 | 확정(2026-12-07). D-14 |
| 5 | 글꼴만 난독화된 EPUB | 엶. 그 파일은 바꾸지 않음 | 확정(2026-12-07). D-14 |
| 6 | 본문 안의 주석·CDATA가 있는 파일 | 코드 편집 전용 | 확정(2026-12-07). D-13 |
| 7 | `style`, `data-*`, `role`, `aria-*` 속성을 보존 대상으로 옮길지(U-02) | 차단 유지. 옮기는 비용은 거의 없음 | 확정(2026-12-07): **보존 대상으로 옮김**. D-13. 공백·표시 방식을 바꾸는 `style`은 7.5대로 차단(AC-04-29) |
| 8 | 목차 문서 등 spine 밖의 XHTML을 일반 편집으로 열 수 있게 할지 | 코드 편집만 | 확정(2026-12-07). D-13 |
| 9 | UTF-8이 아닌 이름(CP949)의 EPUB을 추측해서 열지 | 열지 않음 | 확정(2026-12-07). D-14 |

설계가 기본값으로 둔 "목차는 1단계에서 자동으로 갱신하지 않음"(2.1)도 확정했습니다(D-15).

#### 11.5 새 의존성

**없습니다.** Tiptap의 스키마 보완과 이미지 노드는 이미 있는 `@tiptap/core`·`@tiptap/pm`으로 만들고, XML 오류 표시는 브라우저의 `DOMParser`, ZIP 목록 읽기는 자체 리더, 해시는 Node의 `crypto`와 브라우저의 `crypto.subtle`을 씁니다. 2026-12-08의 보완(토큰 수명, 오류의 구분 값, CSS 규칙 위치 찾기 등)도 새 의존성을 쓰지 않습니다. 단, 상태 관리 방식(13.3, U-16)이 외부 스토어 라이브러리로 정해지면 그때 새 의존성이 생기고 보안 단계가 필수가 됩니다.

다만 새 의존성은 아니어도 보안 단계에서 볼 것이 있습니다. 설치만 되어 있던 **fflate 0.8.3**과 **xmlbuilder2 4.0.3**이 이번에 처음으로, 그것도 밖에서 받은 파일을 읽는 데 쓰입니다. 확인할 점: fflate `inflateSync`의 `out` 버퍼 동작(넘치면 잘라 낸다는 타입 정의 주석대로인지), xmlbuilder2의 DOCTYPE·엔티티 처리와 큰 입력에서의 동작, 그리고 실제로 설치된 버전이 pnpm 잠금 파일과 같은지.

### 12. 설계 결정 (ADR)

| 번호 | 결정 | 고려한 대안 | 고른 이유 |
| --- | --- | --- | --- |
| ADR-01 | 본문 파일은 메모리에서도 문서 전체 문자열 하나. 일반 편집은 `bodyInner`만 잘라 다룸 | (가) 파싱한 DOM을 원본으로 두고 저장 때 직렬화 (나) 본문 조각만 저장하고 내보낼 때 감쌈 | (가)는 고치지 않은 부분의 바이트를 지킬 수 없고, (나)는 D-02("풀어 놓은 EPUB 그대로")와 어긋남. 문자열을 자르는 방식만 `head`를 바이트 그대로 둠 |
| ADR-02 | 일반 편집 가능 여부는 지원 표 대조 + 실제 왕복 검사로 정함 | 지원 표 대조만 | 스키마의 세부 동작(마크 순서, 자동 감싸기)을 규칙으로 다 예측할 수 없음. 왕복 검사는 예측이 틀려도 손실 대신 차단이 되게 함 |
| ADR-03 | 복구본은 사용자 데이터 폴더에, 폴더 경로로 구분 | `.epub-studio/recovery/` | 프로젝트 폴더 안에 두면 편집 중 몇 초마다 폴더가 바뀌어 "보관은 프로젝트 폴더의 파일을 바꾸지 않는다"(용어), AC-01-14·17과 부딪치고, OneDrive 같은 동기화 폴더에서 계속 올라가며, 읽기 전용 폴더에서는 보관이 안 됨. D-02의 앱 전용 정보 목록에도 복구본은 없음. 대가는 R-08. 사용자 확정(D-12). 키를 경로로 두는 이유는 5.4 |
| ADR-04 | 휴지통 조작은 바로 디스크에 반영 | 다른 변경처럼 저장 때 반영 | 확정된 화면 규칙과 AC-01-41이 "실패하면 화면에 반영하지 않는다"를 요구. 저장 때로 미루면 영구 삭제가 저장 전까지 끝나지 않은 상태로 남아 설명하기 어려움 |
| ADR-05 | OPF는 `shared/xml-scan`의 요소 트리로 읽고, 위치를 찾아 해당 부분만 고쳐 씀. 쓴 뒤 다시 읽어 확인 | 전체를 다시 직렬화. 읽기만 xmlbuilder2(처음 안) | 남이 만든 OPF의 모르는 요소·주석·속성 순서·공백을 그대로 두기 위해. 다시 읽어 확인하므로 잘못 고친 OPF가 디스크에 가지 않음. (2026-12-09 바꿈) xmlbuilder2 4.0.3은 `<a><b></a>`처럼 태그 짝이 틀린 XML을 오류 없이 받아들여 AC-01-11(OPF를 읽을 수 없음)을 판단할 수 없었고, 쓰기에 필요한 위치 정보도 주지 않습니다. 읽기와 쓰기가 같은 파서를 쓰고 브라우저 번들 문제(R-07)도 없어집니다. 사용자 정의 엔티티는 펼치지 않습니다 |
| ADR-06 | 이미지는 IPC로 바이트를 읽어 Blob URL로 표시. 사용자 정의 프로토콜을 만들지 않음 | `protocol.handle`로 프로젝트 파일 제공 | CSP와 창 설정을 바꾸지 않아도 되고, 경로 검증이 한 곳(`file:readBytes`)에 모이며, 브라우저 UI 모드와 방식이 같아짐. 보이는 이미지만 메모리에 올림 |
| ADR-07 | 파일 로직을 `core`에 두고 `FsPort`로 실제 파일과 가상 폴더를 바꿔 끼움 | 브라우저 모드를 화면 확인용 가짜 구현으로 | 가짜 구현은 OPF·EPUB 처리를 검증하지 못해 Linux에서 잡을 수 있는 오류를 Windows 수동 확인으로 미루게 됨 |
| ADR-08 | ZIP 목록은 자체 리더로 읽고 해제만 fflate | fflate의 `unzipSync`와 `filter` | fflate가 넘겨주는 항목 정보에는 암호화 표시와 이름 인코딩 표시가 없어 AC-14-13·18을 판정할 수 없고, 이름을 이미 해석해서 줌. 리더는 읽기 전용이고 범위 검사만 함 |
| ADR-09 | 새 책·EPUB 풀기는 임시 폴더에 다 만든 뒤 이름 바꾸기로 확정 | 대상 폴더를 먼저 만들고 채움 | 실패·취소·비정상 종료 어느 경우에도 대상 이름의 폴더가 반쯤 만들어진 채 남지 않음. 남는 것은 이름으로 구분되는 임시 폴더뿐이고 다음 실행 때 지움 |
| ADR-10 | 미저장 질문은 앱 화면 안의 대화상자 | 네이티브 메시지 상자 | 컴포넌트 규칙(`AlertDialog`), 키보드·포커스 조건(C-01), 브라우저 테스트 가능. renderer가 멈췄을 때만 네이티브 상자를 씀 |
| ADR-11 | "저장 안 함"으로 미저장 편집과 복구본을 버리는 때는 다음 책이 열리는 데 성공한 때(또는 창이 닫힐 때). 책을 여는 요청에 `discardUnsaved`를 실어 main이 세션을 바꾸면서 지움 (2026-12-08 보완) | (가) 고른 즉시 `recovery:discard`(처음 설계) (나) 세션이 바뀔 때 main이 묻지 않고 항상 지움 (다) 열린 뒤 renderer가 이전 책의 복구본을 지우라고 따로 요청 | (가)는 뒤의 대화상자를 취소했을 때 AC-01-05·AC-14-25("열려 있던 책이 그대로")와 C-03을 지키지 못함. (나)는 복구 질문에 답하기 전에 책이 바뀌는 경우처럼 사용자가 버리겠다고 한 적 없는 복구본까지 지움. (다)는 같은 폴더를 다시 열 때 새 `ProjectSnapshot`에 방금 버린 복구본이 이미 실려 오고, 이전 세션의 요청을 받는 예외가 필요함. 값을 열기 요청에 실으면 "열기 성공 → 지우기 → 새 책의 복구본 확인"이 main의 한 흐름이 됨 |
| ADR-12 | 선택 토큰은 실패·취소 뒤에도 유효. 종류마다 최근 하나만, 성공·세션 교체·창 닫기에 폐기 (2026-12-08 보완) | (가) 한 번 쓰면 폐기(처음 설계) (나) 대화상자를 닫을 때 renderer가 폐기를 알리는 채널 추가 | (가)는 같은 이름 폴더로 실패할 때마다 위치와 파일을 다시 고르게 해 AC-01-04·AC-14-23의 "다른 이름이나 위치를 고를 수 있다"를 불편하게 만듦. (나)는 채널이 늘고, 알림이 빠져도 안전해야 하므로 결국 같은 폐기 규칙이 필요함. 경계는 그대로임: 경로는 main만 알고, renderer가 정하는 것은 검증된 폴더 이름 하나뿐 |
| ADR-13 | EPUB 열기와 새 책 만들기는 임시 폴더에서 프로젝트로 읽어 본 뒤에 확정. 확정 뒤에는 실패하는 단계를 두지 않음 (2026-12-08 보완) | 확정 뒤에 열고, 실패하면 폴더를 남긴 채 위치를 알림(처음 설계) | 처음 설계는 "풀었지만 열지 못함"이라는 상태와 그 위치를 알릴 값·화면이 따로 필요하고, 다시 시도하면 남은 폴더 때문에 `FOLDER_EXISTS`에 걸리며, "실패하면 프로젝트 폴더를 만들지 않는다"(AC-14-16)와 "만들다 만 폴더를 남기지 않는다"(C-03)의 예외가 됨. 읽기를 확정 앞으로 옮기면 실패가 한 가지 모양이 되고 드는 비용은 없음 |
| ADR-14 | 최근 프로젝트는 메뉴의 하위 목록이 아니라 대화상자. 메뉴는 `open` 명령만 보냄 (2026-12-08 보완) | 파일 메뉴에 최근 책의 하위 목록 | 하위 목록은 ① `editor:command`에 책 id를 싣는 변경이 필요하고(13.2는 인자를 싣는 명령 버스를 만들지 않기로 함) ② 목록이 바뀔 때마다 네이티브 메뉴와 브라우저 대체 메뉴를 다시 만들어야 하며 ③ 폴더가 없어진 항목의 표시와 "목록에서 지우기", 미저장 질문을 메뉴 안에서 다룰 수 없고 ④ 네이티브 메뉴는 브라우저 화면 테스트(8절의 ②)가 지나지 않음. 대화상자는 0단계에서 확정한 화면과 지금의 `open` 명령을 그대로 쓰고 시작 화면과 목록 컴포넌트를 같이 씀 |
| ADR-15 | 읽기 순서 밖의 XHTML(`xhtml-other`)은 1단계에서 휴지통으로 옮길 수 없음 (2026-12-08 보완) | (가) 허용(처음 설계) (나) 목차 문서만 막고 나머지는 허용 | (가)는 목차 문서를 지울 수 있게 되는데 1단계는 목차를 다시 만들지 않고(D-15) 앱이 이 종류를 새로 만들 수도 없음. (나)는 목차가 아닌 파일(표지 페이지 등)도 OPF의 `guide`나 목차가 가리키고 있을 수 있어 지운 뒤의 책 상태를 1단계가 책임질 수 없고, 수용 기준도 삭제를 요구하지 않음. TASK-02에서 다시 정함 |

### 13. renderer 계층 분리

상태: **채택.** 사용자가 2026-12-08에 채택했습니다(D-17): 1단계 기능을 붙이기 전에 나누고(조각 1~7은 개발 단위 4 앞, 조각 8은 단위 4 끝), 옮기기 전에 빠져 있던 테스트 둘을 먼저 더합니다. 수용 기준은 AC-01-52~54, 앞으로 지킬 규칙은 C-08입니다. **단, 13.3(상태 관리 방식)은 미정입니다**(U-16. 사용자가 훅 + props와 외부 스토어 라이브러리 Zustand 사이에서 검토 중). 작성: 설계 BOT, 2026-12-08. 1~12절(승인1)의 결정은 바꾸지 않고, `App.tsx`에 몰린 화면 로직을 어떻게 나눌지만 다룹니다. 화면의 모양과 동작은 바꾸지 않습니다. 줄 번호는 커밋 4e9a387의 `src/renderer/src/App.tsx`(1,045줄) 기준입니다.

#### 13.1 현재 상태 진단

`App.tsx`는 컴포넌트 하나(`App`, 111~1045줄)이고 그 안에 상태 22개(`useState`), ref 9개, 효과 6개, 함수 14개, 화면 JSX 약 550줄이 있습니다.

| # | 책임 | 줄 | 내용 |
| --- | --- | --- | --- |
| 1 | 서식 도구 정의 | 32~66 | `readFormatState`, `formatGroups` |
| 2 | 샘플 책 | 67~92 | `initialDocs` (단위 4의 3단계에서 삭제 예정) |
| 3 | 작은 도우미 | 93~109 | `labels`, `readSize`(localStorage), `plainText`(DOMParser) |
| 4 | 작업 상태 | 112~118, 161~165 | `useWorkspace`, `dirty`, `updateText` |
| 5 | 탭·활성 문서·편집 모드 | 119~121, 149~153, 262~270 | `activeId`, `tabs`, `mode`, `openDoc`, `closeTab` |
| 6 | 레이아웃 | 122~135, 226~238, 391~394, 439~460 | 활동, 사이드바·미리보기·패널 표시, 패널 높이·사이드바 너비, 창 높이, localStorage 기억, 끌어서 크기 조절 |
| 7 | 대화상자 상태 | 136~140, 158 | 열린 대화상자, 입력값 4개(제목·저자·언어·템플릿), 포커스 복귀 대상 |
| 8 | 검색 | 141, 591~619 | 검색어, 결과 계산이 JSX 안에 있음 |
| 9 | 변경 비교·내보내기·검증 데모 | 142~147, 479~497 | 출력 형식, 기준본, 기록, 검증 여부, `changedDocs`, `demoExport` |
| 10 | 안내 문구 | 148 | `notice`. 15곳에서 `setNotice`를 부름 |
| 11 | Tiptap 연결 | 166~180 | `useEditor`, 서식 상태, 문서 바뀔 때 내용 넣기 |
| 12 | Monaco 연결 | 181~225 | 만들기·없애기, 열 때 줄 정렬하고 `saved`까지 바꿈 |
| 13 | 명령 받기와 분배 | 160, 239~261, 395~438 | IPC 명령 이벤트, 단축키(Ctrl+S·B·J), `command()` |
| 14 | 항목 추가·복제·이미지 | 155~156, 271~347 | `addDocument`, `importImages` |
| 15 | 삭제·복원·영구 삭제 | 348~390 | `deleteDocument`, `restoreDocument`, `purgeTrash` |
| 16 | 새 책 | 461~478 | `newBook` |
| 17 | 화면: 보관 실패 알림, 이미지 입력, 제목 줄 | 500~518 | |
| 18 | 화면: 활동 바 | 520~554 | |
| 19 | 화면: 사이드바 | 555~683 | 제목 줄, 탐색기 연결, 검색, 미디어, 템플릿, 너비 조절 막대 |
| 20 | 화면: 파일 탭 | 684~706 | |
| 21 | 화면: 편집 영역 | 707~809 | 도구 줄, 서식 도구, 편집기, 이미지 보기, 미리보기, 시작 화면 |
| 22 | 화면: 하단 패널 | 810~988 | 높이 조절 막대, 탭, 변경 내용, 검증 결과, 내보내기 기록 |
| 23 | 화면: 상태바 | 991~1007 | |
| 24 | 대화상자 연결 | 1008~1041 | `StudioDialogs`에 콜백 9개 |

서로 얽힌 지점:

- **`docs`가 모든 곳에 들어갑니다.** 글자를 하나 치면 `setDocs` → `App` 전체가 다시 그려집니다. 그때마다 다시 계산되는 것: `changedDocs`(기준본이 있으면 문서마다 `formatHtml` 두 번), 검색 결과(문서마다 `DOMParser`), 상태바 글자 수(`DOMParser`), 미리보기(`DOMPurify`), 책 탐색기와 파일 탭 전체. Tiptap의 `onUpdate`도 입력마다 문서 전체를 정렬합니다(170줄).
- **`activeId`·`tabs`를 여러 곳이 바꿉니다.** 직접 바꾸는 곳은 `openDoc`, `closeTab`, `deleteDocument`, `newBook`, 파일 탭의 선택이고, `openDoc`을 거쳐 바꾸는 곳은 `addDocument`, `importImages`, `restoreDocument`, 탐색기·검색·미디어 목록, 그리고 문서 id `"chapter1"`을 고정해 여는 두 곳(957, 1036줄)입니다.
- **`newBook` 하나가 10가지를 초기화합니다.** 작업 상태, 탭, 활성 문서, 모드, Tiptap 내용, 기준본, 기록, 검증, 대화상자, 안내 문구. 책이 바뀔 때 초기화할 것이 어디에도 모여 있지 않습니다.
- **`panel`·`panelOpen`을 여러 곳이 바꿉니다.** `command`(검증·변경·패널), `demoExport`, 대화상자의 «변경 내용 보기», 패널 탭과 접기 버튼, `showPanel`.
- **편집기 연결이 작업 상태를 고칩니다.** Monaco를 여는 효과가 `docs`의 `text`와 `saved`를 바꿉니다(192~200줄). 화면을 띄우는 코드가 미저장 판단에 영향을 줍니다.
- **로직이 화면의 CSS 클래스를 압니다.** `restoreDocument`가 `.sidebar [aria-current="page"]`를 찾아 포커스를 옮깁니다(381줄).
- **명령 분배가 다른 묶음의 내부를 직접 만집니다.** `command("save")`가 `setDocs`·`setStructureDirty`를 부르고, 대화상자를 여는 명령이 입력값 3개를 채웁니다.
- **단축키가 세 곳에 따로 있습니다.** `App.tsx`의 키 처리(244~261줄), `StudioMenubar.tsx`의 표시용 표, main의 네이티브 메뉴.

이미 나뉘어 있는 것: `components/ui/`(shadcn 11개), `IconButton`, `ChoiceSelect`, `StudioMenubar`(32줄), `ResourceExplorer`(139줄), `TrashBin`(73줄), `StudioDialogs`(143줄), `lib/useWorkspace`, `lib/format-html`, `lib/documents`. 이 파일들은 값과 콜백을 props로 받는 방식이고 13.6의 규칙에 이미 맞습니다.

#### 13.2 목표 계층

```mermaid
flowchart TD
  APP["App.tsx\n조립만"] --> CMD["commands/\n명령 분배 · 단축키 · 명령 이벤트 수신"]
  APP --> ST["state/\n훅: 작업 상태와 유스케이스"]
  APP --> SC["components/&lt;영역&gt;/\n화면 컴포넌트"]
  CMD --> ST
  ST --> STORE["store/\nProjectStore 구현"]
  ST --> LIB["lib/\n순수 로직 · lib/xhtml"]
  SC --> UI["components/ui/ · IconButton · ChoiceSelect"]
  SC --> LIB
  STORE --> CORE["src/core · src/shared"]
  LIB --> SH["src/shared"]
  UI --> UT["lib/utils (cn)"]
```

화살표는 import 방향입니다. 아래 계층은 위 계층을 import하지 않습니다(타입만 가져오는 `import type`은 허용).

| 계층 | 위치 | 해도 되는 것 | 하면 안 되는 것 |
| --- | --- | --- | --- |
| 조립 | `App.tsx` | 훅을 부르고, 화면 컴포넌트에 값과 콜백을 넘김 | 계산, 효과, 조건 분기가 든 처리 함수, 영역 안쪽의 JSX |
| 명령 | `commands/` | `Command` 하나를 받아 어떤 훅의 어떤 동작을 부를지 정함. 적용할 수 없는 명령의 안내, 미저장 질문 끼우기(4.4), 조합 중 미루기(7.6), IPC 명령 이벤트와 단축키 수신 | 상태를 직접 보관, JSX, `ProjectStore` 직접 호출 |
| 상태·유스케이스 | `state/` | React 상태와 효과. `ProjectStore` 호출. 여러 상태를 함께 바꾸는 동작(예: 삭제 뒤 다음 활성 파일 고르기) | JSX, DOM 조회(`document.querySelector`), CSS 클래스 이름, `window.desktop` 직접 호출 |
| 저장소 | `store/` | `ProjectStore` 인터페이스와 구현 둘(8절). `window.desktop`과 IndexedDB를 부르는 유일한 곳 | React, 화면 문구 |
| 순수 로직 | `lib/`, `src/shared`, `src/core` | 입력을 받아 결과를 돌려주는 함수. `lib/xhtml`은 `DOMParser`를 씀(1절) | React 훅, 상태 보관, IPC |
| 화면 컴포넌트 | `components/workbench`, `sidebar`, `editor`, `panel`, `dialogs`와 기존 `components/*.tsx` | props를 받아 그림. 그 화면 안에서만 뜻이 있는 상태(펼침, 삭제 확인 창, 포커스 복귀 대상). 편집기 컴포넌트는 Tiptap·Monaco 인스턴스의 생성과 정리 | `state/`·`store/`·`commands/` import, `window.desktop`, IndexedDB, 다른 영역의 컴포넌트 내부 접근 |
| UI 부품 | `components/ui/`, `IconButton`, `ChoiceSelect` | shadcn·Radix 기반의 범용 부품(design-system.md 2절) | 책·파일·명령 같은 앱 개념을 아는 것 |

보충:

- **명령은 두 종류로 나눕니다.** 인자가 없고 메뉴·단축키·IPC로 올 수 있는 것은 지금처럼 `shared/commands`의 `Command`이고 `commands/`의 `run(command)` 한 곳을 지납니다. 화면의 버튼도 같은 `run`을 부릅니다(지금의 `command("export")` 방식 그대로). 대상이 있는 동작(파일 열기, 추가, 복제, 삭제, 복원, 영구 삭제)은 `state/` 훅이 내주는 함수를 콜백으로 넘깁니다. 인자를 싣는 범용 명령 버스는 만들지 않습니다.
- **편집기에서 위로 올라오는 통로는 하나입니다.** 저장과 모드 전환은 "대기 중인 반영을 비운 뒤"에 실행해야 합니다(5.2의 1, 7.6). 편집기 컴포넌트가 `EditorHandle`(`flush(): Promise<void>`. 조합 중이면 끝날 때까지 기다림)을 ref로 등록하고, 명령 계층이 저장·모드 전환 전에 부릅니다. 그 밖에는 편집기 인스턴스를 밖으로 내보내지 않습니다.
- **`window.desktop`은 `store/`에만 나옵니다.** 지금 `App.tsx`가 직접 쓰는 두 곳(명령 이벤트 구독 240줄, 대체 메뉴 표시 여부 515줄)은 `ProjectStore`가 내주는 구독 함수(`onCommand`)와 값(`kind`)으로 바꿉니다. 이벤트 3개의 구독 함수와 `kind`는 8절에 명시되어 있습니다.
- **레이아웃 크기의 localStorage 기억은 `state/workbench-state` 안에만 둡니다(D-18 전의 이름은 `state/useLayout`).** 화면 설정이고 책의 내용이 아니어서 `ProjectStore`를 거치지 않습니다(2.4와 같은 판단. 프로젝트 폴더에 쓰지 않음).

#### 13.3 상태 관리 방식 (결정: Zustand, D-18)

**결정(2026-12-09, D-18): (라)안을 13.3.2의 범위로 채택합니다.** 앞으로 `state/`, `connect/`, `commands/`는 13.3.2~13.3.5를 따르고, 13.4·13.5의 (가)안 기준 목록은 13.3.4의 (라)안 대응으로 읽습니다. 아래는 결정 전에 쓴 비교를 기록으로 남긴 것입니다.

(결정 전 기록) D-17의 채택에는 상태 관리 방식이 들어 있지 않습니다. 사용자가 (가) 훅 + props와 (라) 외부 스토어 라이브러리 Zustand 사이에서 검토 중이며, "Zustand를 쓴다면 어느 범위에 쓰고 지금까지 만든 것을 얼마나 고쳐야 하는지"를 확인해 달라고 했습니다(2026-12-08). 이 항은 두 안을 모두 담습니다. 13.3.1은 (가)안, 13.3.2~13.3.5는 (라)안, 13.3.6은 비교와 추천입니다. 어느 것도 결정이 아닙니다.

- 정해지기 전에는 방식과 무관한 조각부터 진행합니다(U-16). 방식에 따라 달라지는 것은 `state/`의 안쪽과, 그 값을 화면 컴포넌트까지 내려보내는 길입니다. 순수 함수(`lib/`), `store/`, props만 받는 화면 컴포넌트를 떼어 내는 일은 어느 방식에서도 같습니다(13.3.4).
- 기준 코드: 커밋 62c754c(조각 1과 3이 끝난 상태. `App.tsx` 983줄, `state/`·`store/`·`commands/`는 아직 없음).

| 선택지 | 내용 | 장점 | 단점 |
| --- | --- | --- | --- |
| (가) React 상태 + 커스텀 훅 + props | 지금 방식을 유지하고 훅으로만 나눔. 훅은 `App`에서 부르고 값은 props로 내려감 | 새 의존성 없음. 승인된 `useProject`와 같은 방식. 기존 컴포넌트를 고칠 필요 없음 | `App` 함수는 입력마다 다시 실행됨. 아래 "다시 그리는 범위" 규칙을 지켜야 자식이 따라 그려지지 않음 |
| (나) Context | 작업 상태를 Context로 내려 깊은 곳에서 꺼내 씀 | props 전달이 줄어듦 | 값이 입력마다 바뀌는 Context는 그것을 쓰는 모든 컴포넌트를 다시 그림. 피하려면 Context를 여러 개로 쪼개야 하고, 화면 컴포넌트가 상태 계층을 직접 알게 됨 |
| (다) 자체 스토어 (`useSyncExternalStore`) | React 내장 API로 작은 스토어를 만들고 컴포넌트가 필요한 조각만 구독 | 새 의존성 없음. 필요한 조각이 바뀔 때만 다시 그림 | 직접 만든 코드를 유지해야 함. `useProject`의 내부를 다시 써야 함 |
| (라) 외부 스토어 라이브러리 (zustand 등) | (다)를 라이브러리로 | 검증된 구현, 개발 도구 | **새 의존성**(보안 단계 필수, D-07과는 무관). 지금 규모에서 (다)와 얻는 것이 같음 |

##### 13.3.1 (가)안: 훅 + props

새 의존성은 없습니다. 설계 BOT이 처음에 이 안을 추천한 이유는 아래 넷입니다. 4번은 다시 봐야 합니다. `state/`를 다 만든 뒤에 바꾸면 훅 7개를 다시 써야 하지만, 지금은 `state/`가 아직 없어 어느 쪽으로 가도 다시 쓰는 코드가 없습니다(13.3.3).

1. 승인된 설계가 이미 `useProject`(훅)를 전제로 합니다. 방식을 바꾸면 단위 4를 다시 설계해야 합니다.
2. 전달 깊이가 얕습니다. 가장 깊은 경로가 `App → Sidebar → ResourceExplorer → TrashBin` 4단입니다.
3. 입력마다 전체가 다시 그려지는 문제의 원인은 상태를 어디에 두느냐보다, 한 컴포넌트 안에 계산과 JSX가 다 있다는 데 있습니다. 나누고 아래 규칙을 지키면 (가)로도 범위가 줄어듭니다.
4. 화면 컴포넌트가 props만 받게 해 두면, 나중에 측정 결과가 나빠서 `state/` 안쪽을 (다)로 바꾸더라도 화면 컴포넌트는 고치지 않습니다. 바꿀지 판단하는 때는 QA의 성능 측정(U-14, 본문 100개·10만 자)입니다.

다시 그리는 범위를 줄이는 규칙((가)의 조건):

| 규칙 | 내용 |
| --- | --- |
| 편집기는 자기 내용을 스스로 가짐 | Tiptap과 Monaco에 `text`를 매번 다시 넣지 않습니다. 파일이나 모드가 바뀔 때만 넣습니다(지금과 같음, 7.6). 편집기 컴포넌트의 효과는 `text`를 의존 값으로 삼지 않습니다(삼으면 입력마다 Monaco가 다시 만들어짐) |
| 바뀌지 않은 파일은 같은 객체 | `useProject`는 한 파일의 글이 바뀌어도 다른 파일 항목의 객체를 새로 만들지 않습니다. 목록 컴포넌트는 항목 단위로 `memo`를 써서 바뀐 항목만 다시 그립니다 |
| 좁은 props | 화면 컴포넌트에 `docs` 전체 대신 필요한 값만 넘깁니다(상태바에는 미저장 여부·안내 문구·활성 파일의 글, 파일 탭에는 이름·종류·미저장 여부) |
| 고정된 콜백 | `state/`와 `commands/`가 내주는 함수는 렌더마다 새로 만들어지지 않게 합니다(`useCallback` 또는 지금의 `commandRef`처럼 최신 함수를 ref로 부르는 방식). 그렇지 않으면 `memo`가 소용없습니다 |
| 영역 경계에 `memo` | `Sidebar`, `FileTabs`, `EditorToolbar`, `BottomPanel`, `StatusBar`, `PreviewPane` |
| 무거운 계산은 쓰는 화면 안에서, 늦춰서 | 변경 목록, 검색 결과, 글자 수, 미리보기 정리는 그것을 보여 주는 컴포넌트 안에서 `useMemo`로 계산하고, 입력을 따라가지 못하면 `useDeferredValue`로 늦춥니다. 닫혀 있는 화면은 계산하지 않습니다(변경 항목 수는 탭에 항상 보이므로 예외) |

규칙을 지킨 뒤 글자 하나를 칠 때 다시 그려지는 것: `App` 함수(훅 호출과 조립), 상태바, 미저장 표시가 바뀐 순간의 탭·탐색기 항목 하나, 열려 있을 때만 미리보기·변경 내용·검색 결과. 이 범위는 실행해 측정하지 않았습니다(확인 필요: 조각 8에서 React 개발 도구로 확인).

##### 13.3.2 (라)안: Zustand를 쓴다면의 적용 범위

원칙: **두 영역 이상이 보거나, React 밖(명령 계층)에서 읽고 바꿔야 하는 상태만** Zustand에 둡니다. 한 화면 안에서만 뜻이 있는 상태는 지금처럼 컴포넌트의 `useState`로 둡니다(13.6의 규칙 7은 그대로). 편집기 인스턴스와 DOM 요소는 넣지 않습니다.

이름 정리: `ProjectStore`와 `store/`는 지금 뜻 그대로 **저장 계층**(4.3의 채널 묶음, 8절)에만 씁니다. 승인된 설계와 AC-01-53이 이 이름을 쓰고 있어 바꾸지 않습니다. Zustand로 만든 것은 "스토어"라고 부르지 않고 **상태**라고 부르며 `state/` 아래에 `…-state.ts`로 둡니다. 이름을 바꿀 파일은 없습니다.

13.4의 `state/` 파일 7개가 어디로 가는지:

| 13.4의 파일 | (라)안에서 | 이유 |
| --- | --- | --- |
| `useProject` | **Zustand 상태** `state/project-state.ts`. 내보내는 훅의 이름은 그대로 `useProject`(선택자를 받음) | 가장 많은 곳이 보고(탐색기, 탭, 편집기, 상태바, 하단 패널, 검색, 미리보기, 명령) 가장 자주 바뀌는 값(파일별 `text`)이 여기 있음. 저장·휴지통·복구본 동작은 이 상태의 동작으로 두고 `ProjectStore`를 부름 |
| `useWorkbench` (탭, 활성 파일, 편집 모드) | **Zustand 상태** `state/workbench-state.ts` | 사이드바·파일 탭·편집 영역·상태바가 보고, 명령과 항목 동작이 바꿈 |
| `useLayout` (활동, 표시 여부, 크기) | `workbench-state`에 합침. 창 높이만 하단 패널 쪽의 지역 훅 | Ctrl+B·Ctrl+J와 메뉴 명령이 React 밖에서 바꿈. 창 높이는 패널 높이의 상한 계산에만 쓰여 한 곳만 봄 |
| `useDialogs` | 열린 대화상자의 종류와 열 때의 초기값만 `workbench-state`에. 입력 중인 값(제목·저자·언어)은 대화상자의 지역 상태 | 명령이 대화상자를 엶. 입력 중인 값은 그 대화상자만 봄. 포커스 복귀 대상은 여는 동작의 첫 줄에서 적되(13.7) 상태 값이 아니라 그 파일 안의 변수로 둠 |
| `useNotice` | `workbench-state`의 값 하나 | 15곳이 쓰고 상태바 하나가 읽음. 쓰는 쪽 다수가 React 밖(명령, 항목 동작) |
| `useItemActions` | 상태도 훅도 아닌 **함수 모듈** `state/item-actions.ts` | 두 상태를 묶어 바꾸는 동작일 뿐 자기 값이 없음. 두 상태의 `getState()`를 읽어 실행 |
| `useReviewDemo` | **작은 Zustand 상태** `state/review-demo-state.ts`를 따로 | 하단 패널, 내보내기 대화상자, 명령이 함께 봄. TASK-09·11에서 통째로 바뀔 데모라 다른 상태와 섞지 않음 |

지역 상태로 남는 것: 검색어(`SearchPanel`), 묶음의 펼침, 삭제 확인 창, 대화상자의 입력값, 패널 탭의 누름 처리용 ref, 끌어서 크기를 바꾸는 중의 값.

| 주제 | (라)안의 방식 |
| --- | --- |
| 상태의 수 | **셋**(`project`, `workbench`, `review-demo`). 하나로 합치지 않는 이유는 수명이 달라서입니다. `project`는 책이 바뀔 때 통째로 바뀌고, `workbench`의 크기·표시 여부는 책이 바뀌어도 남으며, `review-demo`는 나중에 지웁니다. 세 상태는 서로를 import하지 않고, 함께 바꾸는 동작은 `item-actions`와 `commands/`가 맡습니다. 책이 바뀔 때의 초기화도 그 한 함수(새 `ProjectSnapshot` 반영 → 탭·모드 초기화 → 데모 초기화)에 모읍니다 |
| 자주 바뀌는 값(`text`)의 구독 | `project` 안에서 파일 목록(`files`, 순서·이름·역할)과 파일별 글(`texts[path] = { text, savedText }`)을 따로 둡니다. 글자를 쳐도 `files`와 다른 파일의 항목은 같은 객체로 남습니다. 구독은 선택자로 좁힙니다: 상태바는 활성 파일의 `text` 하나, 탭과 탐색기는 "미저장인 경로의 목록"(같은 내용이면 다시 그리지 않도록 얕은 비교), 변경 내용·검색·미리보기는 열려 있을 때만 `texts`. `App`은 `text`를 구독하지 않으므로 입력할 때 다시 실행되지 않습니다 |
| Tiptap·Monaco 인스턴스 | 상태에 넣지 않습니다. 지금 계획대로 편집기 컴포넌트가 만들고 정리합니다. 편집기는 `text`를 **구독하지 않고**, 파일이나 모드가 바뀔 때 `getState()`로 한 번 읽어 넣고, 바뀐 내용은 동작(`setText`)으로 올립니다(13.3.1의 첫 규칙과 같음) |
| `EditorHandle.flush()` | 상태가 아닌 작은 등록 모듈 `state/editor-handle.ts`(편집기가 뜰 때 등록, 사라질 때 해제). 명령 계층이 저장·모드 전환 전에 `await flushEditor()`를 부릅니다. 함수를 상태 값으로 두면 등록할 때마다 구독자가 다시 그려지고 직렬화할 수도 없습니다 |
| 명령 계층 | `commands/run.ts`의 `run(command)`가 훅이 아닌 보통 함수가 되어 `getState()`로 그 순간의 값을 읽습니다. 지금의 `commandRef`(최신 함수를 ref로 부르기)와 13.7의 "오래된 상태로 명령이 실행될 위험"이 없어집니다. 키 수신과 `ProjectStore.onCommand` 구독은 `App`에서 한 번 등록하는 작은 훅(`commands/useCommandListeners.ts`)에 둡니다. 미저장 질문(4.4)은 `workbench`에 "묻는 중"을 올리고 답을 `Promise`로 받습니다 |
| `ProjectStore`와의 관계 | `main.tsx`가 구현(`ElectronStore`/`BrowserStore`)을 고르고 `project` 상태를 만들 때 넘깁니다(지금 계획과 같음. 13.4). 상태는 `ProjectStore`만 부르고 `window.desktop`을 모릅니다. 복구본 보관 주기(5.1)는 React 효과가 아니라 상태의 구독(`subscribe`)으로 겁니다 |
| 브라우저 UI 모드 | 달라지는 것이 없습니다. 같은 상태에 `BrowserStore`를 넘깁니다. 상태는 창(탭)마다 따로이고 `navigator.locks`는 그대로입니다 |
| 크기 기억(localStorage) | `workbench` 파일 안에서 지금의 키 그대로 읽고 씁니다. `persist` 미들웨어는 쓰지 않습니다(13.3.5) |
| 테스트에서의 초기화 | Playwright 테스트는 테스트마다 페이지를 새로 열어 모듈 상태가 새로 만들어지므로 초기화 코드가 필요 없습니다. Node 모듈 테스트(8절의 ①)는 renderer 상태를 불러오지 않습니다. 상태를 "만드는 함수"로 내보내 두면(전역 하나를 직접 내보내지 않음) 나중에 상태만 따로 시험할 때 매번 새로 만들 수 있습니다 |

**화면 컴포넌트의 규칙(13.2, AC-01-53과의 관계).** 권하는 방식은 규칙을 **바꾸지 않는** 것입니다.

- `components/` 아래의 화면 컴포넌트는 지금처럼 props만 받고 `state/`, `store/`를 import하지 않습니다. AC-01-53과 13.6의 규칙 1은 그대로입니다.
- 상태를 구독하는 일은 영역마다 하나씩 두는 얇은 **연결 컴포넌트**가 맡습니다. `components/` 밖의 `connect/`에 두며(제목 줄, 활동 바, 사이드바, 파일 탭, 편집 영역, 하단 패널, 상태바, 대화상자의 8개. 각 10~30줄), 하는 일은 선택자로 값을 골라 화면 컴포넌트에 props로 넘기는 것뿐입니다. `App`은 연결 컴포넌트를 배치만 합니다.
- 대안은 영역 맨 위의 화면 컴포넌트가 상태를 직접 구독하게 하는 것입니다. 파일 8개가 줄지만 AC-01-53("`components/` 아래 파일이 `state/`를 import하지 않는다")을 고쳐야 하고, 이미 만든 화면 컴포넌트를 고쳐야 하며, 화면 컴포넌트를 상태 없이 따로 그려 볼 수 없게 됩니다. 권하지 않습니다. 이쪽을 고르면 수용 기준 변경이 필요합니다.

##### 13.3.3 (라)안: 이미 만든 것의 수정량

| 파일 | 수정 | 내용 |
| --- | --- | --- |
| `lib/plain-text.ts`, `lib/diff-docs.ts` (조각 1) | 없음 | 순수 함수. 상태 관리 방식과 무관 |
| `components/workbench/TitleBar.tsx`, `ActivityBar.tsx`, `StatusBar.tsx`, `WelcomeScreen.tsx` (조각 3) | 없음 | 이미 좁은 props만 받음. 연결 컴포넌트가 같은 props를 넘김. (대안을 고르면 네 파일 모두 props를 구독으로 바꿔야 함) |
| `App.tsx` (983줄) | 이번 결정 때문에 되돌리는 것은 없음 | 상태 22개가 아직 `App` 안의 `useState`와 `useWorkspace`에 있고 훅으로 옮긴 것이 없습니다. 남은 조각에서 이 상태를 옮길 곳이 "`state/`의 훅"에서 "`state/`의 Zustand 상태"로 바뀔 뿐입니다 |
| `lib/useWorkspace.ts` | 없음 | 어느 안에서도 단위 4에서 없어짐(9절) |
| 테스트(`tests/` 8개. 24681c0에서 더한 끌기·단축키 테스트 포함) | 없음 | 화면의 DOM, 클래스 이름, `aria` 값이 바뀌지 않음. AC-01-52는 그대로 성립해야 함 |
| 그 밖의 기존 컴포넌트(`ResourceExplorer`, `TrashBin`, `StudioDialogs`, `StudioMenubar`) | 없음 | props만 받음 |

정리하면 **지금까지 만든 것 가운데 (라)안 때문에 고쳐야 하는 파일은 없습니다.** 조각 3이 상태를 `App`에 둔 채 화면만 떼어 냈기 때문입니다. 반대로 `state/`의 훅을 만든 뒤에 (라)로 바꾸면 그 훅들을 다시 써야 하므로, 정하는 때는 조각 2(`useLayout`)를 시작하기 전이 가장 쌉니다.

##### 13.3.4 (라)안: 남은 작업이 달라지는 점

| 항목 | (가) 훅 + props | (라) Zustand |
| --- | --- | --- |
| `state/` | 훅 7개 | 상태 3개 + 함수 모듈 1개 + 등록 모듈 1개 = 5개 |
| `commands/` | 2개(`useCommands`, `shortcuts`) | 3개(`run`, `shortcuts`, `useCommandListeners`) |
| 연결 컴포넌트 | 없음(`App`이 props를 넘김) | `connect/`에 8개 |
| 새 파일 합계(13.4의 31개 기준) | 31개 | 약 38개. 줄 수는 비슷함(`App`의 props 배선이 연결 컴포넌트로 옮겨 감) |
| `App.tsx` | 훅 호출 7개와 영역마다의 props 배선. 150줄 목표가 빠듯함 | 연결 컴포넌트 배치와 수신 등록만. 100줄 안팎 예상(어림) |
| 먼저 할 일 | 없음 | 패키지 추가와 보안 단계. 그 전에는 화면만 떼는 조각(4·5·6의 화면 컴포넌트)을 상태를 `App`에 둔 채 먼저 진행 |
| 조각 2 (레이아웃) | `useLayout` 훅 + `Resizer` | `workbench-state`를 만들고 레이아웃 값을 넣음 + `Resizer`. 활동 바·사이드바의 연결 컴포넌트가 이때 생김 |
| 조각 4 (하단 패널) | `useReviewDemo` 훅 + 패널 4개 | `review-demo-state` + 패널 4개 + 하단 패널 연결 컴포넌트 |
| 조각 5, 6 (사이드바, 편집 영역) | 화면 컴포넌트 | 화면 컴포넌트는 같음 + 연결 컴포넌트. 조각 6의 편집기 수명 위험(13.7)은 같음 |
| 조각 7 (남은 화면 상태) | `useWorkbench`, `useDialogs`, `useNotice` | 탭·모드·대화상자·안내 문구를 `workbench-state`에 넣음 |
| 단위 4 (저장 계층 교체) | 2단계에서 `useProject` 훅과 `useItemActions` 훅 | 2단계에서 `project-state`와 `item-actions`. 1·3·4·5단계와 자료 모양의 변화(10절)는 같음 |
| 조각 8 (명령 계층) | `command()`를 훅으로 옮기고 `commandRef` 유지, 영역 경계에 `memo` | `run`을 보통 함수로 옮김. `memo` 붙이기는 없어지고 연결 컴포넌트의 선택자를 React 개발 도구로 확인 |

13.3.1의 다시 그리기 규칙 여섯 가운데:

| 규칙 | (라)안에서 |
| --- | --- |
| 편집기는 자기 내용을 스스로 가짐 | 그대로 필요(편집기가 `text`를 구독하지 않음) |
| 바뀌지 않은 파일은 같은 객체 | 그대로 필요(선택자의 비교가 여기에 기댐) |
| 좁은 props | 그대로(화면 컴포넌트). 좁히는 일은 연결 컴포넌트의 선택자가 함 |
| 고정된 콜백 | 거의 필요 없음. 상태의 동작과 `run`은 바뀌지 않는 함수 |
| 영역 경계에 `memo` | 필요 없음. `App`이 입력마다 다시 실행되지 않음 |
| 무거운 계산은 쓰는 화면 안에서, 늦춰서 | 그대로 필요 |

새로 생기는 규칙:

1. 선택자는 상태에 들어 있는 값 그대로나 원시값을 돌려줍니다. 선택자 안에서 새 배열이나 객체를 만들 때는 `useShallow`로 감쌉니다. 그렇지 않으면 Zustand 5에서는 끝없이 다시 그려질 수 있습니다(공식 이전 안내서. 실행해 확인하지 않음).
2. 상태 전체를 구독하지 않습니다(선택자 없는 호출 금지).
3. 구독(훅 호출)은 `connect/`에서만, `getState()`는 React 밖(`commands/`, `item-actions`, 편집기의 처음 내용 읽기)에서만 씁니다. 렌더 도중에 `getState()`로 값을 읽지 않습니다.
4. 상태에는 값과 동작만 둡니다. 편집기 인스턴스, DOM 요소, 등록된 함수는 넣지 않습니다.
5. 세 상태는 서로를 import하지 않습니다.
6. "스토어"라는 말과 `store/`는 저장 계층에만 씁니다.

##### 13.3.5 (라)안: 의존성 (채택하면 보안 단계 필수)

**설치와 보안 확인(2026-12-09, 조각 2와 함께).** `zustand` 5.1.0을 정확한 버전으로 넣었습니다. 확인한 것: 레지스트리의 무결성 값(`sha512-ciJZlP48…`)이 잠금 파일과 같음, 라이선스 MIT, 런타임 의존성 없음, 설치 스크립트 없음, 패키지 안에 네트워크 호출·`eval`·`new Function`·Node 모듈 사용 없음, `pnpm audit`에 zustand 항목 없음(나온 7건은 모두 monaco-editor가 쓰는 dompurify의 기존 항목), TypeScript 7.0.2에서 `pnpm run typecheck` 통과. 선택 peer인 `use-sync-external-store` 1.7.0은 이미 Tiptap을 통해 잠금 파일에 있어 새로 들어온 패키지는 zustand 하나입니다. 잠금 파일은 Windows에서 만든 것이라 Linux의 pnpm으로 다시 쓰면 무관한 줄(`libc`, `supports-color`)이 바뀌므로 zustand 항목만 더하고 `pnpm install --frozen-lockfile`로 받아들여지는지 확인했습니다. 번들 크기는 ESM 진입 파일 기준 수 KB이며 빌드 결과로 재지는 않았습니다.

결정 전 기록: 설치하지 않았습니다. npm 레지스트리의 `latest`와 저장소의 `package.json`을 2026-12-08에 조회한 값입니다.

| 항목 | 값 |
| --- | --- |
| 패키지와 버전 | `zustand` **5.1.0**(레지스트리의 `latest`). 정확한 버전으로 고정 |
| 라이선스 | MIT |
| 런타임 의존성 | 없음(`dependencies` 없음) |
| peer 의존성(모두 선택) | `react >=18.0.0`, `@types/react >=18.0.0`, `immer >=9.0.6`, `use-sync-external-store >=1.2.0`. 뒤의 둘은 `immer` 미들웨어와 `zustand/traditional`을 쓸 때만 필요하며 이 안은 둘 다 쓰지 않으므로 더 들어오는 패키지가 없음 |
| React 19 | 이 프로젝트의 React 19.3.0은 peer 범위(`>=18`) 안. zustand 저장소의 개발 의존성도 `react ^19.3.1` |
| 고른 이유 | 런타임 의존성이 없고, React 내장 `useSyncExternalStore` 위의 얇은 구현이며, React 밖에서 읽는 `getState`·`subscribe`가 명령 계층의 요구와 맞음 |
| 확인하지 못한 것 | 이 프로젝트의 TypeScript 7.0.2에서 타입 검사가 통과하는지(zustand는 TypeScript 6으로 빌드됨), 번들 크기, 알려진 취약점, 설치 후 잠금 파일의 실제 내용. 보안 단계와 설치 직후의 `pnpm run typecheck`에서 확인 |

미들웨어는 쓰지 않습니다.

| 미들웨어 | 쓰지 않는 이유 |
| --- | --- |
| `persist` | 책의 내용은 프로젝트 폴더와 복구본에만 둡니다(D-01, D-12). localStorage에 두면 원본이 둘이 됩니다. 크기 기억은 값 몇 개뿐이고 지금 쓰는 키와 형식을 그대로 읽어야 하는데 `persist`는 자기 형식으로 한 키에 묶어 저장합니다 |
| `immer` | 패키지가 하나 더 들어옵니다. 바꾸는 깊이가 `texts[path]` 한 단계라 전개 구문으로 충분합니다 |
| `devtools` | 브라우저 확장이 있어야 쓸 수 있고 제품에 필요하지 않습니다. 개발 중에 필요해지면 그때 판단합니다 |
| `subscribeWithSelector` | 기본 `subscribe(지금, 이전)`에서 값을 비교하면 됩니다 |

##### 13.3.6 두 안의 비교와 추천

| | (가) 훅 + props | (라) Zustand(13.3.2의 범위) |
| --- | --- | --- |
| 새 의존성 | 없음 | 1개(런타임 의존성 없음, MIT). 보안 단계 필요 |
| 지금까지 만든 것의 수정 | 없음 | 없음 |
| 새 파일 | 31개 | 약 38개 |
| 입력할 때 다시 그려지는 범위 | `App`이 매번 다시 실행됨. 규칙 여섯(`memo`, 고정 콜백 등)을 사람이 지켜야 줄어들고, 어기면 조용히 느려짐 | 그 값을 구독한 연결 컴포넌트만. 지킬 규칙은 선택자 쪽으로 옮겨 감 |
| 명령 계층 | `commandRef`로 최신 상태를 읽음. 빠뜨리면 오래된 상태로 실행 | `getState()`로 읽음 |
| 승인된 설계와의 거리 | 그대로 | `useProject`의 이름과 책임, 계층 규칙, AC-01-53은 그대로. 13.2의 계층 표에 `connect/`가 더해지고 13.4의 `state/` 목록이 바뀜 |
| 고유한 위험 | 규칙을 어긴 것을 린트 없이 리뷰로만 잡음. `App.tsx` 150줄 목표가 빠듯함 | 선택자가 새 객체를 돌려주면 끝없이 다시 그림(규칙 1). React 밖에 사는 전역 상태라 책이 바뀔 때의 초기화를 빠뜨리면 이전 책의 값이 남음. TypeScript 7 호환 미확인 |
| 나중에 바꾸는 비용 | `state/` 훅 7개를 다시 씀(화면 컴포넌트는 그대로) | 상태 3개를 훅으로 다시 쓰고 연결 컴포넌트를 `App`으로 합침 |

**추천(설계 BOT, 결정 아님): 의존성 하나와 보안 단계를 받아들일 수 있다면 (라)를 13.3.2의 범위로 채택하고, 그 시점은 조각 2를 시작하기 전입니다.** 이 앱의 문제(모든 화면이 `docs`에 묶여 입력마다 전체가 다시 그려짐, 명령이 최신 상태를 ref로 읽음)가 (라)가 푸는 문제와 같고, 지금은 다시 쓸 코드가 없습니다. 의존성을 늘리지 않는 것이 더 중요하면 (가)도 그대로 성립합니다.

#### 13.4 목표 파일 구조

`src/renderer/src/` 기준입니다. "설계"는 1~12절에서 이미 정한 것, "새"는 13절로 생기는 것, "유지"는 자리와 이름을 바꾸지 않는 것입니다. 줄 수는 어림입니다. 아래 목록은 (가)안(훅 + props) 기준입니다. 상태 관리 방식이 (라)안으로 정해지면 `state/`가 `project-state.ts`, `workbench-state.ts`, `review-demo-state.ts`, `item-actions.ts`, `editor-handle.ts`로, `commands/`가 `run.ts`, `shortcuts.ts`, `useCommandListeners.ts`로 바뀌고 `connect/`에 연결 컴포넌트 8개가 더해집니다(13.3.2, 13.3.4). `lib/`, `store/`, `components/`는 두 안에서 같습니다.

```text
App.tsx                      조립만. 목표 150줄 이하(상한 200줄)
main.tsx                     시작 흐름 (설계: 단위 4의 5단계에서 교체)
monaco.ts                    유지
commands/
  useCommands.ts             새. run(command), 명령 이벤트·단축키 수신, 미저장 질문(단위 7), flush 대기   ~120
  shortcuts.ts               새. 단축키 표 하나. 키 수신과 StudioMenubar의 표시가 같이 씀                ~15
state/
  useProject.ts              설계. 파일별 text·savedText, 책 정보, 저장, 복구본, 휴지통, 이미지. 300줄을 넘으면 state/project/ 아래로 유스케이스별 분리
  useWorkbench.ts            새. 탭, 활성 파일, 편집 모드, 열기·닫기                                    ~70
  useItemActions.ts          새. 추가·복제·삭제·복원·영구 삭제 뒤의 탭 이동과 안내 문구 (useProject + useWorkbench + useNotice를 묶음) ~120
  useLayout.ts               새. 활동, 사이드바·패널·미리보기 표시, 크기와 범위, localStorage, 창 높이     ~110
  useDialogs.ts              새. 열린 대화상자, 열 때의 초기값, 포커스 복귀 대상                          ~50
  useNotice.ts               새. 상태바 안내 문구                                                      ~15
  useReviewDemo.ts           새. 기준본·기록·검증 데모·내보내기 데모. TASK-09·11에서 실제 구현으로 교체    ~60
store/
  project-store.ts           설계. ProjectStore 인터페이스와 구현 고르기
  electron-store.ts          설계. window.desktop 호출
  browser-store.ts, idb-fs.ts 설계. 브라우저 UI 모드
lib/
  xhtml/                     설계. 분리·판별·직렬화·줄 정렬
  diff-docs.ts               새. 변경 목록 계산(지금의 diffText, changedDocs)                           ~30
  plain-text.ts              새. 글자 수·검색용 글 뽑기(지금의 plainText)                               ~10
  documents.ts, utils.ts     유지 (documents는 단위 4에서 path 기준으로 바뀜)
components/
  ui/                        유지. shadcn
  IconButton, ChoiceSelect, StudioMenubar, ResourceExplorer, TrashBin, StudioDialogs   유지
  workbench/
    TitleBar.tsx             새. 앱 이름, 대체 메뉴, 책 제목                                            ~25
    ActivityBar.tsx          새                                                                       ~50
    StatusBar.tsx            새                                                                       ~40
    Resizer.tsx              새. 사이드바·패널의 크기 조절 막대(끌기와 방향키). 지금 두 번 적힌 것을 하나로  ~50
    WelcomeScreen.tsx        새. 열린 책·파일이 없을 때 (단위 8에서 내용 교체)                           ~20
  sidebar/
    Sidebar.tsx              새. 제목 줄, 활동에 따른 내용 고르기, 탐색기 연결                           ~60
    SearchPanel.tsx          새. 검색어와 결과                                                         ~50
    MediaPanel.tsx           새                                                                       ~30
    TemplatesPanel.tsx       새                                                                       ~25
  editor/
    FileTabs.tsx             새                                                                       ~40
    EditorToolbar.tsx        새. 경로 표시, 모드 전환, 미리보기·내보내기 버튼                             ~50
    EditorArea.tsx           새. 파일 종류와 모드에 따라 아래 넷 중 하나를 고름                           ~60
    RichEditor.tsx           새. Tiptap 연결 (단위 4의 4단계, 단위 14가 고치는 곳)                       ~60
    FormatToolbar.tsx        새. 서식 도구 정의와 버튼                                                  ~80
    CodeEditor.tsx           새. Monaco 연결 (단위 12가 고치는 곳)                                      ~70
    ImageViewer.tsx          새 (단위 10에서 Blob URL 읽기가 들어옴)                                    ~15
    PreviewPane.tsx          새 (단위 14에서 7.7의 정리 방식으로 교체)                                   ~30
  panel/
    BottomPanel.tsx          새. 높이 조절, 탭, 접기                                                    ~80
    ChangesPanel.tsx         새. 변경 목록과 줄 비교                                                    ~60
    ValidationPanel.tsx      새                                                                       ~35
    HistoryPanel.tsx         새                                                                       ~20
  dialogs/                   1단계 단위가 새로 만드는 대화상자만 여기에(새 책, 최근 프로젝트, 미저장 질문, 복구 제안, EPUB 열기)
```

새 파일은 31개(commands 2, state 6, lib 2, 화면 21)이고 옮겨지는 코드는 약 900줄입니다.

기존 설계와 맞물리는 방식:

- **`useProject`는 책의 내용만 압니다.** 탭·모드·패널을 모릅니다. 10절 "떼어 내기" 2단계가 훅으로 옮기라고 한 함수 6개 중, 내용을 바꾸는 부분(파일 추가, 휴지통 이동·복원·영구 삭제, 이미지 보관, 새 책)은 `useProject`로, 그 뒤에 따르는 화면 처리(새 파일 열기, 삭제 뒤 다음 활성 파일, 안내 문구, 복원 뒤 포커스)는 `useItemActions`로 갑니다. 복원 뒤 포커스 옮기기는 책 탐색기 컴포넌트 안으로 옮겨 `state/`에서 DOM 조회를 없앱니다.
- **책이 바뀔 때의 초기화를 한 곳에 모읍니다.** `useProject`가 주는 `sessionId`(4.1)가 바뀌면 `useWorkbench`와 `useReviewDemo`가 스스로 초기화합니다. `newBook`이 여러 상태를 손으로 초기화하던 것을 대신합니다.
- **`lib/xhtml`은 `state/`와 편집기 컴포넌트가 씁니다.** 판별(`checkRichEditable`)과 `text` 반영(7.6의 `R0` 비교)은 `useProject` 쪽에서, 화면에 넣을 문서 만들기(파싱)는 `RichEditor`에서 부릅니다. `RichEditor`는 바뀐 `bodyInner`를 콜백으로 올리기만 하고 `text`를 직접 조립하지 않습니다.
- **`store/`의 구현은 `App`이 아니라 `main.tsx`가 한 번 고릅니다.** 고른 것을 `useProject`에 넘깁니다(8절).
- **`src/core`, `src/shared`는 그대로입니다.** renderer에서는 `store/browser-store`와 `lib/`만 import합니다.

#### 13.5 옮기는 순서

진행 상황(2026-12-09): 조각 1~7이 끝났습니다(조각 2·4·5·6·7은 D-18의 (라)안으로). 남은 것은 단위 4 끝의 조각 8입니다. `App.tsx`는 318줄이고, 책의 내용·항목 동작(단위 4에서 `project-state`·`item-actions`로)과 명령 분배·수신(조각 8에서 `commands/`로)이 남아 있습니다. 실제로 만든 파일, 계획과 달라진 점, 테스트 결과는 [계층 분리 진행 기록](layer-split-log.md)에 있습니다.

원칙: 한 조각을 옮기고 → `pnpm run typecheck` → `pnpm run test:e2e` 전체 통과를 확인하고 다음 조각으로 갑니다. 조각 1~7은 **코드를 옮기기만** 합니다. 클래스 이름, `aria-label`, `role`, DOM의 부모·자식 순서를 그대로 두고 테스트 파일은 고치지 않습니다. 테스트를 고쳐야 통과한다면 옮기다가 동작이 바뀐 것입니다.

| 조각 | 옮기는 것 | 새 파일 | 주로 확인되는 테스트 | 10절과의 관계 |
| --- | --- | --- | --- | --- |
| 1 | 순수 함수: `plainText`, `diffText`·`changedDocs` 계산 | `lib/plain-text`, `lib/diff-docs` | editor, pages | 단위 4 앞. 단위 1~3과 함께 진행 |
| 2 | 레이아웃 상태와 크기 조절 | `state/useLayout`, `workbench/Resizer` | editor(레이아웃 유지, 작은 창), ui | 같음 |
| 3 | 가장자리 화면 | `workbench/TitleBar`, `ActivityBar`, `StatusBar`, `WelcomeScreen` | 전체 | 같음 |
| 4 | 하단 패널과 데모 상태 | `state/useReviewDemo`, `panel/*` 4개 | editor(패널 전환·접기, 출력 데모), ui(하단 탭 키보드), pages | 같음 |
| 5 | 사이드바 | `sidebar/*` 4개 | editor(검색), pages, resources, trash | 같음 |
| 6 | 편집 영역 | `editor/*` 8개 | editor, formatting, ui(탭·모드 방향키) | 같음. 위험이 가장 큼(13.7) |
| 7 | 남은 화면 상태 | `state/useWorkbench`, `useDialogs`, `useNotice` | 전체 | 같음. 단위 4의 1단계 전에 끝냄 |
| (단위 4의 1~5단계) | 저장 계층 교체. 2단계에서 항목 함수를 `useProject`와 `state/useItemActions`로 나눠 옮김 | | 바뀐 테스트(9절) | 10절 그대로 |
| 8 | 명령 계층과 마무리: `command()`, 명령 이벤트·단축키 수신을 옮기고, 영역 경계에 `memo`, App.tsx 150줄 이하 확인 | `commands/*` 2개 | 전체, ui(메뉴 키보드), editor(Ctrl+B) | 단위 4의 6단계. 단위 5 전에 끝냄 |

조각 1~7을 단위 4 앞에 두는 이유(충돌 줄이기):

- 단위 0~3은 `src/shared`, `src/core`, `src/main`과 테스트 페이지를 만들고 `App.tsx`를 건드리지 않습니다. 그동안 조각 1~7을 진행해도 같은 파일을 동시에 고치지 않습니다.
- 단위 4부터는 거의 모든 단위가 `App.tsx`를 고칩니다. 먼저 나눠 두면 단위마다 고치는 파일이 갈립니다: 단위 6·7 → `commands/`와 `state/useProject`, 단위 8 → `WelcomeScreen`·`ResourceExplorer`, 단위 9 → `StatusBar`, 단위 10 → `ImageViewer`·`TrashBin`, 단위 12 → `CodeEditor`, 단위 13 → `EditorToolbar`·탐색기, 단위 14 → `RichEditor`·`PreviewPane`.
- 조각 8을 단위 5 앞에 두는 이유: 단위 5가 `openProject`·`openEpub` 명령을 더하고, 단위 6이 저장을, 단위 7이 미저장 질문을 명령 앞에 끼웁니다. 모두 명령 계층이 고치는 자리입니다.

기능 개발 뒤로 미루거나 하지 않는 것:

| 대상 | 처리 | 이유 |
| --- | --- | --- |
| `StudioDialogs.tsx`(143줄) 나누기 | 하지 않음. 1단계 단위가 대화상자를 새로 만들 때 `components/dialogs/`에 새 파일로 만들고 옛 분기를 지움(새 책: 단위 5, 최근 프로젝트: 단위 8) | 1단계가 새 책·열기 대화상자를 다시 만듭니다. 미리 나누면 두 번 고칩니다. 남는 것(책 설정, 내보내기, 안내, DOCX)은 100줄 안팎 |
| `ResourceExplorer`, `TrashBin` | 나누지 않고 옮기지도 않음 | 이미 props만 받는 화면 컴포넌트이고 크기 기준 안 |
| 기존 `components/*.tsx`를 영역 폴더로 옮기기 | 하지 않음 | import 경로만 바뀌고 얻는 것이 없으며, design-system.md가 이 위치를 적어 두었습니다 |
| `useDeferredValue` 등 계산 늦추기 | 단위 15 또는 QA 측정(U-14) 뒤 | 측정 없이 넣지 않습니다. 구조(13.3의 규칙)만 먼저 갖춥니다 |
| `useReviewDemo`의 실제 구현 | TASK-09, TASK-11 | 1단계 범위 밖 |

#### 13.6 규칙

앞으로 renderer에 코드를 더할 때 지킵니다.

1. 화면 컴포넌트는 props로 받은 값과 콜백만 씁니다. `window.desktop`, `ProjectStore`, IndexedDB, localStorage를 직접 부르지 않고 `state/`, `store/`, `commands/`를 import하지 않습니다.
2. 파일 하나에 책임 하나, 내보내는 컴포넌트나 훅도 하나입니다. 그 파일에서만 쓰는 작은 컴포넌트는 같은 파일에 둘 수 있습니다.
3. 메뉴·단축키·버튼이 같은 일을 하면 `commands/`의 `run`을 지납니다. 같은 처리를 버튼의 `onClick`에 다시 쓰지 않습니다.
4. 여러 상태를 함께 바꾸는 동작은 `state/`의 함수 하나로 만듭니다. 화면 컴포넌트의 `onClick`에서 설정 함수 여러 개를 차례로 부르지 않습니다.
5. `state/`와 `lib/`는 CSS 클래스와 DOM 구조를 모릅니다. 포커스 이동은 화면 컴포넌트가 합니다.
6. 계산한 값(변경 목록, 검색 결과, 글자 수)은 상태로 두지 않고 그것을 보여 주는 컴포넌트에서 계산합니다.
7. 화면에만 뜻이 있는 상태(펼침, 확인 창, 입력 중인 폼 값)는 그 컴포넌트 안에 둡니다. 두 영역 이상이 보는 상태만 `state/`로 올립니다.
8. `App.tsx`에는 훅 호출과 조립만 둡니다. 새 기능 때문에 `App.tsx`에 함수나 효과를 더해야 한다면 놓을 계층을 먼저 정합니다.

크기 기준(줄 수. 넘으면 나눌지 검토하고, 나누지 않으면 이유를 리뷰에 적습니다):

| 파일 | 기준 | 상한 |
| --- | --- | --- |
| `App.tsx` | 150 | 200 |
| 화면 컴포넌트 | 150 | 250 |
| 훅(`state/`), 명령 | 200 | 300 |
| `components/ui/`(shadcn이 만든 파일) | 적용하지 않음 | |

린트가 없어(profile) 이 규칙을 자동으로 검사하지 못합니다. 리뷰에서 `components/` 아래의 `from "../state`·`from "../store`·`window.desktop` 검색으로 확인합니다.

#### 13.7 비용과 위험

크기: 약 900줄을 31개 파일로 옮깁니다. 조각 1~7은 로직을 새로 쓰지 않고 조각 하나가 리뷰 한 번 분량(옮기는 코드 60~200줄)입니다. 조각 8은 명령 분배 45줄과 수신 23줄을 옮기고 `memo`를 붙입니다. 단위 4(저장 계층 교체)보다 작은 작업으로 보지만 시간을 재지는 않았습니다. 조각마다 따로 되돌릴 수 있습니다.

동작이 바뀔 위험이 있는 곳:

| 곳 | 위험 | 대응 |
| --- | --- | --- |
| Tiptap의 수명 (조각 6) | 지금은 `useEditor`가 `App`에 있어 편집기 하나가 앱이 켜져 있는 동안 계속 삽니다. 일반 편집일 때만 뜨는 컴포넌트로 옮기면 파일·모드를 바꿀 때마다 새로 만들어져 실행 취소 기록 등이 달라집니다 | `useEditor`를 항상 떠 있는 `EditorArea`에 두고 `RichEditor`에는 인스턴스를 넘깁니다. 수명을 바꾸는 것은 7.6을 구현하는 단위 4의 4단계에서 판단합니다 |
| Monaco를 여는 효과 (조각 6) | 지금 효과는 `activeId`·`mode`만 의존하고 글은 ref로 읽습니다. 컴포넌트로 옮기며 `text`를 의존 값에 넣으면 입력마다 편집기가 다시 만들어져 커서가 튑니다 | 13.3의 첫 규칙. `CodeEditor`는 파일 식별자를 `key`로 받고 처음 글만 읽습니다 |
| `newBook`의 `editor.commands.setContent` (조각 6) | 편집기 인스턴스를 `App` 밖으로 옮기면 이 호출을 할 수 없습니다. 활성 문서가 바뀔 때의 효과(176~180줄)가 같은 일을 하므로 없어도 될 것으로 보입니다(확인 필요: 실행하지 않음) | 빼고 editor 테스트의 새 책 흐름으로 확인. 실패하면 `EditorHandle`에 내용 넣기를 더함 |
| 겹친 `Tabs` (조각 4, 6) | 파일 탭의 `Tabs`가 편집 영역과 하단 패널을 감싸고, 하단 패널은 그 안에서 `Tabs asChild`를 다시 씁니다. `forceMount`와 `.main-column`의 자식 순서에 배치가 걸려 있습니다 | DOM의 부모·자식 순서를 그대로 유지. ui 테스트의 방향키 이동으로 확인 |
| 패널 탭의 누름 처리 (조각 4) | `pointerdown`에서 열림 여부를 ref에 적고 `click`에서 읽는 순서에 의존합니다 | ref와 두 처리기를 같은 컴포넌트로 함께 옮김 |
| 명령의 최신 상태 참조 (조각 8) | 키 수신과 IPC 구독은 한 번만 등록하고 `commandRef`로 최신 함수를 부릅니다. 옮기며 이 방식을 빠뜨리면 오래된 상태로 명령이 실행됩니다 | `useCommands` 안에 같은 방식을 유지 |
| 대화상자의 포커스 복귀 (조각 7) | 명령을 실행하는 순간의 `document.activeElement`를 적어 둡니다. 적는 시점이 늦어지면 복귀 대상이 달라집니다 | `useDialogs.open()`의 첫 줄에서 적음. ui 테스트로 확인 |
| 템플릿 선택값 (조각 7) | 지금은 대화상자를 닫아도 고른 템플릿이 남고, 템플릿 사이드바가 대화상자를 연 뒤 값을 넣습니다 | 입력값을 대화상자 안의 상태로 옮기지 않고 `useDialogs`에 그대로 둠. 단위 5에서 새 책 대화상자를 다시 만들 때 정리 |
| 이미지 가져오기의 경합 방지 (단위 4의 2단계) | `importGeneration`이 `newBook`과 `importImages`에 걸쳐 있습니다 | 둘이 같은 훅으로 가도록 함께 옮김 |
| `memo`를 잘못 붙임 (조각 8) | props가 좁지 않으면 화면이 갱신되지 않거나(미저장 표시), 콜백이 고정되지 않으면 효과가 없습니다 | 조각 8에서 한 번에 붙이고 React 개발 도구로 확인 |

테스트가 부족해 회귀를 잡기 어려운 곳(`tests/`를 선택자와 키워드로 검색해 확인했고, 걸리지 않은 것입니다. 테스트 본문을 전부 읽지는 않았습니다):

- 끌어서 크기 바꾸기(포인터). 테스트는 방향키만 씁니다.
- 단축키 Ctrl+S, Ctrl+J. Ctrl+B만 키로 누릅니다.
- 미디어 사이드바, 템플릿 사이드바, 상태바의 글자 수와 편집 모드 표시.
- 보관 중 화면 잠금(`inert`, `aria-busy`)과 "보관 다시 시도" 버튼.
- 복원 뒤 탐색기로 포커스가 가는 것(381줄), 실행 취소 기록.
- Electron의 네이티브 메뉴 → IPC → 명령 경로와 한글 조합 중 명령. 브라우저 테스트가 지나지 않으므로 조각 8 뒤 Windows에서 메뉴 항목을 한 번씩 눌러 확인합니다(C-06. 단위 5의 확인과 합칠 수 있음).

대응: 조각 2 전에 포인터 끌기 테스트 하나, 조각 8 전에 Ctrl+S·Ctrl+J 테스트 하나를 먼저 더합니다(D-17, AC-01-54. 둘 다 옮기기 전의 코드에서도 통과해야 하는 테스트). 나머지는 옮긴 뒤 브라우저에서 눈으로 확인합니다.

테스트가 클래스 이름에 기대는 곳: `.statusbar`, `.book-title`, `.studio`, `.search-result`, `.diff-file`, `.page-explorer`, `.sidebar .tree-file`, `.trash-bin`, `.project-name`. 조각 1~8은 이 이름들을 바꾸지 않습니다.

#### 13.8 `style.css` 정리와의 순서

화면 컴포넌트 나누기(조각 1~8) → 1단계 기능 개발 → 앱 스타일 정리 순서입니다. 나눌 때는 클래스 이름을 그대로 두므로 `style.css`를 고치지 않고, 나눠진 뒤에는 스타일 정리를 컴포넌트 파일 하나씩 진행하며 화면 테스트로 확인할 수 있습니다. 스타일 정리가 13.7의 클래스 이름을 없애게 되므로 그 Task에서 해당 테스트 선택자를 역할·이름 기준으로 바꿉니다.

조각 1~7은 화면을 "고치는" 작업이 아니라 옮기는 작업이므로 design-system.md 2절 5번(기존 화면을 고칠 때 그 요소의 `style.css` 규칙을 함께 옮김)을 적용하지 않습니다. 함께 하면 구조 변경과 모양 변경이 한 변경에 섞여 회귀 원인을 가리기 어렵습니다.

#### 13.9 계획 문서에 반영된 것과 남은 결정

채택(D-17, 2026-12-08)에 따라 아래 제안은 계획 문서([development-tasks.md](development-tasks.md))에 반영되었습니다.

| 대상 | 제안 | 결과 |
| --- | --- | --- |
| TASK-01 범위 | "renderer 화면 조각 나누기와 명령 계층(구조 설계 13절). 화면 동작은 바뀌지 않음"을 더함 | 반영됨: TASK-01 범위 |
| TASK-01 수용 기준(새 항목) | "조각 1~7을 옮긴 뒤 기존 화면 테스트가 테스트 파일 수정 없이 통과한다", "`App.tsx`가 200줄 이하이고 `components/` 아래 파일이 `window.desktop`·`state/`·`store/`를 import하지 않는다" | 반영됨: AC-01-52, AC-01-53. 먼저 더하는 테스트 둘은 AC-01-54 |
| 공통 완료 조건 | "새 renderer 코드는 구조 설계 13.6의 규칙을 따른다" | 반영됨: C-08 |
| 앱 스타일 정리 Task | 선행 조건에 "13절의 화면 조각 나누기 완료"를, 범위에 "클래스 이름에 기댄 테스트 선택자 교체"를 더함 | 반영됨: TASK-15 |

사용자가 정한 것과 남은 것:

| # | 결정할 것 | 설계 BOT의 추천 | 결과 |
| --- | --- | --- | --- |
| 1 | 13절을 채택할지와 시점 | 채택. 조각 1~7은 단위 4 앞, 조각 8은 단위 4의 끝 | 확정(2026-12-08). D-17 |
| 2 | 상태 관리 방식 | React 상태 + 커스텀 훅 + props. 새 의존성 없음 | **사용자 결정 대기**(U-16). 훅 + props와 Zustand 두 안을 13.3에 나란히 적음. Zustand의 적용 범위·이미 만든 것의 수정량(없음)·의존성 확인을 더한 뒤의 추천은 "의존성 하나를 받아들일 수 있다면 Zustand, 조각 2 전에"(13.3.6). Zustand로 정해지면 보안 단계가 필수 |
| 3 | 기존 컴포넌트 파일(`ResourceExplorer` 등)의 위치 | 지금 자리 유지 | 13절 채택에 포함(13.5의 "하지 않는 것") |
| 4 | 옮기기 전에 테스트 둘(포인터 끌기, Ctrl+S·Ctrl+J)을 먼저 더할지 | 더함 | 확정(2026-12-08). D-17, AC-01-54 |
