import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  base: './', // 置き場所が変わっても動くように、相対の住所にする
  server: { host: '127.0.0.1', port: 5190, strictPort: true }, // 手元の記録はこの住所に残る
  build: { rollupOptions: { input: 'sodate/index.html' } },
});
