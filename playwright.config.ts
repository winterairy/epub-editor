import { defineConfig } from '@playwright/test'
export default defineConfig({ testDir: './tests', workers: 1, use: { baseURL: 'http://127.0.0.1:5173', launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {} }, webServer: { command: 'pnpm run dev:web', url: 'http://127.0.0.1:5173', reuseExistingServer: !process.env.CI } })
