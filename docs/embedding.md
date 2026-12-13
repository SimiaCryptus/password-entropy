# Embedding Guide

**Honest Password Entropy** is designed for dual-mode deployment: a standalone offline PWA at `https://pw.cognotik.com/` and a zero-dependency embeddable library with three integration modes.

A runnable, plain-HTML host page demonstrating multi-instance embedding, event handling, and theme sync is included at [`examples/embed.html`](../examples/embed.html).

## 1. Integration Modes

### Mode A: Custom Element (`<honest-password-input>`)

```html
<script type="module" src="./dist/lib/index.mjs"></script>

<honest-password-input
  id="signupPwd"
  label="Create Account Password"
  placeholder="Enter a strong passphrase..."
  min-bits="50"
  context='{"name":"Alex Morgan","username":"amorgan","birthdate":"1994-05-14"}'
></honest-password-input>

<script type="module">
  document.getElementById('signupPwd').addEventListener('entropy-change', (e) => {
    const { honestBits, isStrong } = e.detail;
    console.log({ honestBits, isStrong });
  });
</script>
```

### Mode B: Programmatic ES Module API (`mount` & Core Engine)

```ts
import { mount, solvePasswordMDL } from '@cognotik/password-entropy';

const handle = mount(document.getElementById('container')!, {
  label: 'Enterprise Password',
  minBits: 64,
  theme: 'light',
  context: { previousPassword: 'Summer2024!' },
  onChange: (detail) => {
    submitBtn.disabled = !detail.isStrong;
  },
});

// Update options or clean up later
handle.update({ theme: 'dark', minBits: 72 });
const state = handle.getState();
handle.destroy();

// Or evaluate headlessly without DOM:
const solution = solvePasswordMDL('Tr0ub4dor&3');
```

### Mode C: Sandboxed `<iframe>` (`embed.html`)

```html
<iframe
  src="https://pw.cognotik.com/embed.html?label=Account+Password&minBits=50&theme=dark"
  sandbox="allow-scripts"
  style="width: 100%; height: 220px; border: 0;"
></iframe>
```

Configure context dynamically via `iframe.contentWindow.postMessage({ type: 'password-entropy:configure', context: { name: 'Alex' } }, 'https://pw.cognotik.com')`. Raw passwords are **never** accepted via URL query strings.

## 2. Attributes, Properties & Options

| Attribute     | JS Property / Option | Type                      | Default                         | Effect                                      |
| :------------ | :------------------- | :------------------------ | :------------------------------ | :------------------------------------------ |
| `label`       | `label`              | `string`                  | `'Password (MDL Audited)'`      | Field label above the input                 |
| `placeholder` | `placeholder`        | `string`                  | `'Type a password to audit...'` | Input placeholder                           |
| `value`       | `value`              | `string`                  | `''`                            | Initial or controlled password value        |
| `min-bits`    | `minBits`            | `number`                  | `50`                            | Threshold for `detail.isStrong`             |
| `show-ribbon` | `showRibbon`         | `boolean`                 | `true`                          | Toggle inline segmentation pills            |
| `theme`       | `theme`              | `'dark' \| 'light'`       | Inherits `--color-*`            | Explicit light/dark override for Shadow DOM |
| `context`     | `context`            | `PiiContext` (JSON)       | `{}`                            | Attacker-known personal metadata            |
| —             | `attackerConfig`     | `Partial<AttackerConfig>` | All `true`                      | Enable/disable specific generator modules   |
| —             | `logLevel`           | `LogLevel`                | `'info'`                        | Override structured logger verbosity        |

## 3. Events, Lifecycle & Theming

- **`entropy-change`**: `CustomEvent<EntropyChangeDetail>` (`bubbles: true`, `composed: true`).
- **Idempotent Registration**: `defineHonestPasswordInput()` checks `customElements.get()` before registering and never throws on repeated calls.
- **Multi-Instance Safety & Cleanup**: Each instance owns its Shadow DOM and `AbortController`; calling `handle.destroy()` or removing the element cleans up all listeners.
- **Theme Sync**: Shadow DOM styles inherit Cognotik ThemeCAD `--color-*` CSS custom properties automatically and support explicit `theme="light"` / `theme="dark"` overrides.

## 4. Security & CSP Compatibility

- Zero runtime dependencies, zero `eval` / `new Function`, zero outbound network requests.
- Compatible with strict CSP (`default-src 'self'; script-src 'self'; connect-src 'none'`).
