import { test, expect } from "@playwright/test";
import { addPage, createBook, deleteItem, save } from "./helpers";

test("삭제한 페이지의 편집 내용과 위치를 복원한다 (AC-01-38)", async ({ page }) => {
  await createBook(page);
  await addPage(page);
  await save(page);
  await page.getByRole("button", { name: "1장", exact: true }).click();
  const editor = page.getByRole("textbox", { name: "본문 편집" });
  await editor.fill("휴지통에서도 보존할 원고");
  // 복원 자리는 휴지통 항목까지 포함한 순서 목록으로 찾으므로 지운 순서와 같은 순서로 복원해도 원래 순서다(design.md 5.5).
  for (const name of ["2장", "1장"]) await deleteItem(page, name);
  await page.getByRole("button", { name: "2장 복원", exact: true }).click();
  await page.getByRole("button", { name: "1장 복원", exact: true }).click();
  await expect(editor).toContainText("휴지통에서도 보존할 원고");
  await expect(page.locator(".page-explorer .tree-file").nth(0)).toHaveAccessibleName("1장");
  await expect(page.locator(".page-explorer .tree-file").nth(1)).toHaveAccessibleName("2장");
  await expect(page.getByText("휴지통이 비어 있습니다.", { exact: true })).toBeVisible();
  // 복원 직후에는 미저장 표시가 없다(삭제할 때의 편집 내용이 파일로 돌아옴).
  await expect(page.locator(".statusbar")).toContainText("✓ 저장됨");
});

test("휴지통 우클릭 메뉴의 영구 삭제는 선택한 항목에만 적용한다", async ({ page }) => {
  await createBook(page);
  await addPage(page);
  for (const name of ["1장", "2장"]) await deleteItem(page, name);
  const first = page.getByRole("group", { name: "휴지통: 1장", exact: true });
  await first.focus();
  await page.keyboard.press("Shift+F10");
  await expect(page.getByRole("menuitem", { name: "현재 책으로 복원" })).toHaveCount(0);
  await page.getByRole("menuitem", { name: "영구 삭제", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toContainText("1장");
  await page.getByRole("alertdialog").getByRole("button", { name: "취소", exact: true }).click();
  await expect(first).toBeVisible();
  await page.getByRole("button", { name: "1장 영구 삭제", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "영구 삭제", exact: true }).click();
  await expect(first).toHaveCount(0);
  await expect(page.getByRole("button", { name: "2장 복원", exact: true })).toBeVisible();
});

test("복원할 경로가 차 있어도 새 항목과 기존 원고를 모두 보존한다", async ({ page }) => {
  await createBook(page);
  const editor = page.getByRole("textbox", { name: "본문 편집" });
  await editor.fill("원래 페이지 내용");
  await deleteItem(page, "1장");
  await addPage(page);
  await editor.fill("같은 이름의 새 페이지");
  await page.getByRole("button", { name: "1장 복원", exact: true }).click();
  await expect(editor).toContainText("원래 페이지 내용");
  // 새 페이지(저장 전, 읽기 순서 맨 앞에 들어갈 예정)와 복원한 페이지, 목차 문서.
  const pages = page.locator(".page-explorer .tree-file");
  await expect(pages).toHaveCount(3);
  await pages.nth(0).click();
  await expect(editor).toContainText("같은 이름의 새 페이지");
  await pages.nth(1).click();
  await expect(editor).toContainText("원래 페이지 내용");
});

test("CSS를 복원하고 휴지통 비우기는 확인 후에만 실행한다", async ({ page }) => {
  await createBook(page);
  await deleteItem(page, "스타일", "CSS");
  await page.getByRole("button", { name: "휴지통 비우기", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "취소", exact: true }).click();
  await page.getByRole("button", { name: "스타일 복원", exact: true }).click();
  await expect(page.getByRole("button", { name: "스타일", exact: true })).toBeVisible();
  await expect(page.locator(".monaco-editor")).toBeVisible();
  await deleteItem(page, "스타일", "CSS");
  await page.getByRole("button", { name: "휴지통 비우기", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "영구 삭제", exact: true }).click();
  await expect(page.getByRole("button", { name: "스타일 복원", exact: true })).toHaveCount(0);
  await expect(page.getByText("휴지통이 비어 있습니다.", { exact: true })).toBeVisible();
});
