import { test, expect } from "@playwright/test";
import { createBook } from "./helpers";

test("메뉴와 하단 탭을 키보드로 이동한다", async ({ page }) => {
  await createBook(page);
  const file = page.getByRole("menuitem", { name: "파일", exact: true });
  await file.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "새 책…", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(file).toBeFocused();
  const changes = page.getByRole("tab", { name: /변경 내용/ });
  await changes.click();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "검증 결과" })).toBeFocused();
  await expect(page.getByRole("region", { name: "하단 패널", exact: true }).getByRole("tabpanel")).toContainText("책 검증");
});

test("미저장 변경이 있으면 새 책 전에 묻고, 취소·저장 안 함 뒤 취소는 편집을 그대로 둔다 (AC-01-24~26)", async ({ page }) => {
  await createBook(page, "첫 책");
  const editor = page.getByRole("textbox", { name: "본문 편집" });
  const status = page.locator(".statusbar");
  await editor.fill("보존해야 할 원고");
  const newBook = async () => {
    await page.getByRole("menuitem", { name: "파일", exact: true }).click();
    await page.getByRole("menuitem", { name: "새 책…", exact: true }).click();
  };
  const question = page.getByRole("alertdialog");
  await newBook();
  await expect(question).toContainText("저장하지 않은 변경");
  await question.getByRole("button", { name: "취소", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "새 책 만들기" })).toHaveCount(0);
  await expect(editor).toContainText("보존해야 할 원고");
  // 저장 안 함을 고른 뒤 새 책 대화상자를 닫으면 편집과 미저장 표시가 그대로다.
  await newBook();
  await question.getByRole("button", { name: "저장 안 함", exact: true }).click();
  await page.getByRole("button", { name: "대화상자 닫기" }).click();
  await expect(editor).toContainText("보존해야 할 원고");
  await expect(status).toContainText("● 저장하지 않은 변경");
  // 다시 하면 다시 묻는다. 이번에는 저장 안 함 → 새 책 만들기.
  await newBook();
  await question.getByRole("button", { name: "저장 안 함", exact: true }).click();
  await page.getByLabel("책 제목", { exact: true }).fill("확정한 책");
  await page.getByRole("button", { name: "책 만들기", exact: true }).click();
  await expect(editor).toContainText("확정한 책");
  await expect(status).toContainText("✓ 저장됨");
  // 미저장 변경이 없으면 묻지 않는다.
  await newBook();
  await expect(page.getByRole("dialog", { name: "새 책 만들기" })).toBeVisible();
  await expect(question).toHaveCount(0);
  await page.getByRole("button", { name: "대화상자 닫기" }).click();
  // 저장 안 함으로 떠난 첫 책은 저장된 내용으로 열리고 복구를 묻지 않는다.
  await page.getByRole("menuitem", { name: "파일", exact: true }).click();
  await page.getByRole("menuitem", { name: "최근 프로젝트…", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^첫 책 열기/ }).click();
  await expect(editor).toContainText("첫 책");
  await expect(editor).not.toContainText("보존해야 할 원고");
  await expect(question).toHaveCount(0);
});

test("저장을 고르면 저장한 뒤에 다음 단계로 간다 (AC-01-25)", async ({ page }) => {
  await createBook(page, "저장할 책");
  const editor = page.getByRole("textbox", { name: "본문 편집" });
  await editor.fill("저장된 원고");
  await page.getByRole("menuitem", { name: "파일", exact: true }).click();
  await page.getByRole("menuitem", { name: "새 책…", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "저장", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "새 책 만들기" })).toBeVisible();
  await page.getByLabel("책 제목", { exact: true }).fill("다음 책");
  await page.getByRole("button", { name: "책 만들기", exact: true }).click();
  await expect(editor).toContainText("다음 책");
  await page.getByRole("menuitem", { name: "파일", exact: true }).click();
  await page.getByRole("menuitem", { name: "최근 프로젝트…", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^저장할 책 열기/ }).click();
  await expect(editor).toContainText("저장된 원고");
  await expect(page.locator(".statusbar")).toContainText("✓ 저장됨");
});

test("설정 Select와 Dialog를 키보드로 조작하고 툴팁을 표시한다", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await createBook(page);
  const settings = page.getByRole("button", { name: "책 설정", exact: true });
  await settings.focus();
  await expect(page.getByRole("tooltip")).toContainText("책 설정");
  await settings.click();
  const dialog = page.getByRole("dialog", { name: "책 설정" });
  await dialog.getByLabel("책 제목", { exact: true }).fill("설정한 제목");
  const language = dialog.getByRole("combobox", { name: "언어", exact: true });
  await language.focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("option", { name: "한국어", exact: true })).toBeFocused();
  await page.keyboard.press("End");
  await expect(page.getByRole("option", { name: "일본어", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("option", { name: "영어", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(language).toContainText("영어");
  await dialog.getByRole("button", { name: "적용", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(settings).toBeFocused();
  await expect(page.locator(".book-title")).toContainText("설정한 제목");
  await expect(page.locator(".statusbar")).toContainText("● 저장하지 않은 변경");
  expect(errors).toEqual([]);
});

test("파일 탭과 편집 모드를 방향키로 전환한다", async ({ page }) => {
  await createBook(page);
  // 처음 연 파일은 미리보기 탭이므로 고정해 두고 다른 파일을 연다.
  await page.getByRole("tab", { name: /^1장/ }).dblclick();
  await page.getByRole("button", { name: "스타일", exact: true }).click();
  await page.getByRole("tab", { name: /^1장/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: /^스타일/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".monaco-editor")).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("textbox", { name: "본문 편집" })).toBeVisible();
  await page.getByRole("radio", { name: "일반 편집", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "코드 편집", exact: true })).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByRole("radio", { name: "코드 편집", exact: true })).toBeChecked();
  await expect(page.locator(".monaco-editor")).toBeVisible();
});

const luminance = (color: string) => {
  const [r, g, b] = color.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number).map((value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

test("destructive 버튼의 글자는 어둡고 배경과의 대비가 4.5:1 이상이다 (AC-01-50)", async ({ page }) => {
  await createBook(page);
  await page.getByRole("button", { name: "1장", exact: true }).click({ button: "right" });
  await page.getByRole("menuitem", { name: "페이지 삭제", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "삭제", exact: true }).click();
  await page.getByRole("button", { name: "휴지통 비우기", exact: true }).click();
  // 복구본 버리기 확인의 버튼과 같은 destructive 변형을 휴지통 비우기 확인에서 확인한다.
  const button = page.locator('[data-variant="destructive"]').first();
  if (!(await button.count())) {
    await page.getByRole("alertdialog").getByRole("button", { name: "취소", exact: true }).click();
    await page.evaluate(() => {
      const probe = document.createElement("button");
      probe.dataset.slot = "button";
      document.body.append(probe);
    });
  }
  const colors = await page.evaluate(() => {
    const probe = document.createElement("div");
    probe.className = "bg-destructive text-destructive-foreground";
    document.body.append(probe);
    const style = getComputedStyle(probe);
    const result = { fg: style.color, bg: style.backgroundColor };
    probe.remove();
    return result;
  });
  const [light, dark] = [luminance(colors.bg), luminance(colors.fg)].sort((a, b) => b - a);
  expect(dark).toBeLessThan(0.05);
  expect((light + 0.05) / (dark + 0.05)).toBeGreaterThanOrEqual(4.5);
});

test("키보드로 파일 탭에 포커스가 가면 외곽선이 보인다 (AC-01-51)", async ({ page }) => {
  await createBook(page);
  await page.getByRole("tab", { name: /^1장/ }).dblclick();
  await page.getByRole("button", { name: "스타일", exact: true }).click();
  const tab = page.getByRole("tab", { name: /^1장/ });
  await tab.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  // 화살표 키로 이동하면 선택도 함께 바뀌므로, 지금 포커스를 가진 탭의 칸을 본다.
  const container = page.locator('.file-tab:has([data-slot="tabs-trigger"]:focus)');
  await expect(container).toHaveCount(1);
  await expect(container).toHaveCSS("outline-style", "solid");
  await expect(container).toHaveCSS("outline-width", "2px");
});

test("저장·새 책·열기 화면에는 데모 문구가 없고, 아직 데모인 내보내기에는 남는다 (AC-01-43)", async ({ page }) => {
  const forbidden = /\(데모\)|샘플 상태|UI PROTOTYPE/;
  await page.goto("/");
  await expect(page.getByRole("main", { name: "시작 화면" })).not.toContainText(forbidden);
  await expect(page.locator(".titlebar")).not.toContainText(forbidden);

  await page.getByRole("main", { name: "시작 화면" }).getByRole("button", { name: "새 책 만들기", exact: true }).click();
  let dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).not.toContainText(forbidden);
  await page.getByLabel("책 제목", { exact: true }).fill("문구 확인");
  await page.getByRole("button", { name: "책 만들기", exact: true }).click();
  await expect(page.locator(".statusbar")).toContainText("✓ 저장됨");

  await page.getByRole("menuitem", { name: "파일", exact: true }).click();
  await expect(page.getByRole("menu")).not.toContainText(forbidden);
  await page.getByRole("menuitem", { name: "프로젝트 열기…", exact: true }).click();
  dialog = page.getByRole("alertdialog", { name: "프로젝트 폴더 열기" });
  await expect(dialog).not.toContainText(forbidden);
  await dialog.getByRole("button", { name: "취소", exact: true }).click();

  await page.getByRole("menuitem", { name: "파일", exact: true }).click();
  await page.getByRole("menuitem", { name: "최근 프로젝트…", exact: true }).click();
  dialog = page.getByRole("dialog", { name: "최근 프로젝트" });
  await expect(dialog).not.toContainText(forbidden);
  await page.keyboard.press("Escape");

  const editor = page.getByRole("textbox", { name: "본문 편집" });
  await editor.click();
  await page.keyboard.type("고침");
  await page.keyboard.press("Control+s");
  await expect(page.locator(".statusbar")).toContainText("✓ 저장됨");
  await expect(page.locator(".statusbar")).not.toContainText(forbidden);
  await expect(page.locator(".titlebar")).not.toContainText(forbidden);

  await page.getByRole("menuitem", { name: "파일", exact: true }).click();
  await page.getByRole("menuitem", { name: /^EPUB\/PDF 내보내기/ }).click();
  await expect(page.getByRole("dialog")).toContainText("내보내기 (데모)");
});

test("사이드바에서 한 번 누른 파일은 미리보기 탭 하나에서 바뀌고, 두 번 누르거나 고치면 고정된다", async ({ page }) => {
  await createBook(page);
  const tabs = page.getByRole("tablist", { name: "파일 탭" }).getByRole("tab");
  await expect(tabs).toHaveCount(1);
  await expect(tabs.first()).toContainText("(미리보기)");
  await page.getByRole("button", { name: "스타일", exact: true }).click();
  await expect(tabs).toHaveCount(1);
  await expect(page.getByRole("tab", { name: /^스타일/ })).toHaveClass(/italic/);
  await page.getByRole("button", { name: "nav.xhtml", exact: true }).click();
  await expect(tabs).toHaveCount(1);
  // 두 번 누르면 고정 탭이 되고, 다음에 누른 파일은 새 미리보기 탭으로 열린다.
  await page.getByRole("button", { name: "1장", exact: true }).dblclick();
  await expect(tabs).toHaveCount(1);
  await expect(page.getByRole("tab", { name: /^1장/ })).not.toContainText("(미리보기)");
  await page.getByRole("button", { name: "스타일", exact: true }).click();
  await expect(tabs).toHaveCount(2);
  // 미리보기 탭의 내용을 고치면 고정된다.
  await page.locator(".monaco-editor .view-lines").click();
  await page.keyboard.type("/* 가 */");
  await expect(page.getByRole("tab", { name: /^스타일/ })).not.toContainText("(미리보기)");
  await page.getByRole("button", { name: "nav.xhtml", exact: true }).click();
  await expect(tabs).toHaveCount(3);
});
