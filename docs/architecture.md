# Architecture Overview

## Module Boundaries

```text
src/
├── core/          # Pure, zero-DOM MDL engine (tsconfig.core.json -> dist/lib/core.mjs)
│   ├── coding.ts          # Universal coding (Elias gamma/delta, binomial, crack time)
│   ├── naive.ts           # Traditional pool-based Shannon baseline
│   ├── transitions.ts     # Markov transition matrix P(m_i | m_{i-1})
│   ├── solver.ts          # Beam Viterbi K-best DAG lattice solver (capped at 128 chars)
│   ├── counterfactuals.ts # Parse-tree perturbation gradient engine
│   ├── generators/        # charset, dictionary, keyboard, patterns, pii, transducers
│   └── data/              # 3,500-word Zipf dictionary, char frequencies, keyboards, l33t
├── embed/         # Reusable Web Component + imperative mount + iframe bridge
│   ├── honest-password-input.ts
│   ├── iframe-bridge.ts
│   └── index.ts           # -> dist/lib/index.mjs + .d.ts
├── shared/        # Cross-cutting infrastructure
│   ├── logger.ts          # Level-gated logger with ring buffer & zero-secret redaction
│   ├── diagnostics.ts     # Sanitized diagnostics report builder
│   └── themes.css         # ThemeCAD-generated 13-theme OKLCH custom properties
└── lab/           # Standalone Adversarial Lab PWA shell & interactive views
    ├── main.ts            # App bootstrap & SW registration
    ├── state.ts           # Reactive LabStateStore + curated presets + module sensitivity deltas
    ├── topbar.ts          # Standard Cognotik topbar (portal link, theme, docs, install, About)
    ├── about-modal.ts     # Accessible <dialog> About modal + diagnostics export
    └── *-view.ts          # ledger, ribbon, advisor, attacker-panel, hypotheses
```

## Build Outputs

- **`npm run build:app`** (`vite.config.ts`): Emits `dist/` containing `index.html`, `embed.html`, `examples/embed.html`, hashed assets, `docs/*.md`, `logo.svg`, favicons, and `manifest.webmanifest`.
- **`npm run build:lib`** (`vite.lib.config.ts`): Emits `dist/lib/{index,core,element}.mjs` and TypeScript `.d.ts` declarations.
- **`node scripts/build-sw.mjs`**: Generates `dist/sw.js` with a content-hashed cache name precaching all app shell assets for offline PWA operation.
