---
name: EPUB Studio
status: approved   # 사용자 승인 2026-12-08. 0단계에서 확정된 UI 코드에서 값을 추출했고, 3.2의 상태 색만 새로 정했다
description: |
  짙은 청회색 바탕에 밝은 회색 글자, 포인트 색은 민트 하나만 쓰는 어두운 작업실 화면.
  코드 편집기 구조이며 장식보다 정보 밀도를 우선한다.
---

# EPUB Studio 디자인 시스템

새 화면을 디자인할 때 찾아보는 기준이다. 화면 구조, 영역별 동작, 컴포넌트가 쓰이는 곳은 [화면 구조와 설계](design.md)에 있고 여기서는 반복하지 않는다. 값의 원본은 `src/renderer/src/ui.css`(토큰)와 `src/renderer/src/components/`다. 코드와 이 문서가 다르면 코드가 맞다. px 값은 CSS에서 계산한 것이고 화면에서 재지는 않았다.

## 1. 개요

- **제품**: Windows용 로컬 전자책 편집기. 데스크톱에서 마우스와 키보드로 오래 쓰는 앱 화면이다.
- **분위기**: 차분함, 조밀함, 어두운 작업실. 여러 포인트 색, 그라데이션, 정보가 흩어지는 큰 여백은 피한다.

### 꼭 알아야 할 사실 3가지

1. **1rem은 13px이다.** `style.css`의 `:root { font-size: 13px }` 때문에 Tailwind와 shadcn의 크기가 원래의 81%로 그려진다. `h-9`는 29.25px, `size-4`는 13px, `text-xs`는 9.75px이다.
2. **`style.css`가 Tailwind 클래스를 항상 이긴다.** Tailwind는 `@layer` 안에, `style.css`는 레이어 밖에 있다. 기존 요소에 Tailwind 클래스를 붙여도 `style.css`가 같은 속성을 정하고 있으면 적용되지 않는다.
3. **`dark:` 변형은 동작하지 않는다.** `.dark` 클래스를 어디에도 붙이지 않는다. 어두운 색은 `:root`에 바로 들어 있다. shadcn 컴포넌트의 `dark:` 클래스는 무시된다.

Tailwind Preflight(전역 초기화)도 쓰지 않는다. 제목과 문단의 브라우저 기본 여백이 남으므로 새 화면에서는 `m-0` 등으로 직접 지운다.

## 2. 사용 규칙

1. **설치된 컴포넌트를 먼저 쓴다**(4.1). 아이콘만 있는 버튼은 `IconButton`, 단순한 선택 상자는 `ChoiceSelect`를 쓴다.
2. **없으면 shadcn에서 추가한다**(4.2). 명세에 "추가 필요"와 명령을 적는다.
3. **shadcn에도 없으면 Radix 프리미티브로 만든다.** `import { ... } from "radix-ui"`로 가져와 `components/ui/`에 shadcn과 같은 방식(`data-slot`, `cn`, `cva`)으로 감싸고, 화면에서는 그 컴포넌트만 쓴다.
4. **스타일은 Tailwind 유틸리티 클래스와 토큰으로 쓴다.**
   - 색은 토큰 클래스만 쓴다(`bg-card`, `text-muted-foreground`, `border-border`).
   - 임의 hex(`text-[#9aa6b3]`), 임의 px(`p-[7px]`), `style` 속성의 색·간격은 쓰지 않는다. 사용자가 끌어서 바꾸는 크기(사이드바 너비, 패널 높이)만 예외다.
   - 새 CSS 파일을 만들지 않고 `style.css`에 클래스를 추가하지 않는다.
   - 필요한 값이 토큰에 없으면 만들지 말고 책임자에게 묻는다.
5. **기존 화면을 고칠 때**는 그 요소에 걸린 `style.css` 규칙을 Tailwind로 옮기는 일을 같은 작업에 넣는다. 그렇지 않으면 새 클래스가 먹지 않는다.

## 3. 토큰

### 3.1 색 (`ui.css`의 `:root`, 설치됨)

클래스는 `bg-*`, `text-*`, `border-*`에 아래 이름을 붙인다. 대비는 hex로 계산했다.

| 토큰 | 값 | 쓰임 | 대비 |
|---|---|---|---|
| `background` | `#171c22` | 앱 바탕, 대화상자 배경 | |
| `foreground` | `#cdd4dc` | 기본 글자 | background 위 11.46:1 |
| `card` / `card-foreground` | `#202730` / `#e1e7ed` | 사이드바, 활동 바, 파일 탭 | 12.09:1 |
| `popover` / `popover-foreground` | `#252e39` / `#e1e7ed` | 메뉴, 선택 목록, 알림 띠 | 11.03:1 |
| `primary` / `primary-foreground` | `#7ebda7` / `#10231c` | 주요 버튼, 링크, 선택 표시 | 7.60:1 |
| `secondary` / `secondary-foreground` | `#29333e` / `#e1e7ed` | 보조 버튼 배경 | 10.29:1 |
| `muted` / `muted-foreground` | `#29333e` / `#a3adb9` | 약한 배경 / 보조 글자, 자리 표시 글자 | background 7.54, card 6.62, popover 6.04, accent 4.50:1 |
| `accent` / `accent-foreground` | `#35434a` / `#edf6f2` | 호버·선택된 항목의 배경. 포인트 색이 아니다 | 9.29:1 |
| `destructive` | `#e78490` | 삭제, 오류 | 글자로 쓸 때 background 6.61, card 5.81, popover 5.30:1 |
| `border`, `input` | `#46515e` | 테두리, 입력창 테두리 | background 2.12, card 1.86:1 (8절) |
| `ring` | `#78b5a0` | 포커스 표시 | background 7.27:1 |

표면은 어두운 것부터 `background` → `card` → `popover` 순이고 밝을수록 위에 떠 있다. 민트(`primary`, `ring`)는 주요 동작, 선택 표시, 포커스에만 쓴다. 밝은 화면은 없다.

### 3.2 상태 색 (새로 정함, 아직 `ui.css`에 없음)

안내 띠와 상태 표시에 쓴다. 글자·아이콘·테두리용 색과 옅은 배경색을 한 쌍씩 둔다.

| 토큰 | 값 | 쓰임 | 대비 |
|---|---|---|---|
| `success` | `#8fce9a` | 완료, 통과 | background 9.35, card 8.22, popover 7.50, success-subtle 6.74:1 |
| `success-subtle` | `#1f3a2c` | 완료 안내의 배경 | foreground를 올리면 8.26:1 |
| `warning` | `#e2b866` | 주의, 제한(일반 편집 차단 안내 등) | background 9.20, card 8.09, popover 7.38, warning-subtle 6.75:1 |
| `warning-subtle` | `#3d321c` | 주의 안내의 배경 | foreground를 올리면 8.40:1 |
| `info` | `#86b7e6` | 중립 안내 | background 8.10, card 7.12, popover 6.50, info-subtle 6.13:1 |
| `info-subtle` | `#1e3347` | 중립 안내의 배경 | foreground를 올리면 8.67:1 |

- 안내 띠의 형태: 배경 `bg-warning-subtle`, 테두리 `border-warning/40`, 앞 아이콘 `text-warning`, 본문 글자 `text-foreground`. 테두리용 토큰은 따로 두지 않는다.
- 색만으로 뜻을 전하지 않는다. 항상 아이콘(5절)과 글을 함께 쓴다. `success`는 `primary`와 같은 녹색 계열이라 색만으로는 구분되지 않는다.
- 상태 색을 버튼 배경으로 쓰지 않는다. 버튼은 `default`, `outline`, `ghost`, `destructive`뿐이다.
- 오류는 기존 `destructive`를 쓴다. 오류 안내 띠는 배경 `bg-popover`, 테두리 `border-destructive/40`, 앞 아이콘 `text-destructive`, 글자 `text-popover-foreground`다(옅은 배경 토큰을 따로 두지 않는다).

`ui.css`에 넣을 선언(개발 단계에서 추가한다):

```css
:root {
  --success: #8fce9a; --success-subtle: #1f3a2c;
  --warning: #e2b866; --warning-subtle: #3d321c;
  --info: #86b7e6;    --info-subtle: #1e3347;
}
@theme inline {
  --color-success: var(--success); --color-success-subtle: var(--success-subtle);
  --color-warning: var(--warning); --color-warning-subtle: var(--warning-subtle);
  --color-info: var(--info);       --color-info-subtle: var(--info-subtle);
}
```

### 3.3 글꼴과 글자 크기

- **UI 글꼴**: `"Segoe UI", system-ui, sans-serif`. 한글 글꼴은 지정하지 않았다(Windows 기본 대체 글꼴에 맡긴다).
- **코드 글꼴**: `"D2Coding", Consolas, monospace` 14px. 지금은 코드 편집기에만 적용되어 있다.
- **굵기**: 400(본문), 500(버튼, 라벨, 탭), 600(대화상자 제목, 책 이름).
- **줄간격**: 설명 문단은 1.7(`leading-relaxed`에 가깝다). 자간 조정과 `keep-all`은 쓰지 않는다.

| 클래스 | 실제 크기 | 쓰는 곳 |
|---|---|---|
| `text-lg` | 14.625px | 대화상자 제목 |
| `text-base` | 13px | 기본 글자, 설명 문단 |
| `text-sm` | 11.375px | 버튼, 메뉴 항목, 라벨, 입력창, 보조 설명 |
| `text-xs` | 9.75px | 기존 툴팁과 메뉴의 단축키 표시에만 남아 있다. 새 화면에는 쓰지 않는다 |

11px보다 작은 글자를 쓰지 않는다(개발 계획 D-16). 새 화면은 `text-sm` 이상만 쓰고, 기존 툴팁과 단축키 글(9.75px)을 키우는 일은 TASK-15에서 다룬다. 한 화면에 세 단계를 넘기지 않는다. 책 본문 편집 영역의 글자 크기(16px 등)는 UI와 별개이며 `style.css`의 `.tiptap`이 정한다.

### 3.4 간격, 모서리, 그림자, 겹침

- **간격**: 한 칸이 3.25px이다. `1`(3.25), `2`(6.5), `3`(9.75), `4`(13), `6`(19.5), `8`(26)만 쓴다. 대화상자는 안쪽 여백 `p-6`, 요소 간격 `gap-4`다.
- **모서리**: `rounded-md`(2.875px)는 버튼, 입력창, 메뉴, 툴팁. `rounded-lg`(4.875px)는 대화상자, 카드형 묶음. `rounded-sm`(0.875px)은 메뉴 항목.
- **그림자**: 떠 있는 것에만 쓴다. 메뉴와 선택 목록은 `shadow-md`, 대화상자는 `shadow-lg`. 영역 구분은 배경 밝기 차이와 1px 선으로 한다.
- **겹침**: 메뉴, 대화상자, 툴팁은 `z-50`이다. 그보다 큰 값을 새로 만들지 않는다.
- **움직임**: 색 전환 150ms, 대화상자 열림·닫힘 200ms. 열림·닫힘과 호버·포커스에만 쓴다. `data-slot`이 달린 요소는 `prefers-reduced-motion`에서 움직임이 꺼지므로 새 요소에도 `data-slot`을 단다.
- **창 크기**: 리뷰 너비는 800, 1280, 1920이다. 1000px 이하에서는 타이틀 바의 앱 이름·책 제목과 편집 도구 줄의 경로 표시가 숨는다. Tailwind의 `sm:`은 640px이다(미디어 쿼리의 rem은 16px 기준).

## 4. 컴포넌트

### 4.1 설치된 것

shadcn 컴포넌트는 `src/renderer/src/components/ui/`, 프로젝트 고유 컴포넌트는 `src/renderer/src/components/`에 있다. 어느 화면에 쓰이는지는 [design.md의 컴포넌트 규칙](design.md#컴포넌트-규칙)에 있다.

| 컴포넌트 | 변형과 크기 | 쓰는 법 |
|---|---|---|
| `Button` | variant: `default`, `outline`, `ghost`, `destructive` (`secondary`, `link`는 쓰지 않는다) / size: `default` 29px, `sm` 26px | `default`는 화면의 핵심 동작 하나에만. `outline`은 취소·보조, `ghost`는 도구 줄·목록 안, `destructive`는 되돌릴 수 없는 동작의 확인 |
| `IconButton` (고유) | `ghost`, `icon-sm` 26×26px 고정. `label` 필수, `side`로 툴팁 방향 | 아이콘만 있는 버튼은 모두 이것 |
| `Dialog` | 닫기 버튼 포함. `DialogFooter` | 입력이나 선택이 있는 작업. 제목과 설명을 항상 넣는다. 최대 너비 416px |
| `AlertDialog` | size: `default`, `sm` / `AlertDialogMedia`(아이콘 자리) | 되돌릴 수 없는 일의 확인. 제목은 "~할까요?", 설명에 무엇이 사라지고 무엇이 남는지. 취소와 확인 둘만 둔다. 예외는 미저장 변경 질문 하나로, "저장 안 함"(`outline`, 왼쪽 끝) / "취소" / "저장"(`default`) 셋을 둔다 |
| `Input`, `Label` | 높이 29px | 라벨은 입력창 위. 오류는 `aria-invalid` |
| `Select`, `ChoiceSelect` (고유) | size: `default`, `sm` | 화면에서는 `ChoiceSelect`에 `options`를 넘겨 쓴다 |
| `Tabs` | `TabsList` variant: `default`, `line` | 파일 탭과 하단 패널은 `line` |
| `ToggleGroup`, `Toggle` | variant: `default`, `outline` / size: `default`, `sm`, `lg` | 둘 중 하나를 고르는 전환(편집 모드) |
| `Menubar` | 항목 variant: `default`, `destructive`. 체크·라디오·하위 메뉴 | 브라우저 대체 메뉴 전용 |
| `Tooltip` | `side`, `sideOffset` | `IconButton`을 통해서만 쓴다. 지연 300ms |
| `StudioDialogs`, `StudioMenubar`, `ResourceExplorer`, `TrashBin` (고유) | | 화면 단위 컴포넌트. 새 화면에서 재사용하지 않고 같은 부품으로 새로 구성한다 |

폼의 배치: 라벨과 입력창 사이 `gap-3`, 필드 사이 `gap-6`. 동작 버튼은 아래 오른쪽 정렬에 `gap-2`, 취소가 왼쪽이고 확인이 오른쪽이다.

결과를 알리는 방식은 셋이다. 방금 한 동작의 결과와 저장 상태는 상태바 문구(`role="status"`), 사용자가 조치해야 하는 문제는 화면에 머무는 알림(`role="alert"`, 다시 시도 버튼 포함), 되돌릴 수 없는 일의 확인은 `AlertDialog`다. 화면에 머무는 알림은 그 일을 하던 대화상자가 열려 있으면 대화상자 안의 `Alert`로, 아니면 `NoticeArea`(고유. 상태바 바로 위에 자리를 차지하는 `Alert` 묶음, 최대 높이 `max-h-48`, 겹쳐 띄우지 않음)에 둔다.

### 4.2 추가할 것과 추가 후보

아직 설치하지 않았다. 명령은 `pnpm exec shadcn add <이름>`이다. 이름은 공식 목록(ui.shadcn.com/docs/components)에서 확인했다. 추가한 뒤 `package.json`에 새 패키지가 들어왔는지 확인한다. "(1단계)"로 표시한 여섯은 1단계 화면 작업에서 추가하며 쓰는 곳과 자세한 클래스는 [1단계 화면 명세](team/ui-project-storage.md) 3.1에 있다.

| 이름 | 용도 | 추가한 뒤 고칠 것 |
|---|---|---|
| `alert` (1단계) | 화면에 머무는 안내 띠 | variant를 `default`, `info`, `warning`, `destructive`로(3.2의 형태). 본문 글자는 `text-foreground` |
| `empty` (1단계) | 빈 상태. 시작 화면, 열린 파일 없음, 최근 프로젝트 없음 | |
| `progress` (1단계) | 진행률을 아는 작업. EPUB 열기 | `rounded-full`을 `rounded-md`로 |
| `spinner` (1단계) | 진행률을 모르는 짧은 대기 | 아이콘을 `ArrowPathIcon`으로, `data-slot` 추가 |
| `item` (1단계) | 아이콘·제목·설명이 한 줄인 목록 행. 최근 프로젝트 | 제목은 `text-base` |
| `field` (1단계) | 라벨·입력창·도움말·오류 문구 묶음 | |
| `skeleton`, `badge` | 목록이 뜨기 전 자리 표시, 짧은 상태 표시 | 후보 |
| `context-menu`, `dropdown-menu` | 우클릭 메뉴, 버튼에서 여는 메뉴. 지금은 직접 만든 것을 쓴다(8절) | 후보 |
| `separator`, `scroll-area`, `kbd` | 구분선, 긴 목록, 단축키 표시. `separator`는 `item`·`field`와 함께 들어온다 | 후보 |

- 토스트(잠깐 떴다 사라지는 알림)는 넣지 않는다. 지금은 상태바 문구가 그 역할을 한다. 필요해지면 새 패키지가 들어오는지부터 확인한다.
- `components.json`에 `iconLibrary`가 없어 shadcn이 lucide 아이콘으로 코드를 만든다. 추가한 뒤 아이콘을 Heroicons로 바꾸고 `lucide-react`는 넣지 않는다.
- 파일과 폴더를 고르는 창은 Windows 네이티브 대화상자를 쓴다. 앱에서는 그 앞뒤 화면만 디자인한다.

## 5. 아이콘

설치된 `@heroicons/react` 2.2.0만 쓴다. 다른 아이콘 패키지나 직접 그린 SVG를 넣지 않는다.

- **세트**: 화면의 아이콘은 `@heroicons/react/24/outline`이다. `20/solid`는 `components/ui/` 안의 작은 표시(체크, 펼침 화살표)에만 쓴다. `24/solid`와 `16/solid`는 쓰지 않는다.
- **크기**: `size-*` 클래스로만 정한다. `Button`, `IconButton`, 탭, 메뉴 항목 안에서는 클래스 없이 넣으면 13px이 된다.

  | 클래스 | 실제 크기 | 쓰는 곳 |
  |---|---|---|
  | (없음), `size-4` | 13px | 버튼·탭·메뉴 안, 글자 옆 |
  | `size-5` | 16.25px | 안내 띠와 목록 행의 앞 아이콘, 타이틀 바 |
  | `size-6` | 19.5px | 활동 바 |
  | `size-8` | 26px | 대화상자 안의 큰 안내 아이콘 |
  | `size-10` | 32.5px | 빈 상태의 대표 아이콘 |

- **색**: 부모의 글자색을 따른다. 따로 줄 때는 `text-muted-foreground`, `text-primary`, `text-destructive`, 상태 색(`text-success` 등)만 쓴다.
- **아이콘 버튼**: `IconButton`을 쓰고 `label`에 한국어로 동작을 적는다("사이드바 접기"). 대상이 여럿이면 이름을 넣는다("1장 닫기"). 켜고 끄는 버튼은 `aria-pressed`를 주고 `label`은 바꾸지 않는다. 상태에 따라 동작이 바뀌는 버튼은 `label`과 아이콘을 함께 바꾼다.
- **같은 의미에는 같은 아이콘**을 쓴다. 아래 표에 없는 의미가 생기면 표에 추가한다. 한 아이콘에 다른 의미를 새로 붙이지 않는다.

| 의미 | 아이콘 | 의미 | 아이콘 |
|---|---|---|---|
| 닫기 | `XMarkIcon` | 책, 앱 | `BookOpenIcon` |
| 추가 | `PlusIcon` | 본문 파일, 일반 편집 | `DocumentTextIcon` |
| 삭제, 휴지통 | `TrashIcon` | 스타일(CSS), 코드 편집 | `CodeBracketIcon` |
| 복원 | `ArrowUturnLeftIcon` | 이미지 | `PhotoIcon` |
| 복제 | `DocumentDuplicateIcon` | 책 탐색기 | `FolderIcon` |
| 내보내기 | `ArrowDownTrayIcon` | 검색 | `MagnifyingGlassIcon` |
| 가져오기 | `ArrowUpTrayIcon` | 설정 | `Cog6ToothIcon` |
| 접기·펼치기 | `ChevronDownIcon`, `ChevronUpIcon` | 미리보기 | `ViewColumnsIcon` |
| 새 책 만들기 | `FolderPlusIcon` | 프로젝트 열기 | `FolderOpenIcon` |
| EPUB 열기, `.epub` 파일 | `DocumentArrowUpIcon` | 최근 프로젝트 | `ClockIcon` |
| 코드 편집 전용, 일반 편집 차단 | `LockClosedIcon` | 앱이 편집하지 않는 파일 | `DocumentIcon` |
| 안내 | `InformationCircleIcon` | 주의, 파일·폴더 없음 | `ExclamationTriangleIcon` |
| 오류 | `ExclamationCircleIcon` | 진행 중(`Spinner` 안에서만) | `ArrowPathIcon` |

"저장"에는 아이콘을 쓰지 않고 글자만 쓴다(9절). 표의 마지막 다섯 줄은 1단계 화면 명세에서 정했다.

**아직 쓰이지 않은 후보** (설치된 패키지의 `24/outline`에서 이름을 확인했다): 완료 `CheckCircleIcon`, 폴더에서 보기 `ArrowTopRightOnSquareIcon`, 더 보기 메뉴 `EllipsisHorizontalIcon`, 도움말 `QuestionMarkCircleIcon`.

## 6. Do / Don't

### Do
- 명세에서 색은 hex가 아니라 토큰 이름으로, 크기는 Tailwind 클래스와 실제 px을 함께 적는다.
- 한 화면(대화상자 하나 포함)에 `default` 버튼은 하나만 둔다.
- 되돌릴 수 없는 일은 `AlertDialog`로 확인받는다.
- 빈 상태에는 무엇이 없는지와 다음 행동을 함께 적는다.
- 대화상자가 닫히면 포커스를 연 곳으로 돌린다. 모든 동작은 키보드로 할 수 있어야 한다.
- 화면 문구에 Git 용어를 쓰지 않는다. "변경 내용", "마지막 내보내기와 비교"처럼 쓴다.

### Don't
- hex 값, 임의 px 값, 새 CSS 클래스를 만들지 않는다.
- 민트색을 장식으로 쓰지 않는다. `accent`를 포인트 색으로 쓰지 않는다.
- `24/outline`과 `20/solid`를 한 자리에 섞지 않는다.
- 대화상자 안에 대화상자를 겹치지 않는다. 확인용 `AlertDialog`만 예외다.
- 11px보다 작은 글자를 쓰지 않는다. 새 화면에 `text-xs`를 쓰지 않는다(3.3).

## 7. 기술 매핑

- **라이브러리**: Tailwind CSS 4.3.3(`@tailwindcss/vite`), shadcn 4.21.5(`components.json`, style: new-york), `radix-ui` 1.8.1, `class-variance-authority`·`clsx`·`tailwind-merge`(`lib/utils.ts`의 `cn`), `tw-animate-css`, `@heroicons/react` 2.2.0, `d2coding`, Tiptap 3.32.0(일반 편집), Monaco 0.57.0(코드 편집, 기본 테마 `vs-dark`).
- **토큰 위치**: `src/renderer/src/ui.css`. `:root`에 값을 적고 `@theme inline`으로 `--color-*`에 연결한다. `tailwind.config` 파일은 없다. 이름은 shadcn 규칙을 따른다(`--primary` → `bg-primary`).
- **`style.css`는 앱 화면용 스타일시트다.** 책의 스타일이 아니다. 책의 스타일은 사용자의 책 안에 있는 CSS 파일이고, `style.css`의 규칙은 내보낸 책에 들어가지 않는다.
- `style.css` 안에서 원고가 화면에 어떻게 보이는지를 정하는 것은 `.tiptap`(일반 편집 영역, 47줄)과 `.preview-pane article`(미리보기 종이, 18줄)뿐이다. 지금은 사용자의 책 CSS가 편집 영역과 미리보기 어디에도 적용되지 않는다.

## 8. 정리 필요

시기는 사용자가 2026-12-08에 정했다. 수용 기준과 Task 번호는 [개발 계획](development-tasks.md)에 있다.

**1단계 화면 작업(TASK-01)에 포함.** 방법은 [1단계 화면 명세](team/ui-project-storage.md)에 있다.

1. `destructive` 버튼의 흰 글자 대비 2.59:1(기준 4.5:1). `ui/button.tsx`의 `text-white`를 어두운 글자로 바꾼다(AC-01-50).
2. 파일 탭의 키보드 포커스가 배경 변화(1.31:1)로만 보인다. `style.css`의 `.file-tab [data-slot="tabs-trigger"]`에서 `outline: none`을 지운다(AC-01-51).
3. 3.2의 상태 색 토큰을 `ui.css`에 넣는다.
4. 앱이 뜨기 전 화면(불러오는 중, 시작 실패)에 스타일이 없다. 시작 화면과 함께 디자인한다.
5. 삭제 확인 버튼의 색이 섞여 있다. 영구 삭제·비우기·덮어쓰기·버리기는 `destructive`, 휴지통으로 옮기는 것은 `default`로 맞춘다.

**보류.**

6. 입력창 테두리 대비 1.86~2.12:1(기준 3:1). `--input`만 밝게 하는 방법이 있다(제안: `#6b7888`, 3.05~3.81:1). 화면 인상이 바뀌므로 TASK-15에서 다시 본다.

**1단계 개발 뒤의 정리 Task(TASK-15)에서.**

7. `style.css` 990줄이 토큰을 거치지 않는 직접 작성 스타일이다(hex 약 70가지). Tailwind 토큰으로 옮기고, 파일 이름을 바꾸고, 원고 표시 규칙(7절의 `.tiptap`, `.preview-pane article`)을 따로 뗀다. 그때까지 새 화면에서 따라 쓰지 않는다.
8. 직접 만든 메뉴(`.page-context-menu`), 개수 표시(`.count`)는 shadcn의 `context-menu`·`dropdown-menu`, `badge`로 바꾼다. `ghost`에 `.primary.small`을 덧씌운 내보내기 버튼은 `<Button size="sm">`으로 바꾼다. (알림 띠 `.storage-error`는 1단계에서 `NoticeArea`로 바뀐다.)
9. 아이콘 대신 글자(`▾`, `●`, `＋`, `−`, `ⓘ`, `✓`)를 쓰는 곳과 메뉴 안 아이콘만 16px인 곳을 5절 규칙에 맞춘다.
10. 기존 툴팁과 메뉴의 단축키 글(`text-xs`, 9.75px)을 11px 이상으로 키운다(3.3).

## 9. 미결 사항

지금 남은 미결 사항은 없다. 아래는 2026-12-08 승인에서 닫은 것이다.

| 항목 | 결과 |
|---|---|
| 3.2의 상태 색 값 | 확정. 문서 값대로 쓰고 실제 화면에서 보고 조정한다 |
| 기준 글자 크기 | 확정. 13px 유지. 11px보다 작은 글자를 쓰지 않는다. 새 화면부터 적용하고 기존 9.75px 글은 TASK-15(3.3) |
| 대비 수정 시기 | 확정. `destructive` 버튼 글자와 파일 탭 포커스는 TASK-01, 입력창 테두리는 보류(8절) |
| 미저장 질문의 버튼 수, 삭제 확인 버튼의 색 | 확정. 버튼 셋 예외(4.1), 색 맞추기는 TASK-01(8절) |
| "저장"의 아이콘 | 확정. 아이콘 없이 글자만 쓴다 |
| 한글 글꼴 | 확정. 지정하지 않는다 |
| `style.css` 이름 변경과 원고 표시 규칙 분리 | 확정. 지금 하지 않고 TASK-15에서 함께 한다 |
| 아이콘 세트, 토스트 | 확정. Heroicons 유지, 토스트 미도입(5절, 4.2) |
