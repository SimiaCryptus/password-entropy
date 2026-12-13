import { execSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

function getGitSha(): string {
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return 'dev';
  }
}

function copyDocsPlugin() {
  return {
    name: 'copy-docs-to-dist',
    closeBundle() {
      const srcDir = resolve(import.meta.dirname, 'docs');
      const outDir = resolve(import.meta.dirname, 'dist', 'docs');
      mkdirSync(outDir, { recursive: true });
      for (const file of readdirSync(srcDir)) {
        if (file.endsWith('.md')) {
          copyFileSync(resolve(srcDir, file), resolve(outDir, file));
        }
      }
      copyFileSync(
        resolve(import.meta.dirname, 'logo.svg'),
        resolve(import.meta.dirname, 'dist', 'logo.svg')
      );
    },
  };
}

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '1.0.0'),
    __GIT_SHA__: JSON.stringify(getGitSha()),
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        embed: resolve(import.meta.dirname, 'embed.html'),
        exampleEmbed: resolve(import.meta.dirname, 'examples/embed.html'),
      },
    },
  },
  plugins: [copyDocsPlugin()],
});
