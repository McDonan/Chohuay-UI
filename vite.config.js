import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',   // เปิดให้ tablet/มือถือในวง LAN เข้าถึงได้
    port: 5173,
  },
})
