import * as monaco from 'monaco-editor'
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker'
import HtmlWorker from 'monaco-editor/language/html/html.worker.js?worker'
import CssWorker from 'monaco-editor/language/css/css.worker.js?worker'
self.MonacoEnvironment = { getWorker(_id, label) {
  if (label === 'html') return new HtmlWorker()
  if (label === 'css') return new CssWorker()
  return new EditorWorker()
} }
// 본문 파일의 "문서 정렬"은 Monaco의 HTML 정렬 대신 앱의 XHTML 줄 정렬기를 쓴다(design.md 7.5).
// HTML 정렬은 태그·공백 규칙이 달라 원문을 바꿀 수 있으므로 끈다.
monaco.html.htmlDefaults.setModeConfiguration({
  ...monaco.html.htmlDefaults.modeConfiguration, documentFormattingEdits: false, documentRangeFormattingEdits: false,
})
/** 지금 코드 편집기에 열린 본문 파일의 정렬 방법. 정렬할 수 없으면 null을 돌려준다(이유는 정렬기가 알린다). */
let xhtmlFormatter: ((text: string) => string | null) | null = null
export function setXhtmlFormatter(formatter: ((text: string) => string | null) | null): void {
  xhtmlFormatter = formatter
}
monaco.languages.registerDocumentFormattingEditProvider('html', {
  displayName: 'XHTML 줄 정렬',
  provideDocumentFormattingEdits(model) {
    const formatted = xhtmlFormatter?.(model.getValue())
    return formatted == null || formatted === model.getValue() ? [] : [{ range: model.getFullModelRange(), text: formatted }]
  },
})
// 웹폰트가 늦게 로드되면 글자 폭 계산이 어긋나므로, 로드 후 다시 측정한다.
void document.fonts.load('14px "D2Coding"').then(() => monaco.editor.remeasureFonts())
export { monaco }
