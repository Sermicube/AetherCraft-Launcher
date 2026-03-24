import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    electron([
      {
        entry: 'src/main/index.ts',
        onstart(options) {
          options.startup()
        },
        vite: {
          build: { outDir: 'dist-electron', sourcemap: true },
        },
      },
      {
        entry: 'src/main/preload.ts',
        vite: {
          build: { outDir: 'dist-electron', sourcemap: true },
        },
      },
    ]),
  ],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src/renderer') },
  },
})
