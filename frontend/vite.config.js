import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Setiap request /api/xxx di React diteruskan ke Apache XAMPP
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '/tugas-kdpl/backend'),
      },
    },
  },
})