# Cognotik Tool Upgrade Plan: `password-entropy`

This document plans the work required to graduate **Honest Password Entropy** (`Tools/tools/password-entropy`) from a standalone `Math/` experiment into a first-class **Cognotik Tool** fully compliant with [`Tools/docs/standards.md`](../../../docs/standards.md) and [`Tools/docs/e2e-demo-standard.md`](../../../docs/e2e-demo-standard.md).

---

## 1. Current-State Audit & Gap Analysis

### What Already Works Well

`password-entropy` already has a strong, self-contained, zero-dependency vanilla ESM foundation (~8,900 LOC):

- **Core MDL Engine (`src/engine/` & `src/data/`)**: K-Best Viterbi / DAG lattice solver (`solver.js`), universal coding primitives (`coding.js`), naive Shannon baseline (`naive.js`), Markov transition matrix (`transitions.js`), counterfactual gradient advisor (`counterfactuals.js`), and 6 generator modules (`dictionary`, `keyboard`, `patterns`, `pii`, `transducers`, `charset`) backed by a 3,500-word Zipf-ranked dictionary (`data/dictionary.js`).
- **Interactive Adversarial Lab (`index.html`, `src/lab/`, `styles/`)**: Preset scenarios, character index ruler, dual Naive vs. Honest entropy ledger, stacked multi-layer segmentation ribbon, attacker sophistication toggles + personal context sandbox, competing hypotheses explorer, and actionable counterfactual advisor.
- **Embeddable Web Component (`src/component/honest-password-input.js`)**: Shadow DOM custom element `<honest-password-input>` with live metering, inline pills, 1-click counterfactual fixes, passphrase generation, and `entropy-change` `CustomEvent` payloads.
- **End-User Narrative (`README.md`)**: Already written in the accessible, non-developer narrative voice expected for `COGNOTIK.md`.

### Compliance Gap Matrix (vs. `Tools/docs/standards.md`)

| Standard Area                     | Current State                                                                                                                                               | Target State                                                                                                                                                                                                                             | Reference Exemplar                                                                           |
| :-------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------- |
| **1. Repo Layout & Metadata**     | No `LICENSE`, no `docs/`, `entry.json` uses deprecated `pitch` & `category: "lab"`, stale `math.cognotik.com` SEO block in `index.html`                     | Canonical layout (`README.md`, `COGNOTIK.md`, `LICENSE`, `entry.json`, `logo.svg`, `theme.themecad.js`, `docs/`, `e2e/`, `demo/`, `terraform/`, `deploy.sh`, `scripts/check.mjs`, `.github/workflows/ci.yml`)                            | `tools/tartlet/`                                                                             |
| **2. Nav, Chrome & About**        | Custom header with view tabs only; no portal link, theme switcher, docs menu, demo link, install button, or About modal                                     | Standard `<header class="topbar">` + accessible `<dialog>` About modal with portal/companion/GitHub links, privacy statement, log-level selector, Copy Diagnostics, keyboard shortcuts                                                   | `tools/git-untangle/gitscope/src/AboutModal.tsx`, `tools/tartlet/apps/playground/index.html` |
| **3. Icons & ThemeCAD**           | No `logo.svg`, no favicons, hardcoded dark-only CSS variables in `styles/*.css` and Shadow DOM                                                              | `logo.svg` (512×512), `favicon.svg` (64×64, ≤ 7 primitives), raster/PWA icon set, `theme.themecad.js` solving 15 tokens across 13 themes (7 dark / 6 light)                                                                              | `Tools/theme.themecad.js`, `tools/tartlet/logo.svg`                                          |
| **4. Documentation**              | Narrative `README.md` + historical `idea.md`/`plan.md`; no developer `README.md`, no `COGNOTIK.md`, no `docs/*`                                             | Three-tier overview (`README.md`, `COGNOTIK.md`, `entry.json`) + `docs/{model,format,embedding,architecture,security,onboarding}.md` + `CONTRIBUTING.md`                                                                                 | `tools/tartlet/docs/`, `tools/Rotor/doc/security.md`                                         |
| **5. Dual-Mode PWA + Library**    | Unbundled raw ESM; `<honest-password-input>` exists but no `package.json`, no standalone bundle, no `mount()`, no `examples/embed.html`, no PWA manifest/SW | Offline-capable PWA (`manifest.webmanifest`, build-versioned `sw.js`) + dual-distribution library (`exports` + `.d.ts` + standalone `.mjs`/`.umd.js` + `defineHonestPasswordInput()` + `mount()` + `examples/embed.html` + `embed.html`) | `tools/Markdown2/apps/lib`, `tools/tartlet/`, `tools/RTS/`                                   |
| **6. Structured Logging**         | None                                                                                                                                                        | Level-gated `createLogger(scope)` with bounded ring buffer, `buildDiagnosticsReport()`, and **strict zero-secret redaction** (never logs passwords or PII values)                                                                        | `tools/git-untangle/gitscope/src/logger.ts`                                                  |
| **7. Build, Quality Gates & CI**  | No `package.json`, no TypeScript, no linter/formatter, no unit tests, no `scripts/check.mjs`, no CI                                                         | Node `>= 22`, Vite + TypeScript strict mode, Prettier 3, ESLint 9 (`--max-warnings=0`), Stylelint 16, HTMLHint, markdownlint, Vitest (`>= 80%` core coverage) + `fast-check`, `scripts/check.mjs`, `.github/workflows/ci.yml`            | `tools/tartlet/`, `tools/DataCalculator/`                                                    |
| **8. E2E Demos & Main Video**     | None                                                                                                                                                        | `e2e/` consuming `@cognotik/e2e-demo-kit` (4–5 episodes) + `demo/main-video/` HyperFrames trailer (`demo/demo.mp4`, 1920×1080 @ 30fps)                                                                                                   | `tools/tartlet/e2e/`, `tools/entropy-codec/demo/main-video/`                                 |
| **9. Portal, Terraform & Deploy** | Not in `Tools/manifest.json`, `Tools/deploy-all.sh`, or `Tools/companion/`; stale references remain in `Math/`                                              | `terraform/` (S3 + CloudFront + ACM + Route53 + remote S3 state), resilient `deploy.sh`, wired into `Tools/deploy-all.sh` & portal build, legacy `Math/` references cleaned up                                                           | `tools/tartlet/terraform/`, `Tools/deploy-all.sh`                                            |

---

## 2. Confirmed Decisions

1. **Production Subdomain**: `https://pw.cognotik.com/` (used in `entry.json` `href`, `terraform/variables.tf`, `terraform/backend.tf`, `deploy.sh`, and SEO canonical URLs).
2. **License**: `Apache-2.0` (`LICENSE` at repo root and `"license": "Apache-2.0"` in `package.json` and `entry.json`).
3. **TypeScript Migration**: Migrate `src/` to strict TypeScript (`strict: true`) in Phase 1 so the embeddable library ships genuine `.d.ts` declarations and satisfies `typescript-eslint` `strictTypeChecked` + `stylisticTypeChecked`.
4. **Legacy `Math/` Cleanup**: Prune `password-entropy` references from `Math/` (no redirect stub needed; `Math/companion/` is autogenerated).

---

## 3. Target Repository Layout

```text
Tools/tools/password-entropy/
├── README.md                        # Developer/GitHub README (install, build, API, architecture)
├── COGNOTIK.md                      # End-user / portal README (evolved from current README.md)
├── CONTRIBUTING.md                  # Local setup, scripts/check.mjs, PR conventions
├── LICENSE                          # Apache-2.0
├── entry.json                       # Canonical portal manifest sidecar
├── logo.svg                         # 512x512 representative SVG emblem
├── theme.themecad.js                # ThemeCAD 13-theme OKLab palette definition
├── package.json                     # Node >=22, dual exports, build/test/lint/check scripts
├── tsconfig.json
├── vite.config.ts                   # PWA app + standalone library build targets
├── vitest.config.ts                 # Unit & property tests with >=80% core coverage gate
├── eslint.config.js                 # ESLint 9 flat config (--max-warnings=0)
├── .prettierrc.json / .prettierignore
├── .stylelintrc.json
├── .htmlhintrc
├── .markdownlint-cli2.jsonc
├── deploy.sh                        # Resilient S3 + CloudFront deploy script
├── public/
│   ├── favicon.svg                  # 64x64 distilled emblem (<=7 primitives, <4 KB)
│   ├── favicon-32.png
│   ├── apple-touch-icon.png         # 180x180 opaque on #0a0d14
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── maskable-512.png             # 80% safe zone
│   └── manifest.webmanifest         # Standalone PWA manifest
├── index.html                       # Standalone Adversarial Lab PWA shell
├── embed.html                       # Chromeless iframe embed entry point
├── examples/
│   └── embed.html                   # Plain third-party host page embedding demo
├── src/
│   ├── core/                        # Zero-DOM pure engine (exported as library core)
│   │   ├── index.ts                 # Public core barrel (solvePasswordMDL, computeCounterfactuals, ...)
│   │   ├── types.ts                 # Canonical types for segments, hypotheses, PII context, policy
│   │   ├── coding.ts
│   │   ├── naive.ts
│   │   ├── transitions.ts
│   │   ├── solver.ts
│   │   ├── counterfactuals.ts
│   │   ├── generators/              # charset, dictionary, keyboard, patterns, pii, transducers
│   │   └── data/                    # dictionary, char-frequencies, keyboards, l33t-table
│   ├── embed/                       # Embeddable Web Component + imperative mount API
│   │   ├── index.ts                 # defineHonestPasswordInput(), mount(), HonestPasswordInput
│   │   ├── honest-password-input.ts # Shadow DOM custom element (ThemeCAD-aware)
│   │   └── iframe-bridge.ts         # Typed postMessage bridge for embed.html
│   ├── shared/
│   │   ├── logger.ts                # Structured level-gated logger with secret redaction
│   │   ├── diagnostics.ts           # buildDiagnosticsReport() (zero-secret guaranteed)
│   │   └── themes.css / theme-manifest.js  # Generated by ThemeCAD
│   └── lab/                         # Standalone Adversarial Lab UI chrome & views
│       ├── main.ts
│       ├── state.ts
│       ├── topbar.ts                # Standard Cognotik topbar (portal link, theme, docs, install, About)
│       ├── about-modal.ts           # Standard <dialog> About modal + diagnostics + log level
│       ├── ledger-view.ts
│       ├── ribbon-view.ts
│       ├── advisor-view.ts
│       ├── attacker-panel.ts
│       └── hypotheses-view.ts
├── styles/
│   ├── main.css                     # Uses ThemeCAD --color-* tokens (no hardcoded dark-only hexes)
│   └── ribbon.css
├── tests/                           # Vitest unit, property-based (fast-check), and security tests
├── docs/
│   ├── cognotik-upgrade-plan.md     # This plan
│   ├── model.md                     # Non-code, non-UX MDL & algorithm specification
│   ├── format.md                    # JSON schemas for PII context, policy profiles, event payloads
│   ├── embedding.md                 # Web Component, ESM API, iframe postMessage & CSP guide
│   ├── architecture.md              # Module map, data flow, build outputs
│   ├── security.md                  # Threat model, zero-exfiltration, redaction, DoS bounds
│   └── onboarding.md                # Quickstart + machine-readable reference for AI agents
├── scripts/
│   ├── check.mjs                    # Fail-at-end local + CI quality gate
│   └── sw-build.mjs                 # Or vite-plugin-pwa for build-time precache manifest
├── e2e/                             # @cognotik/e2e-demo-kit Playwright narrated demo suite
│   ├── package.json
│   ├── playwright.config.ts
│   ├── buildSeriesIndex.ts
│   ├── fixtures/demoHarness.ts
│   └── demos/
│       ├── 01-naive-vs-honest.spec.ts
│       ├── 02-segmentation-ribbon.spec.ts
│       ├── 03-attacker-sandbox.spec.ts
│       ├── 04-counterfactual-advisor.spec.ts
│       └── 05-embeddable-component.spec.ts
├── demo/
│   ├── demo.mp4                     # 1920x1080 @ 30fps HyperFrames showcase trailer
│   ├── main-video/                  # trailer.config.json, compositions/, build-composition.mjs, render.sh
│   └── series/                      # Generated episode gallery, videos, SRT/VTT, timeline.json
├── terraform/
│   ├── backend.tf                   # S3 remote state (cognotik-terraform-state, use_lockfile = true)
│   ├── providers.tf
│   ├── variables.tf
│   ├── s3.tf
│   ├── cloudfront.tf
│   ├── acm.tf
│   ├── route53.tf
│   └── outputs.tf
└── .github/
    └── workflows/
        └── ci.yml                   # Push/PR validation workflow
```

---

## 4. Phased Implementation Plan

### Phase 1: Repository Foundation, TypeScript, Tooling & Quality Gates

**Goal**: Make `password-entropy` a standalone, typed, linted, tested, CI-verified package before layering on UI chrome and portal assets.

1. **Initialize Package & Build**:
   - Add `LICENSE` (Apache-2.0), `.gitignore` (`dist/`, `coverage/`, `reports/`, `node_modules/`, `.tts-cache/`, `terraform/.terraform/`), and `package.json` targeting `"engines": { "node": ">=22.0.0" }`.
   - Set up Vite 6 + TypeScript 5.8 (`strict: true`) with two clean build outputs:
     - **App build** (`dist/app/` or `dist/`): Standalone PWA (`index.html`, `embed.html`, `manifest.webmanifest`, `sw.js`, compiled docs).
     - **Library build** (`dist/lib/`): ESM (`index.mjs`, `core.mjs`, `element.mjs`), standalone zero-dep browser bundle (`honest-password-input.mjs` + `.umd.js`), and `.d.ts` declarations.
   - Reorganize `src/` into `src/core/` (zero DOM imports), `src/embed/`, `src/shared/`, and `src/lab/`.
   - Standardize `package.json` scripts: `dev`, `build`, `typecheck`, `lint`, `lint:fix`, `format`, `format:check`, `test`, `test:coverage`, `check`, `theme:solve`, `theme:check`.
2. **Formatting & Linting (`--max-warnings=0`)**:
   - Configure Prettier 3 (`semi: true`, `singleQuote: true`, `trailingComma: "es5"`, `printWidth: 100`, `tabWidth: 2`, `endOfLine: "lf"`).
   - Configure ESLint 9 flat config with `typescript-eslint` (`strictTypeChecked` + `stylisticTypeChecked`), banning `eval` / `new Function` and `no-console` in `src/` (enforcing the structured logger).
   - Configure Stylelint 16 (`stylelint-config-standard` + `stylelint-prettier`), HTMLHint, and `markdownlint-cli2` matching root `Tools/` baselines.
3. **Engine Hardening & Automated Test Suite (Vitest + `fast-check`)**:
   - Add defensive input bounds to `solver.js` / `buildSpanLattice()` (e.g., cap evaluated length or chunk long passphrases gracefully so a 10,000-character paste cannot freeze the main thread).
   - Write unit tests covering every generator (`charset`, `dictionary`, `keyboard`, `patterns`, `pii`, `transducers`), `coding.ts`, `transitions.ts`, `naive.ts`, `solver.ts`, `counterfactuals.ts`, and `<honest-password-input>` (via `happy-dom`/`jsdom`).
   - Add `fast-check` property-based tests verifying:
     - Determinism (`solvePasswordMDL(s)` is pure and repeatable).
     - Non-negativity and finite outputs for arbitrary ASCII, Unicode, emoji, whitespace, and empty strings.
     - Optimal derivation equals `min(hypotheses)` and segment spans tile `[0, s.length)` without gaps or overlaps.
     - Counterfactual suggestions strictly improve `honestBits` when reported with `deltaBits > 0`.
   - Enforce **`>= 80%`** coverage thresholds (lines, functions, branches, statements) on `src/core/` via `@vitest/coverage-v8`.
   - Emit JUnit XML (`reports/junit.xml`) when `CI=true`.
4. **Unified Check Script & CI**:
   - Create `scripts/check.mjs` running `format:check`, `lint`, `lint:css`, `lint:html`, `lint:md`, `typecheck`, `test:coverage`, `build`, and `theme:check` fail-at-end, writing `reports/check-summary.json` and appending to `$GITHUB_STEP_SUMMARY`.
   - Create `.github/workflows/ci.yml` (`push` to `main` + `pull_request`, `permissions: { contents: read }`, concurrency cancellation, frozen install, lint/format/typecheck, unit tests + coverage upload, production build, and `DEMO_VIDEO=0` Playwright smoke check once Phase 6 lands).

---

### Phase 2: Visual Identity, ThemeCAD & Standard App Chrome

**Goal**: Give the app unmistakable Cognotik suite cohesion, 13 accessible themes, and standardized navigation/About chrome.

1. **SVG Emblem & Icon Set (`cognotik-tool-svg-icon` standard)**:
   - Author `logo.svg` (`viewBox="0 0 512 512"`, self-contained, no external URLs/fonts/scripts): a domain-specific emblem (e.g., a segmented cryptographic lock / key-lattice with contrasting entropy bars) legible on both `#0a0d14` and `#f6f8fa`.
   - Author distilled `public/favicon.svg` (`viewBox="0 0 64 64"`, ≤ 7 primitives, `< 4 KB`, strokes ≥ 4–6 units, no `<text>`).
   - Generate raster quartet via `sharp` (or `Tools/scripts/generate-pwa-icons.cjs` pattern): `favicon-32.png`, `apple-touch-icon.png` (180×180 opaque `#0a0d14`), `icon-192.png`, `icon-512.png`, and `maskable-512.png` (80% safe zone).
   - Wire `<link rel="icon">`, `<link rel="apple-touch-icon">`, `<link rel="manifest">`, and `<meta name="theme-color" content="#0a0d14">` into `index.html`.
   - Strip the stale `<!-- manifest:seo:start -->` block referencing `math.cognotik.com` from `index.html`.
2. **ThemeCAD 13-Theme System**:
   - Author `theme.themecad.js` defining the canonical 15 tokens (`--color-canvas`, `--color-brand`, `--color-surface-1`, `--color-surface-2`, `--color-border`, `--color-text`, `--color-text-muted`, `--color-link`, `--color-brand-hover`, `--color-accent-2`, `--color-accent-2-hover`, `--color-success`, `--color-warning`, `--color-highlight`, `--color-on-accent`) across all 13 Cognotik themes (7 dark, 6 light) solved via `.themecad/themecad.mjs solve theme.themecad.js --strict --json`.
   - Refactor `styles/main.css`, `styles/ribbon.css`, and `honest-password-input.ts` Shadow DOM styles to consume `--color-*` tokens (with semantic fallbacks for standalone embedded usage), supporting both `prefers-color-scheme` and `[data-theme="..."]`.
3. **Standard Top Navigation Bar (`<header class="topbar">`)**:
   - **Left**: `favicon.svg` emblem + `Honest Password Entropy` title, subtle **Cognotik Tools ↗** back-link (`https://tools.cognotik.com`, `aria-label="All Cognotik Tools"`), and view switcher (`Adversarial Lab` / `Component Playground`).
   - **Right**:
     1. **Theme Switcher**: Select/cycle across all 13 ThemeCAD themes (defaulting to `prefers-color-scheme`, persisted in `localStorage`).
     2. **Docs Menu (`<details class="docs-menu">`)**: Links to Getting Started, Model & Algorithm (`docs/model.md`), Data & Policy Format (`docs/format.md`), Embedding Guide (`docs/embedding.md`), Security & Privacy (`docs/security.md`), Keyboard Shortcuts, and raw `docs/onboarding.md` for AI agents.
     3. **Demos Link**: Points to `https://tools.cognotik.com/tools/password-entropy/demo/series/`.
     4. **Install App Button**: Hidden until `beforeinstallprompt`, triggers PWA install.
     5. **About Button (`?` / `About`)**: Opens the standardized About `<dialog>`.
4. **Standard About `<dialog>` & Accessibility**:
   - Modeled on `tools/git-untangle/gitscope/src/AboutModal.tsx`:
     - Emblem, title, 1-sentence summary, build version + git SHA (injected via Vite `define`), SPDX license (`Apache-2.0`).
     - All 6 standard links (`target="_blank" rel="noopener noreferrer"`): Cognotik Tools Portal, Portal Companion Page (`https://tools.cognotik.com/companion/password-entropy/`), GitHub Repo, Report an Issue, Documentation, Demo Series.
     - **Privacy & Local-First Statement**: _"Runs 100% locally in your browser. Passwords and personal context never leave your device, are never transmitted over the network, and are never written to logs or diagnostics."_
     - **Runtime & Diagnostics**: Live log-level selector (`silent` / `error` / `warn` / `info` / `debug`) + **Copy Diagnostics** button.
   - Keyboard accessibility: focusable topbar controls with `:focus-visible`, modal focus trap + `Escape` close + focus restore, `?` shortcut when focus is outside text inputs.

---

### Phase 3: Security-First Structured Logging & Diagnostics

**Goal**: Meet Section 6 of `standards.md` with heightened sensitivity for a password tool.

1. **Structured Logger (`src/shared/logger.ts`)**:
   - Port the `gitscope/src/logger.ts` pattern: `createLogger(scope)` prefixing `[password-entropy:<scope>]`.
   - Standard levels: `"silent" | "error" | "warn" | "info" | "debug"` with priority: programmatic option → `?log=` / `?debug` → `localStorage['password-entropy-log-level']` → environment default (`debug` in dev, `info` in prod app, `warn` in embeddable library).
   - Bounded ring buffer (250 entries) + value truncation.
2. **Zero-Secret Redaction Guarantee**:
   - Explicitly redact any key matching `/pass|secret|pwd|token|pii|name|birth|user|prev|candidate|suggestion/i` before storing in the ring buffer or printing to console.
   - Log only safe operational telemetry (e.g., `{ inputLength: 12, honestBits: 18.4, naiveBits: 78.6, edgeCount: 41, solveMs: 1.2, activeModules: [...] }`).
   - Implement `buildDiagnosticsReport()` returning sanitized app version, commit SHA, browser/UA, active theme, PWA/offline status, active attacker toggles (booleans only, never PII strings), and redacted ring buffer.
   - Add dedicated unit tests in `tests/logger.test.ts` asserting that sentinel passwords and PII strings never appear anywhere in serialized log entries or diagnostic reports.

---

### Phase 4: Dual-Mode Architecture — Offline PWA + Embeddable Library

**Goal**: Make `password-entropy` both an installable offline workbench and a drop-in library that other web apps (and Cognotik tools like `Markdown2`) can embed cleanly.

1. **Progressive Web App (PWA)**:
   - Add `public/manifest.webmanifest` (`name: "Honest Password Entropy"`, `short_name: "Entropy Lab"`, `display: "standalone"`, `start_url: "./"`, `scope: "./"`, `background_color: "#0a0d14"`, `theme_color: "#0a0d14"`, full icon set including `maskable-512.png`, `launch_handler: { "client_mode": "focus-existing" }`).
   - Add a build-time-versioned Service Worker (`vite-plugin-pwa` or build-generated `sw.js` with content-hashed precache list) so the entire solver, dictionary, and UI work 100% offline.
   - Disable SW registration when running in `embed.html` or local test/server mode.
2. **Embeddable Library (`src/embed/`)**:
   - Export `defineHonestPasswordInput(tagName = 'honest-password-input')` (idempotent; never throws if already registered).
   - Export imperative `mount(container, options)` returning `{ update(opts), getState(), evaluate(password), destroy() }`.
   - Support theme synchronization (`theme="dark" | "light" | ...` attribute, inherited `[data-theme]`, and CSS custom property overrides) and multi-instance isolation with zero global state.
   - Ensure full cleanup in `disconnectedCallback()` and `destroy()`.
   - Add chromeless `embed.html` for sandboxed `<iframe>` embedding configured via typed `postMessage` (explicitly forbidding passwords in URL query strings for security!).
   - Ship `examples/embed.html` demonstrating:
     - Plain HTML host page (no framework) mounting 2 independent `<honest-password-input>` instances (e.g., personal account vs. enterprise policy).
     - Passing `min-bits` and `context` from the host page.
     - Listening to `entropy-change` events and gating a form submit button.
     - Live host-controlled light/dark theme switching.
   - Add an automated Playwright smoke test verifying `examples/embed.html` and `embed.html` render and respond to input with zero console/page errors.

---

### Phase 5: Documentation Suite

**Goal**: Split documentation cleanly by audience and concern per Section 4 of `standards.md`.

1. **Three-Tier Overview**:
   - **`COGNOTIK.md`**: Migrate and polish the current narrative `README.md` (no build/dev commands), adding a privacy/offline section and links to launch the app, watch the demo series, and inspect the GitHub repo.
   - **`README.md`**: Author a concise developer README with CI/license/live-app badges, 1-paragraph summary, architecture overview, quickstart (`npm install`, `npm run dev`, `npm run check`, `npm run build`), library usage snippets (Web Component + ESM `solvePasswordMDL`), and links to `docs/`.
   - **`entry.json`**: Upgrade to canonical `ENTRY_KEY_ORDER` schema:

     ```json
     {
       "id": "password-entropy",
       "title": "Honest Password Entropy",
       "description": "Evaluate password strength as a Minimum Description Length compression problem. Inspect stacked adversarial parse trees, toggle attacker knowledge, test personal context leakage, or embed <honest-password-input> in your own forms.",
       "tags": [
         "security",
         "password",
         "entropy",
         "information-theory",
         "mdl",
         "web-component",
         "typescript",
         "pwa"
       ],
       "category": "tool",
       "href": "https://pw.cognotik.com/",
       "readme": "COGNOTIK.md",
       "demo": "demo/series/index.html",
       "video": "demo/demo.mp4",
       "thumbnail": "logo.svg",
       "author": "SimiaCryptus",
       "license": "Apache-2.0",
       "section": "tools",
       "icon": "PE",
       "launchLabel": "Open Password Entropy"
     }
     ```

2. **Technical Specifications (`docs/`)**:
   - `docs/model.md`: Pure, non-code, non-UX mathematical specification of $H^*(S) = \min_\pi (L(\pi) + L(S \mid \pi))$, universal integer coding, Zipfian dictionary pricing, spatial keyboard walks, sequence/date/repeat generators, transducer composition, Markov transition matrix, $K$-best beam Viterbi complexity/bounds, counterfactual gradient search, and Mermaid diagrams.
   - `docs/format.md`: Formal JSON Schemas, validation rules, versioning, and annotated examples for:
     - Attacker Knowledge Profile & PII Context (`context` JSON).
     - `entropy-change` `CustomEvent` & `solvePasswordMDL()` result schema.
     - Optional redacted Audit Report export format.
   - `docs/embedding.md`: Copy-pasteable guides for `<honest-password-input>`, programmatic ESM `mount()` / `solvePasswordMDL()`, iframe `embed.html` + `postMessage` protocol, attributes/props/events table, theming, CSP compatibility, and bundle sizes.
   - `docs/architecture.md`: Package/module boundaries, data flow, dictionary packaging, and build outputs.
   - `docs/security.md`: Threat model, 100% local-first / zero-exfiltration guarantee, password-safe logging/redaction, solver DoS limits, CSP recommendations, and explicit non-goals (not a password manager, does not query external breach APIs).
   - `docs/onboarding.md`: Concise orientation + machine-readable reference for humans and AI agents (served raw alongside HTML docs in the built app).
   - `CONTRIBUTING.md`: Local dev, `npm run check`, and PR guidelines.

---

### Phase 6: E2E Narrated Demo Series & HyperFrames Showcase Video

**Goal**: Align with `Tools/docs/e2e-demo-standard.md` and `Tools/run-demo-series.sh`.

1. **Playwright Narrated Demo Suite (`e2e/`)**:
   - Create `e2e/package.json` depending on `"@cognotik/e2e-demo-kit": "file:../../../packages/e2e-demo-kit"`, `@playwright/test`, and `@types/node` with standard scripts (`demo:series`, `demo:series:fast`, `demo:ep`, `demo:index`, `demo:main-video`).
   - Create thin `e2e/playwright.config.ts`, `e2e/buildSeriesIndex.ts`, and `e2e/fixtures/demoHarness.ts` using `createPlaywrightConfig` and `createDemoHarness` (zero duplicated narrator/report/splash/motion code).
   - Author 5 focused demo episodes:
     1. `01-naive-vs-honest.spec.ts`: Compare `P@ssw0rd123!` naive vs. honest bits ("Human Predictability Tax") and generate a 4-word diceware passphrase.
     2. `02-segmentation-ribbon.spec.ts`: Inspect stacked transducer layers (`Tr0ub4dor&3`), bit-by-bit transition costs, and hover/pin runner-up hypotheses.
     3. `03-attacker-sandbox.spec.ts`: Enter personal context (name, birthdate, previous password `Summer2024!` → `Summer2025!`) and toggle attacker sophistication checkboxes to show Kerckhoffs's Principle.
     4. `04-counterfactual-advisor.spec.ts`: Apply 1-click counterfactual edits and observe immediate honest entropy jumps.
     5. `05-embeddable-component.spec.ts`: Switch to Component Playground + visit `examples/embed.html`, demonstrating `<honest-password-input>`, live `entropy-change` payload, and light/dark theme sync.
2. **Main Showcase Video (`demo/main-video/`)**:
   - Build a deterministic **HyperFrames** project (`trailer.config.json`, `compositions/`, `build-composition.mjs`, `render.sh`) consuming `demo/series/*/timeline.json` `segments.gameplay` and `events[]` to render `demo/demo.mp4` (1920×1080 @ 30fps, 45–90s).

---

### Phase 7: Infrastructure, Deployment, Portal Integration & `Math/` Cleanup

**Goal**: Host `password-entropy` on its own `*.cognotik.com` subdomain, wire it into the `Tools/` portal & automation, and clean up all leftover `Math/` references.

1. **Terraform & Deploy Script (`terraform/`, `deploy.sh`)**:
   - Add `terraform/` modeled on `tools/tartlet/terraform/` (`backend.tf` using `cognotik-terraform-state` in `us-east-1` with `key = "pw.cognotik.com/terraform.tfstate"`, `encrypt = true`, `use_lockfile = true`; `s3.tf`, `cloudfront.tf` with HTTPS redirect, `acm.tf`, `route53.tf` for `pw.cognotik.com` in zone `Z07503642SI78TKFLN23D`, `outputs.tf`).
   - Add executable, resilient `deploy.sh` that runs `npm run build`, auto-inits Terraform if `.terraform/` is missing (with env-var / CloudFront alias fallback), syncs `dist/` to S3, and invalidates CloudFront.
2. **Root `Tools/` Integration**:
   - Register `password-entropy` in `Tools/deploy-all.sh` (both `ALL_SITES` and `theme_file_for()`).
   - Verify `Tools/run-demo-series.sh --dry-run` discovers `tools/password-entropy/e2e/package.json` and `tools/password-entropy/demo/main-video/render.sh`.
   - Run root `Tools/` pipeline:

     ```bash
     npm run build      # manifest:build -> sitemap + og-image -> build:seo:prod -> seo:apply
     npm run validate   # manifest:build:check -> seo:check -> theme:check -> demo-kit:test
     ```

   - Confirm `Tools/companion/password-entropy/index.html` and `Tools/manifest.json` reflect the new entry cleanly.
3. **Legacy `Math/` Cleanup**:
   - Prune `Math/companion/password-entropy/` (autogenerated) and remove `password-entropy` references from `Math/js/math-artwork.js`, `Math/.idea/vcs.xml`, and `Math/docops.status.json` (no redirect stub needed).
   - Rebuild `Math`'s manifest/sitemap/companion index as part of normal `Math` builds.
   - Commit the staged submodule removal in `Math/`, the new submodule & upgrades in `Tools/`, and update parent `cognotik-sites` submodule pointers.

---

## 5. Definition of Done (Verification Checklist)

- [ ] **Standalone Quality Gate**: `cd Tools/tools/password-entropy && npm run check` passes with 0 lint warnings, strict TypeScript pass, ≥ 80% core coverage, ThemeCAD `--strict` pass, and clean app + library builds.
- [ ] **Zero-Secret Logging**: Unit tests prove raw passwords and PII context strings never appear in logger output, ring buffer, or `buildDiagnosticsReport()`.
- [ ] **PWA & Offline**: Built app installs as a PWA, registers a build-versioned service worker, and evaluates passwords offline with zero network requests.
- [ ] **Embeddability**: `examples/embed.html` and `embed.html` run cleanly with multiple instances, event listeners, and host theme sync, verified by Playwright with zero console errors.
- [ ] **Demos & Trailer**: `cd e2e && npm run demo:series:fast` passes; `demo/series/index.html`, `series.json`, `timeline.json`, and `demo/demo.mp4` are generated via `@cognotik/e2e-demo-kit` and HyperFrames.
- [ ] **Portal & Deploy**: `Tools/deploy-all.sh --dry-run` includes `password-entropy`; `cd Tools && npm run build && npm run validate` passes cleanly; `Math/` has no lingering broken references.
