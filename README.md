# Honest Password Entropy

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](./LICENSE)
[![Live App](https://img.shields.io/badge/Live%20App-pw.cognotik.com-10b981)](https://pw.cognotik.com/)

**Honest Password Entropy** evaluates password strength as a Minimum Description Length (MDL) compression problem—$H^*(S) = \min_\pi \big(L(\pi) + L(S \mid \pi)\big)$—using a $K$-best Viterbi DAG lattice solver over lexical, spatial keyboard, sequence, repetition, personal-context (PII), and mutation transducer models. It ships as both a standalone offline-capable **Progressive Web App (PWA)** and a zero-dependency **embeddable TypeScript library + `<honest-password-input>` Web Component**.

## Quickstart

Requires **Node.js >= 22**.

```bash
npm install
npm run dev          # Start local Vite dev server
npm run check        # Run full quality gate (format, lint, typecheck, coverage, build, theme)
npm run build        # Build PWA (dist/), library (dist/lib/), and service worker (dist/sw.js)
npm run test         # Run Vitest unit & property-based tests
```

## Library Usage

### Core MDL Engine (Zero DOM)

```ts
import { solvePasswordMDL, computeCounterfactuals } from '@cognotik/password-entropy/core';

const result = solvePasswordMDL('P@ssw0rd123!', {}, { name: 'Alex Morgan' });
console.log(result.honestBits, result.naiveBits, result.taxBits);

const edits = computeCounterfactuals('P@ssw0rd123!', {}, {}, result);
```

### Embeddable Web Component & Imperative `mount()`

```html
<script type="module" src="./dist/lib/index.mjs"></script>
<honest-password-input
  label="Create Account Password"
  min-bits="50"
  context='{"name":"Alex Morgan","username":"amorgan"}'
></honest-password-input>
```

```ts
import { mount } from '@cognotik/password-entropy';

const handle = mount(document.getElementById('mount')!, {
  minBits: 64,
  theme: 'dark',
  onChange: (detail) => console.info(detail.honestBits, detail.isStrong),
});
```

## Architecture Overview

- `src/core/`: Pure, DOM-free MDL lattice solver, 6 generator families, Markov transitions, counterfactual gradient advisor, and Zipf-ranked dictionary (`tsconfig.core.json`).
- `src/embed/`: Shadow DOM `<honest-password-input>` custom element, idempotent `defineHonestPasswordInput()`, imperative `mount()`, and chromeless `embed.html` `postMessage` bridge.
- `src/lab/`: Standalone Adversarial Lab PWA workbench, ThemeCAD 13-theme switcher, standard Cognotik topbar, and accessible About/Diagnostics modal.
- `src/shared/`: Level-gated structured logger with strict zero-secret redaction and diagnostics builder.

## Documentation

- [End-User Overview (`COGNOTIK.md`)](./COGNOTIK.md)
- [Model & Algorithm Specification (`docs/model.md`)](./docs/model.md)
- [Data & Format Specification (`docs/format.md`)](./docs/format.md)
- [Embedding Guide (`docs/embedding.md`)](./docs/embedding.md) & [Live Demo (`examples/embed.html`)](./examples/embed.html)
- [Architecture (`docs/architecture.md`)](./docs/architecture.md)
- [Security & Privacy (`docs/security.md`)](./docs/security.md)
- [Onboarding & Agent Reference (`docs/onboarding.md`)](./docs/onboarding.md)
- [Contributing (`CONTRIBUTING.md`)](./CONTRIBUTING.md)

## License

Licensed under the [Apache License, Version 2.0](./LICENSE).
