#!/usr/bin/env node
/**
 * Builds the zero-dependency single-file Node CLI bundle (dist/pw-entropy.mjs).
 */
import { chmodSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const distDir = path.join(root, 'dist');
const outFile = path.join(distDir, 'pw-entropy.mjs');

mkdirSync(distDir, { recursive: true });

await build({
  entryPoints: [path.join(root, 'src', 'cli.ts')],
  outfile: outFile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  minify: false,
  banner: {
    js: '#!/usr/bin/env node',
  },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version ?? '1.0.0'),
  },
});

chmodSync(outFile, 0o755);
console.log(`[build-cli] wrote dist/pw-entropy.mjs (v${pkg.version})`);
