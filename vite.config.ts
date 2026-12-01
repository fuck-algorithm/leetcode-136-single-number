import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const MIN_PORT = 30000;
const MAX_PORT = 65535;

function pickPort(): number {
  const fromEnv = Number(process.env.PORT ?? '');
  if (Number.isInteger(fromEnv) && fromEnv >= MIN_PORT && fromEnv <= MAX_PORT) {
    return fromEnv;
  }
  return Math.floor(Math.random() * (MAX_PORT - MIN_PORT + 1)) + MIN_PORT;
}

/**
 * GitHub Pages 的仓库名是 leetcode-136-single-number（不是脚手架生成的
 * leetcode-136-single-number-visualization），默认 base 必须与之匹配，
 * 否则构建物会去请求 .../leetcode-136-single-number-visualization/assets/*.js 而 404。
 * CI 里由 deploy.yml 用仓库名注入 VITE_APP_BASE，本地构建走这里的默认值。
 */
const appBase = process.env.VITE_APP_BASE ?? '/leetcode-136-single-number/';

export default defineConfig({
  plugins: [react()],
  base: appBase,
  server: {
    port: pickPort(),
    strictPort: false
  },
  preview: {
    port: pickPort()
  }
});
