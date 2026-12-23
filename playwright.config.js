import { defineConfig } from '@playwright/test'

const port = 5178
const signedInPort = 5179

// `demo` runs without Supabase env, so no login is involved. `signed-in` runs the
// real login paths against stubbed responses.
// Set PLAYWRIGHT_CHANNEL=chrome to reuse a locally installed Chrome instead of
// downloading a browser.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30000,
  fullyParallel: true,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'demo', testMatch: 'demo.spec.js' },
    { name: 'signed-in', testMatch: 'signed-in.spec.js', use: { baseURL: `http://localhost:${signedInPort}` } },
  ],
  webServer: [
    {
      command: `npm run dev -- --port ${port} --strictPort`,
      url: `http://localhost:${port}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120000,
    },
    {
      // Same app with login enabled; the spec answers every Supabase and API call itself.
      command: `npm run dev -- --port ${signedInPort} --strictPort`,
      url: `http://localhost:${signedInPort}`,
      env: { VITE_SUPABASE_URL: 'http://supabase.test', VITE_SUPABASE_ANON_KEY: 'test-anon-key' },
      reuseExistingServer: !process.env.CI,
      timeout: 120000,
    },
  ],
})
