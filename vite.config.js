import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // the 3D stack (three, R3F, drei, postprocessing) is lazy-loaded in its own chunk; its size is expected
  build: { chunkSizeWarningLimit: 1500 },
})
