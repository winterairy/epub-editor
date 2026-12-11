import { test, expect, type Page } from "@playwright/test";

// 일반 편집 판별(design.md 7.4)과 보존 직렬화(7.2). 화면 없이 renderer의 모듈을 브라우저에서 부른다.

const page = (body: string, head = "") =>
  `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="ko">\n<head>\n<title>t</title>${head}\n</head>\n<body>\n${body}\n</body>\n</html>\n`;

async function check(pw: Page, text: string, css: { path: string; text: string }[] = []) {
  return pw.evaluate(async ({ text, css }) => {
    const url = "/src/lib/xhtml/check.ts";
    const { checkRichEditable } = (await import(url)) as typeof import("../src/renderer/src/lib/xhtml/check");
    const result = checkRichEditable(text, "OEBPS/Text/a.xhtml", (path: string) => css.find((file) => file.path === path)?.text);
    return result.ok ? { ok: true as const, baseline: result.baseline } : { ok: false as const, reason: result.reasons[0] };
  }, { text, css });
}

test.beforeEach(async ({ page: pw }) => {
  await pw.goto("/");
  await expect(pw.getByRole("main", { name: "시작 화면" })).toBeVisible();
});

test("보존 등급의 요소와 속성은 순서까지 그대로 다시 쓴다 (AC-04-01~03, 31)", async ({ page: pw }) => {
  const body = [
    `<h1 class="t" id="c1" epub:type="title">제목</h1>`,
    `<div class="box" data-x="1" style="margin:0">묶음 안의 글<p lang="en" dir="ltr">문단 <b>굵게</b>와 <strong>강조</strong>, <i>기울임</i> <a href="b.xhtml#n1" id="r1">주석</a><sup>1</sup></p>남은 글</div>`,
    `<figure><img src="../Images/a.png" alt="그림" width="10"/><figcaption>설명 &#x2014; 끝&#160;</figcaption></figure>`,
    `<p><span class="s" role="note" aria-label="메모">스팬 <em>안의 기울임</em></span><br/>다음 줄</p>`,
    `<ol start="3"><li>항목</li><li><p>문단 항목</p></li></ol><blockquote>인용</blockquote><hr class="line"/>`,
    `<pre><code class="x">  공백   그대로\n둘째 줄</code></pre>`,
  ].join("\n");
  const result = await check(pw, page(body));
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(result.baseline).toContain(`<h1 class="t" id="c1" epub:type="title">제목</h1>`);
  expect(result.baseline).toContain(`<div class="box" data-x="1" style="margin:0">묶음 안의 글<p lang="en" dir="ltr">문단 <b>굵게</b>와 <strong>강조</strong>, <i>기울임</i> <a href="b.xhtml#n1" id="r1">주석</a><sup>1</sup></p>남은 글</div>`);
  expect(result.baseline).toContain(`<figure><img src="../Images/a.png" alt="그림" width="10"/><figcaption>설명 — 끝&#160;</figcaption></figure>`);
  expect(result.baseline).toContain(`<pre><code class="x">  공백   그대로\n둘째 줄</code></pre>`);
});

test("지원하지 않는 요소·속성·노드는 처음 나오는 위치와 함께 막는다 (AC-04-11~13)", async ({ page: pw }) => {
  // page()의 본문은 8번째 줄에서 시작한다.
  expect((await check(pw, page(`<p>글</p>\n<table><tr><td>칸</td></tr></table>`))).reason).toMatchObject({ code: "BLOCKED_ELEMENT", name: "table", line: 9, column: 1 });
  expect((await check(pw, page(`<p onclick="x()">글</p>`))).reason).toMatchObject({ code: "BLOCKED_ATTRIBUTE", name: "onclick", line: 8 });
  expect((await check(pw, page(`<p>글<!-- 메모 --></p>`))).reason).toMatchObject({ code: "BLOCKED_NODE", name: "comment" });
  expect((await check(pw, page(`<p>닫지 않음`))).reason).toMatchObject({ code: "XML_ERROR" });
  expect((await check(pw, page(`<p>닫지 않음`))).reason!.line).toBeGreaterThan(0);
});

test("공백의 뜻을 바꾸는 CSS가 걸리면 막는다 (AC-04-29)", async ({ page: pw }) => {
  const link = `<link rel="stylesheet" href="../Styles/a.css" type="text/css"/>`;
  const css = [{ path: "OEBPS/Styles/a.css", text: "p { color: red }\n.poem { white-space: pre-wrap }" }];
  expect((await check(pw, page(`<p class="poem">시</p>`, link), css)).reason).toMatchObject({ code: "WHITESPACE_CSS", name: "white-space", detail: "LINKED_CSS", path: "OEBPS/Styles/a.css", line: 2 });
  expect((await check(pw, page(`<p>시</p>`, link), css)).ok).toBe(true);
  expect((await check(pw, page(`<p>글</p>`, `<style>p { display: inline }</style>`))).reason).toMatchObject({ code: "WHITESPACE_CSS", name: "display", detail: "HEAD_STYLE" });
  expect((await check(pw, page(`<div style="white-space: pre">글</div>`))).reason).toMatchObject({ code: "WHITESPACE_CSS", detail: "STYLE_ATTR", line: 8 });
  // pre 요소 자체는 해당하지 않는다.
  expect((await check(pw, page(`<pre style="white-space: pre">글</pre>`))).ok).toBe(true);
});

test("일반 편집이 원래대로 돌려줄 수 없는 인라인 중첩은 막는다 (AC-04-30)", async ({ page: pw }) => {
  expect((await check(pw, page(`<p><em><span class="a">글</span></em></p>`))).reason).toMatchObject({ code: "ROUNDTRIP_MISMATCH", detail: "INLINE_NESTING", line: 8 });
  expect((await check(pw, page(`<p><span class="a">가</span><span class="a">나</span></p>`))).reason).toMatchObject({ code: "ROUNDTRIP_MISMATCH" });
  expect((await check(pw, page(`<p><span class="a"><em>글</em></span></p>`))).ok).toBe(true);
});

test("긴 본문(문단 3,000개, 약 280KB)도 판별이 1.5초 안에 끝난다 (U-14)", async ({ page: pw }) => {
  const para = `<p class="txt">그는 오래된 <b>집</b>으로 돌아갔다. 창문 밖으로 <span class="em">바람</span>이 불었다.</p>\n`;
  const text = page(para.repeat(3000));
  const started = Date.now();
  expect((await check(pw, text)).ok).toBe(true);
  expect(Date.now() - started).toBeLessThan(1500);
});
