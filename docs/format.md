# Data & Format Specification

This document specifies the JSON data formats accepted and emitted by **Honest Password Entropy**: the **Personal Context (`PiiContext`)**, **Attacker Knowledge Profile (`AttackerConfig`)**, **`entropy-change` Event Payload**, and **Diagnostics Report**.

## 1. Format Identity

- **Encoding**: UTF-8 JSON (`application/json`).
- **Schema Version**: `1` (additive, backwards-compatible minor fields; unknown fields are safely ignored).

## 2. Personal Context (`PiiContext`)

Passed via the `<honest-password-input context='...'>` HTML attribute, `.context` property, `mount({ context })`, or `solvePasswordMDL(password, config, context)`.

```ts
export interface PiiContext {
  name?: string; // Full name (split on whitespace into parts + joined form)
  username?: string; // Username or email (prefix before '@' + delimited parts)
  birthdate?: string; // ISO YYYY-MM-DD or MM/DD/YYYY (extracts YYYY, YY, MMDD, DDMM)
  pet?: string; // Pet, partner, or custom keywords (whitespace/comma-separated)
  previousPassword?: string; // Leaked previous password (enables d <= 2 edit-distance matching)
}
```

### Validation & Security Rules

- All fields are optional strings; non-object or malformed JSON in the `context` attribute logs a sanitized warning and falls back to `{}`.
- Tokens shorter than 2 characters after trimming are ignored.
- Values are **never persisted to `localStorage`**, never transmitted over the network, and strictly redacted (`[REDACTED]`) by the logger.

## 3. Attacker Knowledge Profile (`AttackerConfig`)

```ts
export interface AttackerConfig {
  useDictionary: boolean; // Default: true (m_dict-f)
  useKeyboard: boolean; // Default: true (m_walk)
  useL33t: boolean; // Default: true (T_sub)
  usePatterns: boolean; // Default: true (m_seq, m_rep)
  usePii: boolean; // Default: true (m_pii, T_edit)
  useCharFreq: boolean; // Default: true (m_freq)
}
```

## 4. `entropy-change` Event Payload (`EntropyChangeDetail`)

Dispatched as a `CustomEvent<EntropyChangeDetail>` (`bubbles: true, composed: true`) on every input or programmatic update.

```json
{
  "honestBits": 17.85,
  "naiveBits": 78.84,
  "taxBits": 60.99,
  "taxPercent": 77,
  "isStrong": false,
  "crackTime": {
    "label": "Instant (< 1 ms)",
    "tier": "critical",
    "seconds": 0.0000118
  },
  "derivation": {
    "id": "hyp-1",
    "rank": 1,
    "label": "Optimal MDL Model",
    "totalBits": 17.85,
    "modelBits": 3.98,
    "dataBits": 13.87,
    "segments": [
      {
        "start": 0,
        "end": 8,
        "token": "P@ssw0rd",
        "category": "dict",
        "moduleId": "m_dict+T",
        "totalSegmentBits": 12.1
      }
    ]
  },
  "recommendation": {
    "title": "Split Dictionary Word \"P@ssw0rd\"",
    "deltaBits": 14.2,
    "newBits": 32.05,
    "newPassword": "P@ssQw0rd123!"
  }
}
```

## 5. Iframe `postMessage` Wire Protocol (`embed.html`)

- **Child → Parent**:
  - `{ "type": "password-entropy:ready" }`
  - `{ "type": "password-entropy:change", "detail": { "honestBits", "naiveBits", "taxBits", "taxPercent", "isStrong", "crackTime" } }` (note: raw password string is intentionally omitted from cross-frame broadcasts)
- **Parent → Child**:
  - `{ "type": "password-entropy:configure", "label"?, "placeholder"?, "minBits"?, "showRibbon"?, "theme"?, "context"?, "attackerConfig"?, "logLevel"? }`

## 6. Limits & Compatibility

- Passwords longer than `128` characters are truncated to `MAX_EVALUATED_LENGTH = 128` (`solution.truncated = true`) to bound $O(n^2)$ latency.
- Unknown keys in `PiiContext` or `postMessage` payloads are ignored without throwing.
