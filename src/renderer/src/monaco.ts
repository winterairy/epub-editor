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
// 주석 검사(TASK-03): 주석 페이지에 항목이 없는 본문 링크에 노란 밑줄을 긋고, 전구(Ctrl+.)로 항목을 만들게 한다.
/** start·end는 모델 글의 위치. fix가 없으면 고칠 수 없는 경우(설명만 보임). */
export type NoteIssue = { start: number; end: number; message: string; fix: (() => void) | null }
let noteChecker: ((text: string) => NoteIssue[]) | null = null
export function setNoteChecker(checker: ((text: string) => NoteIssue[]) | null): void {
  noteChecker = checker
}
const noteFixes = new Map<string, () => void>()
/** 모델의 주석 밑줄을 다시 긋는다. */
export function markNotes(model: monaco.editor.ITextModel): void {
  const issues = noteChecker?.(model.getValue()) ?? []
  const prefix = `${model.uri.toString()}#`
  for (const key of [...noteFixes.keys()]) if (key.startsWith(prefix)) noteFixes.delete(key)
  monaco.editor.setModelMarkers(model, 'notes', issues.map((issue) => {
    const start = model.getPositionAt(issue.start)
    const end = model.getPositionAt(issue.end)
    if (issue.fix) noteFixes.set(`${prefix}${issue.start}`, () => {
      issue.fix!()
      markNotes(model)
    })
    return {
      severity: monaco.MarkerSeverity.Warning, message: issue.message, code: String(issue.start), source: '주석',
      startLineNumber: start.lineNumber, startColumn: start.column, endLineNumber: end.lineNumber, endColumn: end.column,
    }
  }))
}
const CREATE_NOTE = 'epubStudio.createNote'
monaco.editor.registerCommand(CREATE_NOTE, (_accessor, key: string) => noteFixes.get(key)?.())
monaco.languages.registerCodeActionProvider('html', {
  provideCodeActions(model, _range, context) {
    const actions = context.markers
      .filter((marker) => marker.source === '주석' && noteFixes.has(`${model.uri.toString()}#${String(marker.code)}`))
      .map((marker) => ({
        title: '주석 페이지에 항목 만들기', kind: 'quickfix', diagnostics: [marker], isPreferred: true,
        command: { id: CREATE_NOTE, title: '주석 페이지에 항목 만들기', arguments: [`${model.uri.toString()}#${String(marker.code)}`] },
      }))
    return { actions, dispose: () => undefined }
  },
})
// 웹폰트가 늦게 로드되면 글자 폭 계산이 어긋나므로, 로드 후 다시 측정한다.
void document.fonts.load('14px "D2Coding"').then(() => monaco.editor.remeasureFonts())
export { monaco }
