import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/sim': 'http://localhost:8000',
      '/news': 'http://localhost:8000',
      '/markets': 'http://localhost:8000',
    },
  },
})
