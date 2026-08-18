/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    // @ela/shared is a linked workspace package built to CommonJS (Node/functions
    // need real CJS resolution); esbuild has to pre-bundle it here so its named
    // exports are visible to the dev server's ESM graph.
    include: ['@ela/shared'],
  },
  test: {
    environment: 'node',
  },
})
