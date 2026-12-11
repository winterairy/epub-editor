import { test, expect, type Page } from "@playwright/test";
import { strToU8, zipSync } from "fflate";

// EPUB 열기 화면(ui-project-storage.md S4). 브라우저 UI 모드에서 파일 선택을 흉내 낸다.

const CONTAINER = `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`;
const OPF = `<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">urn:uuid:ui</dc:identifier><dc:title>여름 산문집</dc:title><dc:language>ko</dc:language></metadata><manifest><item id="c1" href="ch1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>`;
const CHAPTER = `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>1</title></head><body><p>여름의 첫 문장</p></body></html>`;
const epub = () => Buffer.from(zipSync({
  mimetype: [strToU8("application/epub+zip"), { level: 0 }],
  "META-INF/container.xml": strToU8(CONTAINER),
  "OEBPS/content.opf": strToU8(OPF),
  "OEBPS/ch1.xhtml": strToU8(CHAPTER),
}));

async function chooseEpub(page: Page, trigger: () => Promise<unknown>, name: string, buffer: Buffer) {
  const chooser = page.waitForEvent("filechooser");
  await trigger();
  await (await chooser).setFiles({ name, mimeType: "application/epub+zip", buffer });
}
const startButton = (page: Page) => page.getByRole("main", { name: "시작 화면" }).getByRole("button", { name: "EPUB 열기", exact: true });

test("시작 화면에서 EPUB을 골라 위치를 확인하고 연다 (AC-14-01, 02, 27)", async ({ page }) => {
  await page.goto("/");
  await chooseEpub(page, () => startButton(page).click(), "여름 산문집.epub", epub());
  const dialog = page.getByRole("dialog", { name: "EPUB 열기" });
  await expect(dialog).toContainText("여름 산문집.epub");
  await expect(dialog.getByLabel("폴더 이름")).toHaveValue("여름 산문집");
  await expect(dialog.getByLabel("폴더 이름")).toBeFocused();
  await dialog.getByRole("button", { name: "열기", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "본문 편집" })).toContainText("여름의 첫 문장");
  await expect(page.locator(".statusbar")).toContainText("EPUB을 열었습니다");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("EPUB이 아니면 이유를 알리고 폴더를 만들지 않으며, 다른 EPUB을 고를 수 있다 (AC-14-16)", async ({ page }) => {
  await page.goto("/");
  await chooseEpub(page, () => startButton(page).click(), "가짜.epub", Buffer.from("ZIP이 아닙니다"));
  await page.getByRole("dialog", { name: "EPUB 열기" }).getByRole("button", { name: "열기", exact: true }).click();
  const failed = page.getByRole("dialog", { name: "EPUB을 열지 못했습니다" });
  await expect(failed.getByRole("alert")).toContainText("EPUB 파일이 아닙니다");
  await expect(failed.getByRole("alert")).toContainText("프로젝트 폴더는 만들지 않았고");
  await expect(failed.getByRole("button", { name: "다른 EPUB 고르기" })).toBeFocused();
  await chooseEpub(page, () => failed.getByRole("button", { name: "다른 EPUB 고르기" }).click(), "여름 산문집.epub", epub());
  await expect(page.getByRole("dialog", { name: "EPUB 열기" }).getByLabel("폴더 이름")).toHaveValue("여름 산문집");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("main", { name: "시작 화면" })).toBeVisible();
});

test("같은 이름 폴더가 있으면 폴더 이름 아래에 알리고, 이름만 바꿔 다시 연다 (AC-14-23)", async ({ page }) => {
  await page.goto("/");
  await chooseEpub(page, () => startButton(page).click(), "여름 산문집.epub", epub());
  await page.getByRole("dialog", { name: "EPUB 열기" }).getByRole("button", { name: "열기", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "본문 편집" })).toContainText("여름의 첫 문장");
  await chooseEpub(page, () => page.keyboard.press("Control+Shift+O").then(async () => {
    // 브라우저 모드에서는 Ctrl+Shift+O를 처리하지 않으므로(브라우저가 가져감) 메뉴로 연다.
    await page.getByRole("menuitem", { name: "파일", exact: true }).click();
    await page.getByRole("menuitem", { name: "EPUB 열기…", exact: true }).click();
  }), "여름 산문집.epub", epub());
  const dialog = page.getByRole("dialog", { name: "EPUB 열기" });
  await dialog.getByRole("button", { name: "열기", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("'여름 산문집' 폴더가 이미 있고");
  await expect(dialog.getByLabel("폴더 이름")).toBeFocused();
  await dialog.getByLabel("폴더 이름").fill("여름 산문집 2");
  await dialog.getByRole("button", { name: "열기", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".statusbar")).toContainText("여름 산문집 2");
});
