import { useEffect, useRef } from "react";
import { monaco } from "../../monaco";
import { formatHtml } from "../../lib/format-html";
import type { Doc } from "../../lib/documents";

// Monaco 코드 편집기. 파일·모드가 바뀌면 바깥에서 key를 바꿔 새로 만든다.
// 처음 글만 읽고(design.md 13.3.1의 첫 규칙), 바뀐 글은 onChange로 올린다.
export function CodeEditor({ doc, onChange, onNormalize }: {
  doc: Doc;
  onChange: (text: string) => void;
  // 열 때 블록 태그마다 줄을 나눈 글. wasSaved는 연 순간에 미저장 변경이 없었는지.
  onNormalize: (text: string, wasSaved: boolean) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const initial = useRef({ doc, onChange, onNormalize });
  initial.current.onChange = onChange;
  useEffect(() => {
    const { doc, onNormalize } = initial.current;
    if (!container.current) return;
    // 코드 편집기는 처음부터 블록 태그마다 줄을 나눈 상태로 연다.
    // 정렬만으로 바뀐 내용은 변경으로 표시하지 않도록 저장본도 함께 맞춘다.
    const text = doc.kind === "html" ? formatHtml(doc.text) : doc.text;
    if (text !== doc.text) onNormalize(text, doc.text === doc.saved);
    const instance = monaco.editor.create(container.current, {
      value: text,
      language: doc.kind === "text" ? "plaintext" : doc.kind,
      theme: "vs-dark",
      automaticLayout: true,
      minimap: { enabled: false },
      wordWrap: "on",
      wrappingIndent: "same",
      fontFamily: '"D2Coding", Consolas, monospace',
      fontSize: 14,
      padding: { top: 20 },
      ariaLabel: doc.kind === "css" ? "CSS 코드 편집" : doc.kind === "text" ? "텍스트 파일 편집" : "HTML 코드 편집",
    });
    const subscription = instance.onDidChangeModelContent(() =>
      initial.current.onChange(instance.getValue()),
    );
    return () => {
      subscription.dispose();
      const model = instance.getModel();
      instance.dispose();
      model?.dispose();
    };
  }, []);
  return <div ref={container} className="code-editor" />;
}
