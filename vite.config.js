import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// /api/xxx di React diteruskan ke PHP di localhost:8000/xxx
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
