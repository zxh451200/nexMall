import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 公开商城独立构建（用户区新增文件，不修改框架 vite.config.ts / package.json）：
// 入口 store.html → src/store-public/main.tsx，产物输出 store-dist，
// 由 internal/boot 的静态托管合并挂载，访问 :18080/store.html（免登录）。
// tailwind/postcss 配置自动沿用项目根的 tailwind.config.ts 与 postcss.config.js，
// content 已含 ./src/**，无需改动。
// 构建：cd web && npx vite build -c vite.store.config.ts
const root = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  root,
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  base: '/',
  build: {
    outDir: 'store-dist',
    emptyOutDir: true,
    rollupOptions: {
      input: fileURLToPath(new URL('./store.html', import.meta.url)),
    },
  },
})
