import * as monaco from 'monaco-editor'
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker'
import HtmlWorker from 'monaco-editor/language/html/html.worker.js?worker'
import CssWorker from 'monaco-editor/language/css/css.worker.js?worker'
self.MonacoEnvironment = { getWorker(_id, label) {
  if (label === 'html') return new HtmlWorker()
  if (label === 'css') return new CssWorker()
  return new EditorWorker()
} }
// 직접 문서 정렬을 실행할 때의 설정. 긴 문단은 강제로 자르지 않고 화면 줄바꿈(wordWrap)에 맡긴다.
monaco.html.htmlDefaults.setOptions({
  ...monaco.html.htmlDefaults.options,
  format: { ...(monaco.html.htmlDefaults.options.format as monaco.html.HTMLFormatConfiguration), tabSize: 2, insertSpaces: true, wrapLineLength: 0 },
})
// 웹폰트가 늦게 로드되면 글자 폭 계산이 어긋나므로, 로드 후 다시 측정한다.
void document.fonts.load('14px "D2Coding"').then(() => monaco.editor.remeasureFonts())
export { monaco }
