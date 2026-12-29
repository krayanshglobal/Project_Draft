import { installDemo } from './demoAuth.js'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  server: {
    watch: {
      // Let Windows finish writing files before Vite reloads them.
      awaitWriteFinish: { stabilityThreshold: 200, pollInterval: 50 },
    },
  },
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), { name: 'demo-auth', configureServer: installDemo, configurePreviewServer: installDemo }],
})
