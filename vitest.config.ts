import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: false,
    root: '.',
    coverage: {
      provider: 'v8',
      all: true,
      include: ['src/**/*.ts'],
      exclude: ['src/cli.ts', 'src/**/types.ts'],
      reporter: ['text', 'lcov', 'html'],
      thresholds: {
        statements: 70,
        functions: 70,
        lines: 70,
        branches: 60,
      },
    },
  },
});
