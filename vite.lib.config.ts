import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

export default defineConfig({
  build: {
    outDir: 'dist/lib',
    emptyOutDir: true,
    sourcemap: true,
    lib: {
      entry: {
        index: resolve(import.meta.dirname, 'src/embed/index.ts'),
        core: resolve(import.meta.dirname, 'src/core/index.ts'),
        element: resolve(import.meta.dirname, 'src/embed/honest-password-input.ts'),
      },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.mjs`,
    },
  },
  plugins: [
    dts({
      include: ['src/core/**/*.ts', 'src/embed/**/*.ts', 'src/shared/logger.ts'],
      outDir: 'dist/lib',
      rollupTypes: false,
    }),
  ],
});
