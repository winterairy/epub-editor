// 글자 수와 검색에 쓰는 글만 뽑는다.
export function plainText(html: string): string {
  const dom = new DOMParser().parseFromString(html, "text/html");
  return dom.body.textContent ?? "";
}
