import { test, expect, type Page } from "@playwright/test";
import { makeEpub } from "./fixtures";
import { addPage, createBook, openEpub, save } from "./helpers";

// 일반 편집의 링크 넣기·고치기·지우기(TASK-03). 브라우저 UI 모드.

const body = (page: Page) => page.getByRole("textbox", { name: "본문 편집" });
const codeText = (page: Page) => page.locator(".monaco-editor .view-lines").innerText();
const linkDialog = (page: Page) => page.getByRole("dialog");
async function selectWord(page: Page, word: string) {
  await body(page).getByText(word, { exact: false }).first().click();
  await page.evaluate((word) => {
    const root = document.querySelector(".tiptap")!;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const at = node.nodeValue!.indexOf(word);
      if (at < 0) continue;
      const range = document.createRange();
      range.setStart(node, at);
      range.setEnd(node, at + word.length);
      getSelection()!.removeAllRanges();
      getSelection()!.addRange(range);
      return;
    }
  }, word);
}
async function code(page: Page) {
  await page.getByRole("radio", { name: "코드 편집", exact: true }).click();
  const text = (await codeText(page)).replace(/\u00a0/g, " ");
  await page.getByRole("radio", { name: "일반 편집", exact: true }).click();
  return text;
}

test("고른 글에 책 안의 페이지 링크를 걸고, 고치고, 없앤다", async ({ page }) => {
  await createBook(page);
  await addPage(page);
  await page.getByRole("tab", { name: /^1장/ }).click();
  await body(page).click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type(" 다음 장으로");
  await selectWord(page, "다음 장으로");
  await page.getByRole("button", { name: "링크 (Ctrl+K)" }).click();
  await expect(linkDialog(page).getByRole("heading", { name: "링크 넣기" })).toBeVisible();
  await linkDialog(page).getByRole("combobox", { name: "책 안의 페이지" }).click();
  await page.getByRole("option", { name: "2장", exact: true }).click();
  await expect(linkDialog(page).getByLabel("주소", { exact: true })).toHaveValue("chapter-002.xhtml");
  await linkDialog(page).getByRole("button", { name: "적용", exact: true }).click();
  await expect(body(page).locator("a", { hasText: "다음 장으로" })).toHaveCount(1);
  expect(await code(page)).toContain(`<a href="chapter-002.xhtml">다음 장으로</a>`);

  // 링크 안에서 Ctrl+K로 고친다.
  await body(page).locator("a", { hasText: "다음 장으로" }).click();
  await expect(page.getByRole("button", { name: "링크 (Ctrl+K)" })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Control+k");
  await expect(linkDialog(page).getByRole("heading", { name: "링크 고치기" })).toBeVisible();
  await linkDialog(page).getByLabel("주소", { exact: true }).fill("https://example.com/a");
  await linkDialog(page).getByRole("button", { name: "적용", exact: true }).click();
  expect(await code(page)).toContain(`<a href="https://example.com/a">다음 장으로</a>`);

  // 없앤다. 글은 남는다.
  await body(page).locator("a", { hasText: "다음 장으로" }).click();
  await expect(page.getByRole("button", { name: "링크 (Ctrl+K)" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "링크 (Ctrl+K)" }).click();
  await linkDialog(page).getByRole("button", { name: "링크 없애기", exact: true }).click();
  await expect(body(page).locator("a")).toHaveCount(0);
  const text = await code(page);
  expect(text).toContain("다음 장으로");
  expect(text).not.toContain("<a ");
  await save(page);
});

test("고른 글이 없으면 표시할 글을 받아 넣고, 허용하지 않는 주소는 막는다", async ({ page }) => {
  await createBook(page);
  await body(page).click();
  await page.keyboard.press("Control+End");
  await page.keyboard.press("Control+k");
  const address = linkDialog(page).getByLabel("주소", { exact: true });
  await address.fill("javascript:alert(1)");
  await linkDialog(page).getByRole("button", { name: "적용", exact: true }).click();
  await expect(linkDialog(page)).toContainText("http, https, mailto 주소나 책 안의 경로만");
  await address.fill("mailto:author@example.com");
  await linkDialog(page).getByLabel("표시할 글", { exact: true }).fill("작가에게");
  await linkDialog(page).getByRole("button", { name: "적용", exact: true }).click();
  await expect(linkDialog(page)).toHaveCount(0);
  expect(await code(page)).toContain(`<a href="mailto:author@example.com">작가에게</a>`);
});

const xhtml = (inner: string) =>
  `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">\n<head>\n<title>t</title>\n</head>\n<body>\n${inner}\n</body>\n</html>\n`;
const OPF = `<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">urn:uuid:link</dc:identifier><dc:title>링크 시험</dc:title><dc:language>ko</dc:language></metadata><manifest><item id="a" href="Text/a.xhtml" media-type="application/xhtml+xml"/><item id="n" href="Text/notes.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="a"/><itemref idref="n"/></spine></package>`;

test("원래 있던 링크의 주소를 고쳐도 다른 속성은 순서까지 그대로 둔다", async ({ page }) => {
  await openEpub(page, "링크 시험.epub", makeEpub({
    "OEBPS/content.opf": OPF,
    "OEBPS/Text/a.xhtml": xhtml(`<p>본문<a class="noteref" epub:type="noteref" href="notes.xhtml#n1" id="r1">1</a> 끝</p>`),
    "OEBPS/Text/notes.xhtml": xhtml(`<p id="n1">주석</p>`),
  }), "본문");
  await body(page).locator("a").click();
  await expect(page.getByRole("button", { name: "링크 (Ctrl+K)" })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Control+k");
  await expect(linkDialog(page).getByLabel("주소", { exact: true })).toHaveValue("notes.xhtml#n1");
  await linkDialog(page).getByLabel("주소", { exact: true }).fill("notes.xhtml#n2");
  await linkDialog(page).getByRole("button", { name: "적용", exact: true }).click();
  expect(await code(page)).toContain(`<a class="noteref" epub:type="noteref" href="notes.xhtml#n2" id="r1">1</a>`);
});

test("제목·문단에 id와 종류를 달고, 다른 페이지 본문의 단어에서 그 위치로 주석 번호 링크를 건다", async ({ page }) => {
  await createBook(page);
  await addPage(page);
  // 2장: 커서만 두고 속성 달기 → 그 문단에 단다.
  await body(page).getByText("새 페이지").click();
  await page.getByRole("button", { name: "속성 달기 (id·class)" }).click();
  const attrs = linkDialog(page);
  await expect(attrs).toContainText("커서가 있는 문단");
  await attrs.getByLabel("id", { exact: true }).fill("n1");
  await attrs.getByRole("combobox", { name: "종류 (epub:type)" }).click();
  await page.getByRole("option", { name: "각주 (footnote)" }).click();
  await attrs.getByRole("button", { name: "적용", exact: true }).click();
  expect(await code(page)).toContain(`<h1 id="n1" epub:type="footnote">새 페이지</h1>`);

  // 1장: 단어를 고르고 2장의 #n1로 링크. 링크에 id와 종류를 단다.
  await page.getByRole("tab", { name: /^1장/ }).click();
  await body(page).click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type(" 주석1");
  await selectWord(page, "1");
  await page.getByRole("button", { name: "링크 (Ctrl+K)" }).click();
  const link = linkDialog(page);
  await link.getByRole("combobox", { name: "책 안의 페이지" }).click();
  await page.getByRole("option", { name: "2장", exact: true }).click();
  await link.getByRole("combobox", { name: "위치" }).click();
  await page.getByRole("option", { name: /^#n1 · 새 페이지/ }).click();
  await expect(link.getByLabel("주소", { exact: true })).toHaveValue("chapter-002.xhtml#n1");
  await link.getByText("링크 꾸미기 (id·class·종류)").click();
  await link.getByLabel("id", { exact: true }).fill("r1");
  await link.getByRole("combobox", { name: "종류 (epub:type)" }).click();
  await page.getByRole("option", { name: "주석 번호 (noteref)" }).click();
  await link.getByRole("button", { name: "적용", exact: true }).click();
  expect(await code(page)).toContain(`주석<a href="chapter-002.xhtml#n1" id="r1" epub:type="noteref">1</a>`);
  await save(page);
});

test("고른 단어에 class를 달아 span으로 감싸고, 겹치는 id는 막고, 속성을 지우면 span을 없앤다", async ({ page }) => {
  await createBook(page);
  await body(page).click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type(" 강조할 말");
  await selectWord(page, "강조할");
  await page.getByRole("button", { name: "속성 달기 (id·class)" }).click();
  const attrs = linkDialog(page);
  await expect(attrs).toContainText("고른 글");
  await attrs.getByLabel("class", { exact: true }).fill("em  key");
  await attrs.getByLabel("id", { exact: true }).fill("1bad");
  await attrs.getByRole("button", { name: "적용", exact: true }).click();
  await expect(attrs).toContainText("id는 글자나 _로 시작");
  await attrs.getByLabel("id", { exact: true }).fill("k1");
  await attrs.getByRole("button", { name: "적용", exact: true }).click();
  expect(await code(page)).toContain(`<span id="k1" class="em key">강조할</span> 말`);

  // 다른 단어에 같은 id → 막는다.
  await selectWord(page, "말");
  await page.getByRole("button", { name: "속성 달기 (id·class)" }).click();
  await attrs.getByLabel("id", { exact: true }).fill("k1");
  await attrs.getByRole("button", { name: "적용", exact: true }).click();
  await expect(attrs).toContainText("이 페이지에 이미 있는 id입니다: k1");
  await attrs.getByRole("button", { name: "취소", exact: true }).click();

  // span 안에서 속성 지우기 → span이 없어지고 글은 남는다.
  await body(page).locator("span.em").click();
  await page.getByRole("button", { name: "속성 달기 (id·class)" }).click();
  await expect(attrs.getByLabel("id", { exact: true })).toHaveValue("k1");
  await attrs.getByRole("button", { name: "속성 지우기", exact: true }).click();
  const text = await code(page);
  expect(text).toContain("강조할 말");
  expect(text).not.toContain("<span");
});
