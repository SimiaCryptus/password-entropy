# Onboarding & Agent Reference

Fast orientation for human contributors and AI coding agents working on **Honest Password Entropy** (`Tools/tools/password-entropy`).

## Key Facts

- **Live URL**: `https://pw.cognotik.com/`
- **Portal Companion**: `https://tools.cognotik.com/companion/password-entropy/`
- **Stack**: TypeScript 5.8 (`strict: true`), Vite 6, Vitest 3 + `fast-check`, ESLint 9, Stylelint 16, ThemeCAD (13 OKLCH themes), `@cognotik/e2e-demo-kit`.
- **Runtime Dependencies**: Zero.

## Essential Commands

```bash
npm install               # Install devDependencies
npm run dev               # Vite dev server
npm run check             # Full fail-at-end quality gate (format, lint, typecheck, test, build, theme)
npm run typecheck         # Verify DOM-free core (tsconfig.core.json) + full app (tsconfig.json)
npm run test:coverage     # Vitest unit + fast-check property tests (>=80% core coverage)
npm run build             # Build PWA (dist/), library (dist/lib/), and offline SW (dist/sw.js)
npm run theme:solve       # Regenerate src/shared/themes.css & theme-manifest.js via ThemeCAD
```

## Key Entry Points

- `src/core/index.ts` — Pure MDL engine barrel (`solvePasswordMDL`, `computeCounterfactuals`, `formatCrackTime`, `samplePassphraseWords`).
- `src/embed/index.ts` — Library barrel (`<honest-password-input>`, `defineHonestPasswordInput`, `mount`).
- `src/lab/main.ts` — Standalone Adversarial Lab PWA entry.
- `src/shared/logger.ts` — Structured logger with mandatory secret redaction.
- `scripts/check.mjs` — Unified local + CI quality gate.
- `e2e/` — Narrated Playwright demo suite (`@cognotik/e2e-demo-kit`).
- `demo/main-video/` — Deterministic HyperFrames showcase trailer (`demo/demo.mp4`).

## Invariants Never to Break

1. `src/core/` MUST remain 100% DOM-free (`tsc -p tsconfig.core.json --noEmit`).
2. Raw passwords and PII values MUST NEVER be logged or persisted.
3. All lint/format/typecheck/theme checks MUST pass with zero warnings.
