import { defineConfig, devices } from '@playwright/test';

/**
 * 端口必须按仓库名派生：固定 4174 会被同一台机器上并行开发的其他题目项目占用，
 * 而 reuseExistingServer 会把别人的页面当成自己的被测对象（测试全绿但测的是别的题）。
 */
function derivePort(): number {
  if (process.env.PLAYWRIGHT_PORT) {
    return Number(process.env.PLAYWRIGHT_PORT);
  }
  const name = process.env.PLAYWRIGHT_PROJECT_NAME ?? 'leetcode-136-single-number';
  let hash = 0;
  for (const char of name) {
    hash = (hash * 31 + char.charCodeAt(0)) % 10000;
  }
  return 40000 + hash;
}

const PLAYWRIGHT_PORT = derivePort();
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${PLAYWRIGHT_PORT}/`;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    viewport: { width: 1920, height: 1080 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  webServer: {
    command: `VITE_APP_BASE=/ npm run dev -- --port ${PLAYWRIGHT_PORT} --strictPort`,
    url: BASE_URL,
    // 只在显式指定端口时复用（CI 与本地默认都从零启动，避免连到别的项目）
    reuseExistingServer: Boolean(process.env.PLAYWRIGHT_REUSE_SERVER),
    timeout: 180_000
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ]
});


