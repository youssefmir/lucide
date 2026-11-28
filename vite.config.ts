import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The dev API server (see server/index.ts). Not $PORT: preview tools set it to Vite's own port.
const server = `http://localhost:${process.env.API_PORT ?? 8787}`

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': server,
      '/healthz': server,
    },
  },
  test: {
    // The hearing simulator fits its filter bank by least squares: a few seconds per test, longer
    // when every test file runs in parallel.
    testTimeout: 20_000,
    include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts', 'scripts/**/*.test.ts'],
  },
})
