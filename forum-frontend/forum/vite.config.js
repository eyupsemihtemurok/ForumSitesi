import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
  port: 5173,
  proxy: {
    '/api': {
      target: 'https://76502dccab18.ngrok-free.app',
      changeOrigin: true,
      secure: false,
    },
  },
}
})