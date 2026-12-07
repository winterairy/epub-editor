import { test, expect } from "@playwright/test";

test("페이지를 추가하고 현재 원고를 독립된 페이지로 복제한다", async ({ page }) => {
  await page.goto("/");
  await page.locator('.page-explorer summary').click();
  await page.getByRole("button", { name: "항목 추가", exact: true }).click();
  await page.getByRole("menuitem", { name: "책 페이지", exact: true }).click();
  const added = page.getByRole("button", { name: "3장.xhtml", exact: true });
  await expect(added).toBeVisible();
  const editor = page.getByRole("textbox", { name: "본문 편집" });
  await editor.fill("새 페이지에 쓴 원고");
  await added.click({ button: "right" });
  await page.getByRole("menuitem", { name: "페이지 복제", exact: true }).click();
  await expect(page.getByRole("tab", { name: /3장 복사본.xhtml/ })).toHaveAttribute("aria-selected", "true");
  await expect(editor).toContainText("새 페이지에 쓴 원고");
  await editor.fill("복제본만 수정");
  await added.click();
  await expect(editor).toContainText("새 페이지에 쓴 원고");
  await added.click({ button: "right" });
  await page.getByRole("menuitem", { name: "다음에 페이지 추가", exact: true }).click();
  await expect(page.locator('.sidebar .tree-file').nth(3)).toHaveAccessibleName("4장.xhtml");
});

test("삭제를 취소하면 원고를 유지하고 확정하면 탭과 변경 목록에 반영한다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "내보내기", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "내보내기 (데모)" }).click();
  const first = page.getByRole("button", { name: "1장.xhtml", exact: true });
  await first.click();
  const editor = page.getByRole("textbox", { name: "본문 편집" });
  await editor.fill("삭제 확인 중 보존할 내용");
  await first.click({ button: "right" });
  await page.getByRole("menuitem", { name: "페이지 삭제", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "취소", exact: true }).click();
  await expect(editor).toContainText("삭제 확인 중 보존할 내용");
  await first.click({ button: "right" });
  await page.getByRole("menuitem", { name: "페이지 삭제", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "삭제", exact: true }).click();
  await expect(first).toHaveCount(0);
  await expect(page.getByRole("tab", { name: /1장.xhtml/ })).toHaveCount(0);
  await expect(editor).toContainText("다음 페이지");
  await page.getByRole("tab", { name: /변경 내용/ }).click();
  await expect(page.locator('.diff-file').filter({ hasText: '1장.xhtml' })).toContainText("삭제");
  await expect(page.locator('.statusbar')).toContainText("저장하지 않은 변경");
});

test("키보드 메뉴로 마지막 페이지까지 삭제한 뒤 다시 추가할 수 있다", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", { name: "스타일.css", exact: true }).click();
  for (const name of ["1장.xhtml", "2장.xhtml"]) {
    await page.getByRole("button", { name, exact: true }).focus();
    await page.keyboard.press("Shift+F10");
    await page.getByRole("menuitem", { name: "페이지 삭제", exact: true }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "삭제", exact: true }).click();
    await expect(page.getByRole("tab", { name: /스타일.css/ })).toHaveAttribute("aria-selected", "true");
  }
  await expect(page.getByText("페이지가 없습니다.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "항목 추가", exact: true }).click();
  await page.getByRole("menuitem", { name: "책 페이지", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "본문 편집" })).toContainText("새 페이지");
  await expect(page.getByRole("button", { name: "1장.xhtml", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
