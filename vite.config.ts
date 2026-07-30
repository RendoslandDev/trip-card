import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Pinned so trip-card can run alongside the main TripNest frontend (5173)
    // and stays on the origin the TripNest-Core CORS allowlist expects.
    port: 5250,
    strictPort: true,
  },
})
