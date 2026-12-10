import { defineConfig, devices } from '@playwright/test'

// Spec 10 (H-35): pruebas de punta a punta a 390 px. Nunca tocan el Supabase de producción:
// la app se compila con una URL ficticia y las respuestas del servidor se simulan con page.route.
export const SUPABASE_FICTICIO = 'https://e2e.supabase.invalid'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    ...devices['Desktop Chrome'],
    viewport: { width: 390, height: 844 },
    trace: 'off',
  },
  webServer: {
    command: 'npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // Las variables del proceso ganan a los archivos .env: nada de .env.local entra en esta compilación.
    env: { VITE_SUPABASE_URL: SUPABASE_FICTICIO, VITE_SUPABASE_PUBLISHABLE_KEY: 'clave-ficticia-de-pruebas' },
  },
})
