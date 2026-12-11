import { test, expect } from "@playwright/test";
import { addPage, createBook, deleteItem, save } from "./helpers";

test("페이지를 추가하고 현재 원고를 독립된 페이지로 복제한다", async ({ page }) => {
  await createBook(page);
  await page.locator(".page-explorer summary").click();
  await addPage(page);
  const added = page.getByRole("button", { name: "2장", exact: true });
  await expect(added).toBeVisible();
  const editor = page.getByRole("textbox", { name: "본문 편집" });
  await editor.fill("새 페이지에 쓴 원고");
  await added.click({ button: "right" });
  await page.getByRole("menuitem", { name: "페이지 복제", exact: true }).click();
  await expect(page.getByRole("tab", { name: /2장 복사본/ })).toHaveAttribute("aria-selected", "true");
  await expect(editor).toContainText("새 페이지에 쓴 원고");
  await editor.fill("복제본만 수정");
  await added.click();
  await expect(editor).toContainText("새 페이지에 쓴 원고");
  await added.click({ button: "right" });
  await page.getByRole("menuitem", { name: "다음에 페이지 추가", exact: true }).click();
  // 본문 목록: 1장, 2장, (2장 뒤에 넣은) 4장, 2장 복사본, 목차 문서.
  await expect(page.locator(".page-explorer .tree-file").nth(2)).toHaveAccessibleName("4장");
});

test("삭제를 취소하면 원고를 유지하고 확정하면 탭과 변경 목록에 반영한다", async ({ page }) => {
  await createBook(page);
  await addPage(page);
  await page.getByRole("button", { name: "내보내기", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "내보내기 (데모)" }).click();
  const first = page.getByRole("button", { name: "1장", exact: true });
  await first.click();
  const editor = page.getByRole("textbox", { name: "본문 편집" });
  await editor.fill("삭제 확인 중 보존할 내용");
  await first.click({ button: "right" });
  await page.getByRole("menuitem", { name: "페이지 삭제", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "취소", exact: true }).click();
  await expect(editor).toContainText("삭제 확인 중 보존할 내용");
  await deleteItem(page, "1장");
  await expect(page.getByRole("tab", { name: /^1장/ })).toHaveCount(0);
  await expect(editor).toContainText("새 페이지");
  await page.getByRole("tab", { name: /변경 내용/ }).click();
  await expect(page.locator(".diff-file").filter({ hasText: "1장" })).toContainText("삭제");
  // 2장은 아직 저장하지 않은 새 파일이다.
  await expect(page.locator(".statusbar")).toContainText("저장하지 않은 변경");
});

test("키보드 메뉴로 마지막 페이지까지 삭제한 뒤 다시 추가할 수 있다", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await createBook(page);
  await addPage(page);
  await page.getByRole("button", { name: "스타일", exact: true }).click();
  for (const name of ["1장", "2장"]) {
    await page.getByRole("button", { name, exact: true }).focus();
    await page.keyboard.press("Shift+F10");
    await page.getByRole("menuitem", { name: "페이지 삭제", exact: true }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "삭제", exact: true }).click();
    await expect(page.getByRole("button", { name, exact: true })).toHaveCount(0);
    await expect(page.getByRole("tab", { name: /^스타일/ })).toHaveAttribute("aria-selected", "true");
  }
  await page.getByRole("button", { name: "항목 추가", exact: true }).click();
  await page.getByRole("menuitem", { name: "책 페이지", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "본문 편집" })).toContainText("새 페이지");
  await expect(page.getByRole("button", { name: "1장", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("본문 파일이 하나도 없는 책도 저장하고 다시 열며, 빈 상태 안내를 보여 준다 (AC-01-22)", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await createBook(page);
  await deleteItem(page, "1장");
  await save(page);
  await page.reload();
  await expect(page.locator(".book-title")).toContainText("이야기의 시작");
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(page.getByText("페이지가 없습니다. 책 제목 옆 + 버튼으로 추가하세요.", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "1장", exact: true })).toHaveCount(0);
  const closers = page.locator(".file-tab").getByRole("button", { name: /닫기$/ });
  while (await closers.count()) await closers.first().click();
  await expect(page.locator(".welcome")).toContainText("책 탐색기에서 파일을 고르세요");
  await expect(page.locator(".welcome").getByRole("button", { name: "새 책 만들기" })).toHaveCount(0);
  expect(errors).toEqual([]);
});
