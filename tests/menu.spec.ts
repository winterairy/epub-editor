import { test, expect } from "@playwright/test";
import { createBook } from "./helpers";

// 앱 메뉴와 단축키(shared/menu.ts). Electron과 같은 코드가 브라우저 UI 모드에서도 돈다.

test("단축키는 코드 편집기 안에서도 앱 명령으로 간다", async ({ page }) => {
  await createBook(page);
  await page.getByRole("radio", { name: "코드 편집", exact: true }).click();
  await page.locator(".monaco-editor textarea").focus();
  const sidebar = page.getByRole("button", { name: "1장", exact: true });
  await expect(sidebar).toBeVisible();
  await page.keyboard.press("Control+b");
  await expect(sidebar).toBeHidden();
  await page.keyboard.press("Control+b");
  await expect(sidebar).toBeVisible();
  await page.keyboard.type("가");
  await page.keyboard.press("Control+s");
  await expect(page.locator(".statusbar")).toContainText("✓ 저장됨");
});

test("F10이나 Alt만 누르면 앱 메뉴로 가고 방향키로 움직인다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("main", { name: "시작 화면" })).toBeVisible();
  const file = page.getByRole("menuitem", { name: "파일", exact: true });
  await page.keyboard.press("F10");
  await expect(file).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("menuitem", { name: "편집", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await page.locator("body").click({ position: { x: 600, y: 400 } });
  await page.keyboard.press("Alt");
  await expect(file).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "최근 프로젝트…" })).toBeVisible();
  // 브라우저가 가져가는 단축키는 표시하지 않고, 종료는 데스크톱 앱에만 있다.
  await expect(page.getByRole("menuitem", { name: "EPUB 열기…" })).not.toContainText("Ctrl");
  await expect(page.getByRole("menuitem", { name: "종료" })).toHaveCount(0);
});
