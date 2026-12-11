import { useEffect, useState } from "react";
import type { Doc } from "../lib/documents";
import { richCheckFor } from "../lib/xhtml/rich-cache";

/**
 * 코드 편집 전용인 본문 파일의 경로(AC-04-17, AC-14-14). 화면이 멈추지 않게 한가할 때 조금씩 판별한다.
 * 결과는 파일 내용별로 기억되므로 바뀐 파일만 다시 판별한다.
 */
export function useCodeOnly(docs: Doc[]): ReadonlySet<string> {
  const [codeOnly, setCodeOnly] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    const pages = docs.filter((doc) => doc.kind === "html");
    const next = new Set<string>();
    let index = 0;
    const step = () => {
      const until = performance.now() + 8;
      for (; index < pages.length && performance.now() < until; index++)
        if (!richCheckFor(pages[index], docs).ok) next.add(pages[index].id);
      if (index < pages.length) timer = setTimeout(step, 0);
      else setCodeOnly((current) => (current.size === next.size && [...next].every((id) => current.has(id)) ? current : next));
    };
    let timer = setTimeout(step, 300);
    return () => clearTimeout(timer);
  }, [docs]);
  return codeOnly;
}
