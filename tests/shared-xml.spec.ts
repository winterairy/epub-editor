import { test, expect } from "@playwright/test";
import { decodeEntities, escapeXml, findAll, parseXml, scanXml } from "../src/shared/xml-scan";

test("토큰의 위치로 원문을 그대로 되살릴 수 있다", () => {
  const source = `<?xml version="1.0"?>\n<!DOCTYPE html [ <!ENTITY x "a>b"> ]>\n<!-- <body> 주석 -->\n<html><head><title>a &amp; b</title></head><body class='c' data-x="1>2">본문<![CDATA[<body>]]><br/></body></html>\n`;
  const scanned = scanXml(source);
  if ("error" in scanned) throw new Error(scanned.error.message);
  expect(scanned.tokens.map((token) => source.slice(token.start, token.end)).join("")).toBe(source);
  const bodies = scanned.tokens.filter((token) => token.type === "start" && token.name === "body");
  expect(bodies).toHaveLength(1);
  const body = bodies[0];
  if (body.type !== "start") throw new Error();
  expect(body.attrs.map((attr) => [attr.name, attr.raw])).toEqual([["class", "c"], ["data-x", "1>2"]]);
  expect(source.slice(body.attrs[1].valueStart, body.attrs[1].valueEnd)).toBe("1>2");
});

test("형식이 깨진 XML을 찾아낸다", () => {
  for (const source of ["<a><b></a>", "<a>", "</a>", "<a b=1/>", "<a b='1' b='2'/>", "<a><!-- x</a>", "<a/><b/>", "text<a/>", "<x:a/>", "<a b='<'/>"])
    expect("error" in parseXml(source), source).toBe(true);
  expect("error" in parseXml("<?xml version='1.0'?><!-- c --><a><b/>글</a>\n")).toBe(false);
});

test("이름공간과 글을 읽는다", () => {
  const parsed = parseXml(`<package xmlns="http://www.idpf.org/2007/opf"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>책 &amp; &#xAC00;<![CDATA[<x>]]></dc:title></metadata></package>`);
  if ("error" in parsed) throw new Error(parsed.error.message);
  expect(parsed.root.namespace).toBe("http://www.idpf.org/2007/opf");
  const [title] = findAll(parsed.root, "http://purl.org/dc/elements/1.1/", "title");
  expect(title.text()).toBe("책 & 가<x>");
  expect(decodeEntities("&lt;&custom;&#65;")).toBe("<&custom;A");
  expect(escapeXml(`<a & "b">`)).toBe("&lt;a &amp; &quot;b&quot;&gt;");
});
