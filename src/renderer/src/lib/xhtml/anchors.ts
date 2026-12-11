import { parseXhtml } from "./check";
import { XHTML_NS } from "./rich-doc";

// 링크가 도착할 수 있는 위치: 본문 파일에서 id가 붙은 요소. 링크 대화상자의 "위치" 목록에 쓴다.

export type Anchor = { id: string; label: string };

export function anchorsIn(text: string): Anchor[] {
  const parsed = parseXhtml(text);
  if ("error" in parsed) return [];
  const body = parsed.doc.getElementsByTagNameNS(XHTML_NS, "body")[0];
  if (!body) return [];
  return Array.from(body.querySelectorAll("[id]")).map((element) => {
    const id = element.getAttribute("id")!;
    const words = (element.textContent ?? "").replace(/\s+/g, " ").trim();
    return { id, label: `#${id}${words ? ` · ${words.length > 30 ? `${words.slice(0, 30)}…` : words}` : ""}` };
  });
}
