import { expect, type Page } from "@playwright/test";

// 브라우저 UI 모드에서 책을 하나 만들어 연다. 새 책은 본문 "1장"(chapter-001.xhtml), 목차 문서(nav.xhtml), "스타일"(style.css)을 가진다.
// 처음이면 시작 화면에서, 이미 책이 열려 있으면 파일 메뉴에서 만든다.
export async function createBook(page: Page, title = "이야기의 시작") {
  if (!page.url().startsWith("http")) {
    await page.goto("/");
    await page.getByRole("main", { name: "시작 화면" }).getByRole("button", { name: "새 책 만들기", exact: true }).click();
  } else {
    await page.getByRole("menuitem", { name: "파일", exact: true }).click();
    await page.getByRole("menuitem", { name: "새 책…", exact: true }).click();
  }
  await page.getByLabel("책 제목", { exact: true }).fill(title);
  await page.getByRole("button", { name: "책 만들기", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "본문 편집" })).toContainText(title);
  await expect(page.locator(".statusbar")).toContainText("✓ 저장됨");
}

// 책 제목 옆 + 메뉴로 본문 파일을 하나 더한다. 새 파일은 "2장", "3장" 순으로 이름이 붙는다.
export async function addPage(page: Page) {
  await page.getByRole("button", { name: "항목 추가", exact: true }).click();
  await page.getByRole("menuitem", { name: "책 페이지", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "본문 편집" })).toContainText("새 페이지");
}

export async function save(page: Page) {
  await page.keyboard.press("Control+s");
  await expect(page.locator(".statusbar")).toContainText("✓ 저장됨");
}

export async function deleteItem(page: Page, name: string, label = "페이지") {
  await page.getByRole("button", { name, exact: true }).click({ button: "right" });
  await page.getByRole("menuitem", { name: `${label} 삭제`, exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "삭제", exact: true }).click();
  await expect(page.getByRole("button", { name, exact: true })).toHaveCount(0);
}

/** 시작 화면의 "EPUB 열기"로 buffer를 골라 연다. 첫 본문에 expectText가 보일 때까지 기다린다. */
export async function openEpub(page: Page, name: string, buffer: Buffer, expectText: string) {
  await page.goto("/");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("main", { name: "시작 화면" }).getByRole("button", { name: "EPUB 열기", exact: true }).click();
  await (await chooser).setFiles({ name, mimeType: "application/epub+zip", buffer });
  await page.getByRole("dialog", { name: "EPUB 열기" }).getByRole("button", { name: "열기", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "본문 편집" })).toContainText(expectText);
}
