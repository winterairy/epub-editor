import { useEffect, useRef } from "react";
import { markNotes, monaco } from "../../monaco";
import type { Doc } from "../../lib/documents";
import { parseXhtml } from "../../lib/xhtml/check";

/** 본문 파일의 XML 문법 오류를 편집기에 표시한다(AC-04-19). 첫 오류 하나, 설명은 파서의 영어 문장(A-19). */
function markXmlError(model: monaco.editor.ITextModel): void {
  const parsed = parseXhtml(model.getValue());
  const markers: monaco.editor.IMarkerData[] = [];
  if ("error" in parsed) {
    const line = Math.min(parsed.error.line ?? 1, model.getLineCount());
    const column = parsed.error.column ?? 1;
    markers.push({
      severity: monaco.MarkerSeverity.Error, message: `XHTML 문법 오류: ${parsed.error.detail ?? ""}`.trim(),
      startLineNumber: line, startColumn: column, endLineNumber: line, endColumn: Math.max(column + 1, model.getLineMaxColumn(line)),
    });
  }
  monaco.editor.setModelMarkers(model, "xhtml", markers);
}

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
    const model = instance.getModel();
    const html = doc.kind === "html";
    if (html && model) {
      markXmlError(model);
      markNotes(model);
    }
    // 고친 뒤 500ms 동안 더 고치지 않으면 다시 검사한다(design.md 7.4).
    let timer: ReturnType<typeof setTimeout> | undefined;
    const subscription = instance.onDidChangeModelContent(() => {
      initial.current.onChange(instance.getValue());
      if (!html || !model) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        markXmlError(model);
        markNotes(model);
      }, 500);
    });
    return () => {
      clearTimeout(timer);
      subscription.dispose();
      instance.dispose();
      model?.dispose();
    };
  }, []);
  return <div ref={container} className="code-editor" />;
}
