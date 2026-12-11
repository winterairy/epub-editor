import { test, expect } from "@playwright/test";
import { formatXhtml } from "../src/renderer/src/lib/xhtml/format-xhtml";

// 줄 정렬(design.md 7.5, AC-04-27). 글자, 태그, 속성, 순서를 바꾸지 않고 블록마다 줄을 나눈다.

const strip = (text: string) => text.replace(/>\s+</g, "><").replace(/^\s+|\s+$/g, "");

test("블록마다 줄을 나누고 들여쓰며, 두 번 돌려도 같다", () => {
  const source = `<div class="a"><h1>제목</h1><p>첫 <b>문장</b> <i>둘</i></p><ul><li>하나</li><li><p>둘</p></li></ul></div>`;
  const once = formatXhtml(source);
  expect(once).toBe([
    `<div class="a">`, `  <h1>제목</h1>`, `  <p>첫 <b>문장</b> <i>둘</i></p>`, `  <ul>`, `    <li>하나</li>`, `    <li>`, `      <p>둘</p>`, `    </li>`, `  </ul>`, `</div>`,
  ].join("\n"));
  expect(formatXhtml(once)).toBe(once);
  expect(strip(once)).toBe(strip(source));
});

test("pre와 xml:space=\"preserve\" 안의 공백과 줄바꿈은 그대로 둔다", () => {
  const source = `<pre>  a\n    b</pre><div xml:space="preserve">  x  <p> y </p></div><pre><pre>안</pre> 밖</pre>`;
  const out = formatXhtml(source);
  expect(out).toContain(`<pre>  a\n    b</pre>`);
  expect(out).toContain(`<div xml:space="preserve">  x  <p> y </p></div>`);
  expect(out).toContain(`<pre><pre>안</pre> 밖</pre>`);
});

test("스스로 닫은 script·style·pre는 태그 하나로 다루고 뒤를 삼키지 않는다", () => {
  const out = formatXhtml(`<script src="a.js"/><style/><pre/><p>뒤의 글</p>`);
  expect(out.split("\n")).toEqual([`<script src="a.js"/>`, `<style/>`, `<pre/>`, `<p>뒤의 글</p>`]);
});

test("문단 가운데의 CDATA·처리 지시문·주석은 글의 일부로 두어 공백이 생기지 않는다", () => {
  expect(formatXhtml(`<p>가<![CDATA[<x>]]>나<?pi data?>다<!-- 메모 -->라</p>`)).toBe(`<p>가<![CDATA[<x>]]>나<?pi data?>다<!-- 메모 -->라</p>`);
});

test("XML 규칙: hr도 닫는 태그를 기다리고, 대문자·접두사 이름은 블록으로 보지 않는다", () => {
  expect(formatXhtml(`<hr class="x"></hr><P>대문자</P><epub:switch><p>안</p></epub:switch>`).split("\n")).toEqual([
    `<hr class="x"></hr>`, `<P>대문자</P><epub:switch>`, `<p>안</p>`, `</epub:switch>`,
  ]);
});

test("XML 선언과 DOCTYPE은 따로 줄을 두고, 줄 끝은 받은 대로 쓴다", () => {
  const out = formatXhtml(`<?xml version="1.0"?><!DOCTYPE html><html><body><p>a</p></body></html>`, "\r\n");
  expect(out.split("\r\n")).toEqual([`<?xml version="1.0"?>`, `<!DOCTYPE html>`, `<html>`, `  <body>`, `    <p>a</p>`, `  </body>`, `</html>`]);
});

test("토큰으로 나눌 수 없으면 원문 그대로 돌려준다", () => {
  expect(formatXhtml(`<p>닫지 않은 <!-- 주석`)).toBe(`<p>닫지 않은 <!-- 주석`);
});
