import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 30000,
  use: {
    baseURL: 'http://127.0.0.1:4173/SolveEtCalibra/',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --base /SolveEtCalibra/ --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173/SolveEtCalibra/',
  },
})
