import { test, expect, type Page } from "@playwright/test";
import { strToU8, zipSync } from "fflate";
import { createBook } from "./helpers";

// 코드 편집(TASK-04 단위 12, design.md 7.5·7.8): 문법 오류 표시, 문서 정렬, 읽기 순서 밖 문서. 브라우저 UI 모드.

const xhtml = (body: string) =>
  `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml">\n<head>\n<title>t</title>\n</head>\n<body>\n${body}\n</body>\n</html>\n`;
const OPF = `<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">urn:uuid:code</dc:identifier><dc:title>코드 시험</dc:title><dc:language>ko</dc:language></metadata><manifest><item id="a" href="a.xhtml" media-type="application/xhtml+xml"/><item id="poem" href="poem.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="a"/><itemref idref="poem"/></spine></package>`;
const epub = () => Buffer.from(zipSync({
  mimetype: [strToU8("application/epub+zip"), { level: 0 }],
  "META-INF/container.xml": strToU8(`<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`),
  "OEBPS/content.opf": strToU8(OPF),
  "OEBPS/a.xhtml": strToU8(xhtml(`<div class="box"><h1>제목</h1><p>첫 <b>문장</b></p></div>`)),
  "OEBPS/poem.xhtml": strToU8(xhtml(`<div style="white-space: pre-wrap"><p>시  한 줄</p></div>`)),
}));

async function openBook(page: Page) {
  await page.goto("/");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("main", { name: "시작 화면" }).getByRole("button", { name: "EPUB 열기", exact: true }).click();
  await (await chooser).setFiles({ name: "코드 시험.epub", mimeType: "application/epub+zip", buffer: epub() });
  await page.getByRole("dialog", { name: "EPUB 열기" }).getByRole("button", { name: "열기", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "본문 편집" })).toContainText("첫 문장");
}
const lines = (page: Page) => page.locator(".monaco-editor .view-lines .view-line");
const errorMark = (page: Page) => page.locator(".monaco-editor .squiggly-error");

test("코드 편집에서 XML 문법 오류를 표시하고, 오류가 있으면 일반 편집으로 바꿀 수 없으며 저장은 된다 (AC-04-19~21)", async ({ page }) => {
  await createBook(page);
  await page.getByRole("radio", { name: "코드 편집", exact: true }).click();
  await expect(lines(page).first()).toBeVisible();
  await expect(errorMark(page)).toHaveCount(0);
  await page.locator(".monaco-editor .view-lines").click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("<b ");
  await expect(errorMark(page).first()).toBeVisible();
  await page.getByRole("radio", { name: "일반 편집", exact: true }).click();
  await expect(page.locator(".statusbar")).toContainText("XHTML 문법 오류");
  await expect(page.locator(".monaco-editor")).toBeVisible();
  await page.keyboard.press("Control+s");
  await expect(page.locator(".statusbar")).toContainText("XHTML 문법 오류가 있는 채로 저장한 파일: 1장");
  // 고치면 표시가 사라진다.
  await page.locator(".monaco-editor .view-lines").click();
  await page.keyboard.press("Control+End");
  for (let i = 0; i < 3; i++) await page.keyboard.press("Backspace");
  await expect(errorMark(page)).toHaveCount(0);
});

test("CSS 문법 오류의 위치가 표시된다 (AC-04-24, 25)", async ({ page }) => {
  await createBook(page);
  await page.getByRole("button", { name: "스타일", exact: true }).click();
  // CSS 파일에는 일반 편집 전환이 없다(코드 편집으로만 열림).
  await expect(page.getByRole("radio", { name: "일반 편집", exact: true })).toHaveCount(0);
  await page.locator(".monaco-editor .view-lines").click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("\np { color: ; ");
  await expect(page.locator(".monaco-editor .squiggly-error, .monaco-editor .squiggly-warning").first()).toBeVisible({ timeout: 10_000 });
});

test("문서 정렬은 본문 안쪽만 블록마다 줄을 나누고, 공백의 뜻을 바꾸는 CSS가 있으면 하지 않는다 (AC-04-27, 29)", async ({ page }) => {
  await openBook(page);
  await page.getByRole("radio", { name: "코드 편집", exact: true }).click();
  await page.locator(".monaco-editor .view-lines").click();
  await page.keyboard.press("Shift+Alt+F");
  await expect(lines(page).filter({ hasText: /^\s*<h1>제목<\/h1>$/ })).toHaveCount(1);
  await expect(lines(page).filter({ hasText: /^\s*<p>첫\s<b>문장<\/b><\/p>$/ })).toHaveCount(1);
  await expect(lines(page).filter({ hasText: /^<\?xml\sversion="1.0"\sencoding="utf-8"\?>$/ })).toHaveCount(1);
  await page.getByRole("button", { name: "poem.xhtml", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "코드 편집 전용" })).toContainText("white-space");
  const before = await page.locator(".monaco-editor .view-lines").innerText();
  await page.locator(".monaco-editor .view-lines").click();
  await page.keyboard.press("Shift+Alt+F");
  await expect(page.locator(".statusbar")).toContainText("문서 정렬을 하지 않았습니다");
  expect(await page.locator(".monaco-editor .view-lines").innerText()).toBe(before);
});

test("읽기 순서 밖의 XHTML(목차 문서)은 코드 편집 전용이고 이유를 알린다 (AC-14-29)", async ({ page }) => {
  await createBook(page);
  await page.getByRole("button", { name: "nav.xhtml", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "코드 편집 전용" })).toContainText("읽기 순서 밖의 문서");
  await expect(page.locator(".monaco-editor")).toBeVisible();
});
