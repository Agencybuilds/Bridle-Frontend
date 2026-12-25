/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { cspPlugin } from './config/csp.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const demo = (process.env.VITE_DEMO_MODE ?? env.VITE_DEMO_MODE) === 'true'

  return {
    // Served from a subpath on GitHub Pages (the demo build); '/' otherwise.
    base: process.env.VITE_BASE_PATH ?? '/',
    plugins: [
      react(),
      // Build-only <meta> CSP — see config/csp.ts for what it allows and why.
      cspPlugin({
        demo,
        apiUrl: process.env.VITE_BRIDLE_API_URL ?? env.VITE_BRIDLE_API_URL ?? 'http://localhost:8000',
        rpcUrl: process.env.VITE_SOROBAN_RPC_URL ?? env.VITE_SOROBAN_RPC_URL ?? 'https://soroban-testnet.stellar.org',
      }),
    ],
    define: {
      // Compile-time constant so real builds drop the demo code entirely —
      // see src/demo/demoMode.ts.
      __BRIDLE_DEMO_MODE__: JSON.stringify(demo),
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
      exclude: ['**/node_modules/**', '**/e2e/**', '**/dist/**', 'src/api/demoMode.test.ts'],
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}', 'config/**/*.ts'],
        exclude: ['src/**/*.test.{ts,tsx}', 'config/**/*.test.ts', 'src/test/**', 'src/main.tsx', 'src/vite-env.d.ts'],
        reporter: ['text-summary', 'html', 'json-summary'],
        // Coverage floor. It only ever goes UP: when a PR raises coverage,
        // raise these to just under the new numbers in the same PR. Never
        // lower them to make CI pass. Baseline on 2026-10-08 main: 29.4%
        // lines. See CONTRIBUTING.md, "Tests".
        thresholds: {
          lines: 87,
          statements: 85,
          branches: 84,
          functions: 78,
        },
      },
    },
  }
})
