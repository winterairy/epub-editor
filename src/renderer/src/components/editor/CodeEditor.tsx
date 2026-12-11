import { useEffect, useRef } from "react";
import { monaco } from "../../monaco";
import type { Doc } from "../../lib/documents";

// Monaco 코드 편집기. 파일·모드가 바뀌면 바깥에서 key를 바꿔 새로 만든다.
// 처음 글만 읽고(design.md 13.3.1의 첫 규칙), 바뀐 글은 onChange로 올린다.
// 파일의 글을 그대로 보여 준다. 여는 것만으로 줄을 바꾸지 않는다(프로젝트 파일이 바뀌지 않게. design.md 10절 단위 4의 4).
export function CodeEditor({ doc, onChange }: {
  doc: Doc;
  onChange: (text: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const initial = useRef({ doc, onChange });
  initial.current.onChange = onChange;
  useEffect(() => {
    const { doc } = initial.current;
    if (!container.current) return;
    const instance = monaco.editor.create(container.current, {
      value: doc.text,
      language: doc.kind === "css" ? "css" : "html",
      theme: "vs-dark",
      automaticLayout: true,
      minimap: { enabled: false },
      wordWrap: "on",
      wrappingIndent: "same",
      fontFamily: '"D2Coding", Consolas, monospace',
      fontSize: 14,
      padding: { top: 20 },
      ariaLabel: doc.kind === "css" ? "CSS 코드 편집" : "HTML 코드 편집",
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
