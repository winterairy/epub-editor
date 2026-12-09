import { test, expect } from "@playwright/test";
import { createBook, save } from "./helpers";

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=", "base64");

test("추가할 수 있는 종류는 본문·스타일·이미지뿐이고 CSS는 종류별 메뉴로 관리한다 (AC-01-44)", async ({ page }) => {
  await createBook(page);
  const add = page.getByRole("button", { name: "항목 추가", exact: true });
  await expect(page.locator(".project-name").getByRole("button", { name: "항목 추가" })).toBeVisible();
  await add.click();
  await expect(page.getByRole("menuitem")).toHaveText([" 책 페이지", " CSS", " 이미지…"]);
  await page.getByRole("menuitem", { name: "CSS", exact: true }).click();
  const css = page.getByRole("button", { name: "스타일 2", exact: true });
  await expect(css).toBeVisible();
  await expect(page.locator(".monaco-editor")).toBeVisible();
  await css.click({ button: "right" });
  await expect(page.getByRole("menuitem", { name: "다음에 페이지 추가" })).toHaveCount(0);
  await page.getByRole("menuitem", { name: "CSS 복제", exact: true }).click();
  await expect(page.getByRole("button", { name: "스타일 2 복사본", exact: true })).toBeVisible();
  await page.locator("summary").filter({ hasText: /^스타일$/ }).click({ button: "right" });
  await page.getByRole("menuitem", { name: "CSS 추가", exact: true }).click();
  await expect(page.getByRole("button", { name: "스타일 3", exact: true })).toBeVisible();
  // 텍스트 파일용 "파일" 묶음이 없다.
  await expect(page.locator(".sidebar summary")).toHaveText(["본문", "스타일", "이미지", /휴지통/]);
  // 저장하면 새 CSS가 파일로 생기고 미저장 표시가 사라진다.
  await save(page);
  await expect(page.getByRole("tab", { name: /^스타일 3/ })).not.toContainText("●");
});

test("읽기 순서 밖의 XHTML(목차 문서)은 메뉴에 삭제가 없다 (AC-01-55)", async ({ page }) => {
  await createBook(page);
  const nav = page.getByRole("button", { name: "nav.xhtml", exact: true });
  await nav.focus();
  await page.keyboard.press("Shift+F10");
  await expect(page.getByRole("menuitem", { name: "페이지 열기", exact: true })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "페이지 삭제", exact: true })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "1장", exact: true }).click({ button: "right" });
  await expect(page.getByRole("menuitem", { name: "페이지 삭제", exact: true })).toBeVisible();
});

test("이미지를 추가하면 저장 전까지 대기하고, 휴지통으로 옮기고 복원할 수 있다 (AC-01-21, 38)", async ({ page }) => {
  await createBook(page);
  await page.getByRole("button", { name: "항목 추가", exact: true }).click();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("menuitem", { name: "이미지…", exact: true }).click();
  await (await chooser).setFiles({ name: "cover.png", mimeType: "image/png", buffer: PNG });
  const image = page.getByRole("button", { name: "cover.png", exact: true });
  await expect(image).toBeVisible();
  await expect(page.getByRole("img", { name: "cover.png", exact: true })).toBeVisible();
  await expect(page.locator(".statusbar")).toContainText("● 저장하지 않은 변경");
  await image.click({ button: "right" });
  await expect(page.getByRole("menuitem", { name: "페이지 복제", exact: true })).toHaveCount(0);
  await expect(page.getByRole("menuitem", { name: "이미지 복제", exact: true })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await save(page);
  await image.click({ button: "right" });
  await page.getByRole("menuitem", { name: "이미지 삭제", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "삭제", exact: true }).click();
  await expect(image).toHaveCount(0);
  await page.getByRole("button", { name: "cover.png 복원", exact: true }).click();
  await expect(image).toBeVisible();
  await expect(page.getByRole("img", { name: "cover.png", exact: true })).toBeVisible();
  await expect(page.locator(".statusbar")).toContainText("✓ 저장됨");
  // 다시 열어도 이미지 파일이 프로젝트 폴더에 있다.
  await page.reload();
  await page.getByRole("button", { name: "cover.png", exact: true }).click();
  await expect(page.getByRole("img", { name: "cover.png", exact: true })).toBeVisible();
});

test("지원하지 않는 이미지 형식은 추가하지 않고 안내한다", async ({ page }) => {
  await createBook(page);
  await page.getByRole("button", { name: "항목 추가", exact: true }).click();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("menuitem", { name: "이미지…", exact: true }).click();
  await (await chooser).setFiles({ name: "not-image.png", mimeType: "image/png", buffer: Buffer.from("<script>alert(1)</script>") });
  await expect(page.locator(".statusbar")).toContainText("이미지를 선택하세요");
  await expect(page.getByRole("button", { name: "not-image.png", exact: true })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: /^1장/ })).toHaveAttribute("aria-selected", "true");
});
