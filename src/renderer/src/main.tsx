import React from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { loadWorkspace } from './lib/workspace-storage'
import { initialTabs } from './lib/sample-book'
import { workbenchState } from './state/workbench-state'
import 'd2coding/d2coding-full.css'
import './ui.css'
import './style.css'
const root = createRoot(document.getElementById('root')!)
async function launch() {
  root.render(<p role="status">로컬 작업을 불러오는 중…</p>)
  try {
    const recovered = await loadWorkspace()
    const { tabs, activeId } = initialTabs(recovered)
    workbenchState.getState().setTabs(tabs, activeId)
    root.render(<React.StrictMode><App recovered={recovered} /></React.StrictMode>)
  } catch {
    root.render(<div role="alert" className="storage-start-error">
      <p>로컬 작업을 불러오지 못했습니다. 기존 보관 데이터는 초기화하지 않았습니다.</p>
      <button onClick={() => window.location.reload()}>다시 시도</button>
    </div>)
  }
}
async function start() {
  if (window.desktop) { await launch(); return; }
  await navigator.locks.request('epub-studio-workspace', { ifAvailable: true }, async (lock) => {
    if (!lock) {
      root.render(<div role="alert" className="storage-start-error">
        <p>다른 창에서 이 작업을 열고 있습니다. 해당 창을 닫은 뒤 다시 시도하세요.</p>
        <button onClick={() => window.location.reload()}>다시 시도</button>
      </div>)
      return
    }
    await launch()
    await new Promise<void>((resolve) => window.addEventListener('pagehide', () => resolve(), { once: true }))
  })
}
window.addEventListener('pageshow', (event) => { if (event.persisted) window.location.reload() })
void start().catch(() => root.render(<div role="alert" className="storage-start-error">로컬 보관을 시작하지 못했습니다. 창을 새로고침해 다시 시도하세요.</div>))
