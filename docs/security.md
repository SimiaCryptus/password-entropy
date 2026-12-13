# Security & Privacy Model

## 1. Local-First & Zero-Exfiltration Guarantee

- **100% Client-Side Execution**: All MDL lattice solving, dictionary lookups, PII matching, and counterfactual generation execute strictly in browser memory.
- **Zero Network Calls**: No passwords, hashes, prefixes, or PII fields are ever transmitted to any server or third-party API.
- **No Sensitive Persistence**: Passwords and `PiiContext` values are never written to `localStorage`, `sessionStorage`, `IndexedDB`, cookies, or URL query strings. Only non-sensitive UI preferences (`password-entropy-theme`, `password-entropy-log-level`) are stored in `localStorage`.

## 2. Password-Safe Logging & Diagnostics

The structured logger (`src/shared/logger.ts`) enforces automatic key-based redaction (`/pass|secret|pwd|token|pii|name|birth|user|prev|candidate|suggestion|auth|cookie|key/i` → `"[REDACTED]"`) before writing to the bounded ring buffer or console. `buildDiagnosticsReport()` exports only application version, git SHA, theme, offline status, boolean attacker module toggles, and sanitized log entries.

## 3. Denial-of-Service (DoS) Protection

Because span lattice construction is $O(n^2)$ in input length, `solvePasswordMDL()` caps evaluation at `MAX_EVALUATED_LENGTH = 128` characters (setting `solution.truncated = true`) and bounds L33tspeak backtracking to at most 6 substituted positions and 24 expansions per span.

## 4. Recommended Content Security Policy (CSP)

```text
default-src 'self';
script-src 'self';
style-src 'self' 'unsafe-inline';
img-src 'self' data:;
connect-src 'none';
frame-ancestors 'self' https://tools.cognotik.com;
```

## 5. Explicit Non-Goals

- Honest Password Entropy is an **auditing and educational tool**, not a password vault or manager.
- It does **not** perform online breached-password lookups (e.g., Have I Been Pwned k-anonymity APIs) so that offline privacy remains absolute.
