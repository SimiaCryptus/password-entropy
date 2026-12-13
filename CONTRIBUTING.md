# Contributing to Honest Password Entropy

## Prerequisites

- **Node.js >= 22.0.0**
- **npm >= 10**

## Local Workflow

```bash
npm install
npm run dev          # Local dev server
npm run format       # Format all files with Prettier
npm run check        # Run full fail-at-end quality gate
```

## Quality Gates

Every pull request must pass `npm run check` with zero warnings:

- **Formatting**: Prettier 3 (`npm run format:check`)
- **Linting**: ESLint 9 (`--max-warnings=0`), Stylelint 16, HTMLHint, markdownlint-cli2
- **Type Safety**: `tsc -p tsconfig.core.json --noEmit` (DOM-free core) and `tsc -p tsconfig.json --noEmit`
- **Testing & Coverage**: Vitest unit + `fast-check` property tests (`>= 80%` core coverage)
- **Build**: Production PWA + library `.mjs`/`.d.ts` + offline service worker
- **ThemeCAD**: `npm run theme:check` (`--strict`)

## Security Rule for Contributors

Never log raw password inputs, PII context fields, or counterfactual password strings. Use `createLogger(scope)` from `src/shared/logger.ts` and log only non-sensitive metadata (input length, bit totals, timings).
