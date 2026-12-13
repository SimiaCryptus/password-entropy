import { defineConfig } from 'vitest/config';

const isCi = Boolean(process.env.CI);

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify('1.0.0-test'),
    __GIT_SHA__: JSON.stringify('test'),
  },
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.test.ts'],
    reporters: isCi ? ['default', 'junit'] : ['default'],
    outputFile: isCi ? { junit: 'reports/junit.xml' } : undefined,
    coverage: {
      provider: 'v8',
      include: ['src/core/**/*.ts', 'src/shared/logger.ts', 'src/shared/diagnostics.ts'],
      exclude: ['src/core/data/dictionary.ts'],
      reporter: ['text', 'lcov', 'json-summary'],
      reportsDirectory: 'coverage',
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
      },
    },
  },
});
