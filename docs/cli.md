# CLI Reference (`pw-entropy`)

`pw-entropy` is a single-file, zero-dependency Node.js (`>= 22.0.0`) CLI for evaluating password strength using the Honest Password Entropy Minimum Description Length (MDL) solver.

## Installation & Execution

### Run directly via hosted single-file bundle (no `npm install`)

```bash
curl -fsSL https://pw.cognotik.com/pw-entropy.mjs -o pw-entropy.mjs
chmod +x pw-entropy.mjs
./pw-entropy.mjs --help
```

### Run via npm package binary

```bash
npx @cognotik/password-entropy --help
# or after building locally:
node dist/pw-entropy.mjs --help
```

## Usage

```text
pw-entropy <password|-> [options]
```

### Arguments

| Argument        | Description                                                                                                                                                                         |
| :-------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<password\|->` | Password string to evaluate, or `-` to read the password from `stdin` (recommended to avoid shell history exposure). Trailing `\r\n` or `\n` is stripped when reading from `stdin`. |

Use `--` before a password that starts with `-` (for example, `pw-entropy -- --my-passphrase`).

### Options

| Flag              | Description                                                                                                                               |
| :---------------- | :---------------------------------------------------------------------------------------------------------------------------------------- |
| `--json`          | Emit machine-readable JSON output on `stdout`.                                                                                            |
| `--min-bits <n>`  | Require at least `<n>` bits of honest MDL entropy. Exits with code `1` if `honestBits < n`. Accepts `--min-bits <n>` or `--min-bits=<n>`. |
| `-q`, `--quiet`   | Suppress `stdout` output (useful in scripts and CI with `--min-bits <n>`). Errors are still written to `stderr`.                          |
| `-h`, `--help`    | Print usage information to `stdout` and exit `0`.                                                                                         |
| `-v`, `--version` | Print the CLI version to `stdout` and exit `0`.                                                                                           |

## Stream Separation

`pw-entropy` follows strict Unix stream separation:

- **`stdout`**: Reserved exclusively for evaluation output (human-readable report or `--json` payload), `--help`, and `--version`.
- **`stderr`**: All argument, usage, and I/O errors.

> **Security Note**: The JSON and text outputs intentionally omit the raw password string so logs and CI artifacts do not leak plaintext secrets.

## Exit Codes

| Code | Meaning                                                                 |
| :--: | :---------------------------------------------------------------------- |
| `0`  | Success (and `honestBits >= --min-bits` when `--min-bits` is specified) |
| `1`  | Domain failure (`honestBits < --min-bits`)                              |
| `2`  | Usage error, invalid argument, unknown option, or `stdin` read error    |

## JSON Output Schema

```json
{
  "honestBits": 18.42,
  "modelBits": 4.15,
  "dataBits": 14.27,
  "naiveBits": 65.55,
  "taxBits": 47.13,
  "taxPercent": 72,
  "truncated": false,
  "crackTime": {
    "label": "instant",
    "tier": "critical",
    "seconds": 0.000035
  },
  "minBits": 50,
  "meetsMinBits": false,
  "segments": [
    {
      "start": 0,
      "end": 8,
      "category": "dict",
      "moduleId": "dictionary",
      "moduleName": "Dictionary + L33t",
      "bits": 14.27,
      "summary": "Dictionary word \"password\" + l33t"
    }
  ],
  "recommendation": {
    "title": "Add a random word",
    "deltaBits": 14.1
  }
}
```

## Examples

### Evaluate a password from `stdin` (recommended)

```bash
printf '%s' 'correct-horse-battery-staple' | pw-entropy -
```

### Emit JSON for scripts or AI agents

```bash
printf '%s' 'Tr0ub4dor&3' | pw-entropy - --json
```

### Enforce a minimum entropy policy in CI

```bash
printf '%s' "$CANDIDATE_SECRET" | pw-entropy - --min-bits 60 --quiet
```
