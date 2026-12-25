import { defineConfig } from 'vitest/config'

export default defineConfig({
  define: {
    __BRIDLE_DEMO_MODE__: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/api/demoMode.test.ts'],
  },
})
