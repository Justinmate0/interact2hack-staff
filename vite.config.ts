import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    // Spec 17 (H-59.a): la interfaz queda guardada en el celular y abre sin conexión.
    // Solo se precachea la app; Supabase y los mapas siempre van a la red. El manifiesto es public/manifest.webmanifest.
    VitePWA({
      // autoUpdate con injectRegister 'auto': la versión nueva entra sola (skipWaiting + clientsClaim), no queda pegada la vieja.
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,webmanifest}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
})
