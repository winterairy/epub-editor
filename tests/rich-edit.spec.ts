import { test, expect, type Page } from "@playwright/test";
import { strToU8, zipSync } from "fflate";

// 남이 만든 EPUB의 본문을 일반 편집으로 고칠 때의 보존과 차단(TASK-04, design.md 7절). 브라우저 UI 모드.

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const xhtml = (body: string) =>
  `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">\n<head>\n<title>t</title>\n<link href="../Styles/book.css" rel="stylesheet" type="text/css"/>\n</head>\n<body>\n${body}\n</body>\n</html>\n`;
const COVER = xhtml(`<h1 class="hidden" epub:type="title">표지</h1>\n<div style="margin:0"><img alt="cover" src="../Images/cover.png"/></div>\n<p class="lead">첫 <b>문장</b></p>`);
const TABLE = xhtml(`<p>표가 있는 쪽</p>\n<table><tr><td>칸</td></tr></table>`);
const OPF = `<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">urn:uuid:rich</dc:identifier><dc:title>보존 시험</dc:title><dc:language>ko</dc:language></metadata><manifest><item id="c1" href="Text/cover.xhtml" media-type="application/xhtml+xml"/><item id="c2" href="Text/table.xhtml" media-type="application/xhtml+xml"/><item id="css" href="Styles/book.css" media-type="text/css"/><item id="img" href="Images/cover.png" media-type="image/png"/></manifest><spine><itemref idref="c1"/><itemref idref="c2"/></spine></package>`;
const epub = () => Buffer.from(zipSync({
  mimetype: [strToU8("application/epub+zip"), { level: 0 }],
  "META-INF/container.xml": strToU8(`<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`),
  "OEBPS/content.opf": strToU8(OPF),
  "OEBPS/Text/cover.xhtml": strToU8(COVER),
  "OEBPS/Text/table.xhtml": strToU8(TABLE),
  "OEBPS/Styles/book.css": strToU8(".lead { color: gray }"),
  "OEBPS/Images/cover.png": PNG,
}));

async function openBook(page: Page) {
  await page.goto("/");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("main", { name: "시작 화면" }).getByRole("button", { name: "EPUB 열기", exact: true }).click();
  await (await chooser).setFiles({ name: "보존 시험.epub", mimeType: "application/epub+zip", buffer: epub() });
  await page.getByRole("dialog", { name: "EPUB 열기" }).getByRole("button", { name: "열기", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "본문 편집" })).toContainText("첫 문장");
}
const codeText = (page: Page) => page.locator(".monaco-editor .view-lines").innerText();
const dirtyTabs = (page: Page) => page.getByRole("tab").filter({ hasText: "●" });

test("이미지가 든 본문을 일반 편집으로 열면 이미지가 보이고, 열기·전환만으로는 바뀌지 않는다 (AC-04-05, 07)", async ({ page }) => {
  await openBook(page);
  const editor = page.getByRole("textbox", { name: "본문 편집" });
  await expect(editor.getByRole("img", { name: "cover" })).toHaveAttribute("src", /^blob:/);
  for (let round = 0; round < 3; round++) {
    await page.getByRole("radio", { name: "코드 편집", exact: true }).click();
    await expect(page.locator(".monaco-editor")).toBeVisible();
    await page.getByRole("radio", { name: "일반 편집", exact: true }).click();
    await expect(editor).toContainText("첫 문장");
  }
  await expect(dirtyTabs(page)).toHaveCount(0);
  await page.getByRole("button", { name: "미리보기" }).click();
  await expect(page.getByRole("complementary", { name: "책 미리보기" }).locator("img")).toHaveAttribute("src", /^blob:/);
});

test("일반 편집으로 한 글자 고쳐도 속성·묶음·이미지 경로가 그대로 남는다 (AC-04-01~04)", async ({ page }) => {
  await openBook(page);
  await page.getByRole("textbox", { name: "본문 편집" }).getByText("첫").click();
  await page.keyboard.press("End");
  await page.keyboard.type("!");
  await expect(dirtyTabs(page)).toHaveCount(1);
  await page.getByRole("radio", { name: "코드 편집", exact: true }).click();
  const code = (await codeText(page)).replace(/\u00a0/g, " ");
  expect(code).toContain(`<link href="../Styles/book.css" rel="stylesheet" type="text/css"/>`);
  expect(code).toContain(`<h1 class="hidden" epub:type="title">표지</h1>`);
  expect(code).toContain(`<div style="margin:0">`);
  expect(code).toContain(`<img alt="cover" src="../Images/cover.png"/>`);
  // 굵은 글자 끝에서 친 글자는 굵게 이어진다(편집기 동작).
  expect(code).toContain(`<p class="lead">첫 <b>문장!</b></p>`);
  // 글자를 지우면 원래 문자열로 돌아가 미저장 표시가 사라진다(7.6).
  await page.getByRole("radio", { name: "일반 편집", exact: true }).click();
  await page.getByRole("textbox", { name: "본문 편집" }).getByText("첫").click();
  await page.keyboard.press("End");
  await page.keyboard.press("Backspace");
  await expect(dirtyTabs(page)).toHaveCount(0);
});

test("지원하지 않는 요소가 있는 본문은 코드 편집으로 열고 이유를 알린다 (AC-04-11, 14, 15, 16)", async ({ page }) => {
  await openBook(page);
  // 열기 전에도 책 탐색기에서 코드 편집 전용인 파일을 구분해 보여 준다(AC-04-17).
  await expect(page.getByRole("button", { name: "table.xhtml", exact: true })).toContainText("코드 편집 전용");
  await expect(page.getByRole("button", { name: "cover.xhtml", exact: true })).not.toContainText("코드");
  await page.getByRole("button", { name: "table.xhtml", exact: true }).click();
  await expect(page.getByRole("tab", { name: /table\.xhtml/ })).toContainText("코드 편집 전용");
  const note = page.getByRole("status").filter({ hasText: "코드 편집 전용" });
  await expect(note).toContainText("<table> 요소");
  await expect(note).toContainText("10번째 줄");
  await expect(page.locator(".monaco-editor")).toBeVisible();
  await expect(page.getByRole("radio", { name: "코드 편집", exact: true })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("radio", { name: "일반 편집", exact: true }).click();
  await expect(page.locator(".statusbar")).toContainText("이 파일은 코드 편집으로만 고칠 수 있습니다");
  await expect(page.locator(".monaco-editor")).toBeVisible();
  await expect(dirtyTabs(page)).toHaveCount(0);
  // 코드 편집에서 이유를 없애면 저장하지 않아도 일반 편집으로 바꿀 수 있다(AC-04-15).
  await page.locator(".monaco-editor .view-lines").getByText("<table>").click();
  await page.keyboard.press("Home");
  await page.keyboard.press("Shift+End");
  await page.keyboard.press("Delete");
  await page.getByRole("radio", { name: "일반 편집", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "본문 편집" })).toContainText("표가 있는 쪽");
  await expect(note).toHaveCount(0);
  // 다른 파일은 그대로 일반 편집이 된다.
  await page.getByRole("button", { name: "cover.xhtml", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "본문 편집" })).toContainText("첫 문장");
});
