import React from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { startup } from './commands/open-book'
import { initStore } from './store'
import 'd2coding/d2coding-full.css'
import './ui.css'
import './style.css'

// 시작(design.md 10절 단위 4의 5): 저장 계층을 준비하고, 최근 목록을 받은 뒤 마지막으로 연 책을 연다(AC-01-33).
const root = createRoot(document.getElementById('root')!)
const startError = (message: string) => root.render(<div role="alert" className="storage-start-error">
  <p>{message}</p>
  <button onClick={() => window.location.reload()}>다시 시도</button>
</div>)

async function launch() {
  root.render(<p role="status">불러오는 중…</p>)
  await initStore()
  root.render(<React.StrictMode><App /></React.StrictMode>)
  await startup()
}

async function start() {
  if (window.desktop) { await launch(); return }
  // 브라우저 UI 모드: 한 프로필에서 한 창만 쓴다(design.md 8절).
  await navigator.locks.request('epub-studio-web', { ifAvailable: true }, async (lock) => {
    if (!lock) {
      startError('다른 창에서 이 작업을 열고 있습니다. 해당 창을 닫은 뒤 다시 시도하세요.')
      return
    }
    await launch()
    await new Promise<void>((resolve) => window.addEventListener('pagehide', () => resolve(), { once: true }))
  })
}
window.addEventListener('pageshow', (event) => { if (event.persisted) window.location.reload() })
void start().catch(() => startError('저장소를 시작하지 못했습니다. 창을 새로고침해 다시 시도하세요.'))
