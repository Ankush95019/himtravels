import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.spec.ts', 'test/**/*.spec.ts'],
  },
  resolve: {
    alias: {
      '@giricab/types': path.resolve(__dirname, '../../packages/types/src/index.ts'),
      '@giricab/validation': path.resolve(__dirname, '../../packages/validation/src/index.ts'),
    },
  },
});
