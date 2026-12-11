import { resolve } from 'node:path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({
  main: { plugins: [externalizeDepsPlugin()], build: { rollupOptions: { input: resolve('src/main/index.ts') } } },
  // sandbox preload는 electron 말고는 require할 수 없으므로 zod 같은 의존성을 묶어 넣는다.
  preload: { build: { externalizeDeps: false, rollupOptions: { input: resolve('src/preload/index.ts'), output: { format: 'cjs', entryFileNames: 'index.cjs' } } } },
  renderer: { root: 'src/renderer', plugins: [react(), tailwindcss()], resolve: { alias: { '@': resolve('src/renderer/src') } }, build: { rollupOptions: { input: resolve('src/renderer/index.html') } } },
})
