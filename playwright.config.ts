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
    baseURL: 'http://localhost:4317',
    ...devices['Desktop Chrome'],
    viewport: { width: 390, height: 844 },
    trace: 'off',
    // Spec 17: el service worker no deja que page.route vea las llamadas; solo lo permiten las pruebas de la app instalada.
    serviceWorkers: 'block',
  },
  webServer: {
    // Puerto propio y sin reutilizar: nunca se prueba contra un `vite preview` abierto con datos reales.
    command: 'npx vite build --mode e2e --outDir dist-e2e && npx vite preview --outDir dist-e2e --port 4317 --strictPort',
    url: 'http://localhost:4317',
    reuseExistingServer: false,
    timeout: 120_000,
    // Las variables del proceso ganan a los archivos .env, así que la URL y la clave son siempre las ficticias.
    // Con --mode e2e, Vite lee .env.e2e(.local) y no .env.production; .env.local sí se lee, por eso se fijan
    // aquí todas las VITE_* que usa la app.
    env: { VITE_SUPABASE_URL: SUPABASE_FICTICIO, VITE_SUPABASE_PUBLISHABLE_KEY: 'clave-ficticia-de-pruebas', VITE_MODO_DEMO: '' },
  },
})
