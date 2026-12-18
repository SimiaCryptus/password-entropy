/**
 * Hosted single-file zero-dependency Node CLI for Honest Password Entropy.
 *
 * Usage:
 *   pw-entropy <password|-> [--json] [--min-bits <n>] [--quiet] [--help] [--version]
 *
 * Exit codes:
 *   0 — Success (and meets --min-bits if provided)
 *   1 — Domain failure (honest entropy below --min-bits threshold)
 *   2 — Usage / CLI argument / I/O error
 */

import { readFileSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { formatCrackTime } from './core/coding.ts';
import { computeCounterfactuals } from './core/counterfactuals.ts';
import { solvePasswordMDL } from './core/solver.ts';

declare const __APP_VERSION__: string | undefined;

const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '1.0.0';

export interface CliIo {
  stdout: (chunk: string) => void;
  stderr: (chunk: string) => void;
  readStdin: () => string;
}

const HELP_TEXT = `pw-entropy v${VERSION} — Honest Password Entropy (MDL) CLI

Usage:
  pw-entropy <password|-> [options]

Arguments:
  <password|->       Password to evaluate, or '-' to read from stdin

Options:
  --json             Emit structured JSON result on stdout
  --min-bits <n>     Require at least <n> bits of honest MDL entropy (exit 1 if below)
  -q, --quiet        Suppress standard output (useful with --min-bits)
  -h, --help         Show this help message and exit 0
  -v, --version      Print version and exit 0

Exit Codes:
  0  Success (and meets --min-bits threshold when specified)
  1  Domain failure (honest entropy is below --min-bits)
  2  Usage, argument, or I/O error
`;

interface ParsedArgs {
  passwordArg: string | null;
  json: boolean;
  minBits: number | null;
  quiet: boolean;
  help: boolean;
  version: boolean;
}

function parseCliArgs(
  argv: string[]
): { ok: true; value: ParsedArgs } | { ok: false; error: string } {
  const parsed: ParsedArgs = {
    passwordArg: null,
    json: false,
    minBits: null,
    quiet: false,
    help: false,
    version: false,
  };

  let endOfFlags = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === undefined) continue;

    if (!endOfFlags && arg === '--') {
      endOfFlags = true;
      continue;
    }

    if (!endOfFlags && arg.startsWith('-') && arg !== '-') {
      if (arg === '-h' || arg === '--help') {
        parsed.help = true;
        continue;
      }
      if (arg === '-v' || arg === '--version') {
        parsed.version = true;
        continue;
      }
      if (arg === '--json') {
        parsed.json = true;
        continue;
      }
      if (arg === '-q' || arg === '--quiet') {
        parsed.quiet = true;
        continue;
      }
      if (arg === '--min-bits' || arg.startsWith('--min-bits=')) {
        const raw = arg === '--min-bits' ? argv[++i] : arg.slice('--min-bits='.length);
        if (raw === undefined || raw.trim() === '') {
          return { ok: false, error: 'Missing numeric value for --min-bits' };
        }
        const num = Number(raw);
        if (!Number.isFinite(num) || num < 0) {
          return { ok: false, error: `Invalid --min-bits value: ${raw}` };
        }
        parsed.minBits = num;
        continue;
      }
      return { ok: false, error: `Unknown option: ${arg}` };
    }

    if (parsed.passwordArg !== null) {
      return { ok: false, error: `Unexpected extra argument: ${arg}` };
    }
    parsed.passwordArg = arg;
  }

  return { ok: true, value: parsed };
}

export function runCli(argv: string[], io?: Partial<CliIo>): number {
  const stdout = io?.stdout ?? ((s: string) => process.stdout.write(s));
  const stderr = io?.stderr ?? ((s: string) => process.stderr.write(s));
  const readStdin = io?.readStdin ?? (() => readFileSync(0, 'utf8'));

  const result = parseCliArgs(argv);
  if (!result.ok) {
    stderr(`Error: ${result.error}\nRun 'pw-entropy --help' for usage.\n`);
    return 2;
  }

  const opts = result.value;
  if (opts.help) {
    stdout(HELP_TEXT);
    return 0;
  }
  if (opts.version) {
    stdout(`${VERSION}\n`);
    return 0;
  }

  if (opts.passwordArg === null) {
    stderr("Error: Missing <password|-> argument.\nRun 'pw-entropy --help' for usage.\n");
    return 2;
  }

  let password: string;
  if (opts.passwordArg === '-') {
    try {
      password = readStdin().replace(/\r?\n$/, '');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      stderr(`Error: Failed to read password from stdin: ${msg}\n`);
      return 2;
    }
  } else {
    password = opts.passwordArg;
  }

  const solution = solvePasswordMDL(password);
  const crackTime = formatCrackTime(solution.honestBits);
  const counterfactuals = computeCounterfactuals(password, {}, {}, solution);
  const topRecommendation = counterfactuals[0] ?? null;
  const meetsMinBits = opts.minBits === null ? true : solution.honestBits >= opts.minBits;

  if (!opts.quiet) {
    if (opts.json) {
      const payload = {
        honestBits: Number(solution.honestBits.toFixed(2)),
        modelBits: Number(solution.modelBits.toFixed(2)),
        dataBits: Number(solution.dataBits.toFixed(2)),
        naiveBits: Number(solution.naiveBits.toFixed(2)),
        taxBits: Number(solution.taxBits.toFixed(2)),
        taxPercent: solution.taxPercent,
        truncated: Boolean(solution.truncated),
        crackTime: {
          label: crackTime.label,
          tier: crackTime.tier,
          seconds: crackTime.seconds,
        },
        minBits: opts.minBits,
        meetsMinBits,
        segments: solution.optimal.segments.map((seg) => ({
          start: seg.start,
          end: seg.end,
          category: seg.category,
          moduleId: seg.moduleId,
          moduleName: seg.moduleName,
          bits: Number(seg.totalSegmentBits.toFixed(2)),
          summary: seg.summary,
        })),
        recommendation: topRecommendation
          ? {
              title: topRecommendation.title,
              deltaBits: Number(topRecommendation.deltaBits.toFixed(2)),
            }
          : null,
      };
      stdout(`${JSON.stringify(payload, null, 2)}\n`);
    } else {
      const lines = [
        `Honest MDL Entropy: ${solution.honestBits.toFixed(2)} bits (${crackTime.tier}, ~${crackTime.label})`,
        `Naive Entropy:      ${solution.naiveBits.toFixed(2)} bits (Predictability Tax: ${solution.taxBits.toFixed(2)} bits / ${solution.taxPercent}%)`,
        `Model + Data:       ${solution.modelBits.toFixed(2)} + ${solution.dataBits.toFixed(2)} bits`,
      ];
      if (solution.optimal.segments.length > 0) {
        lines.push('Segments:');
        for (const seg of solution.optimal.segments) {
          lines.push(
            `  [${seg.start}..${seg.end}] ${seg.moduleId} (${seg.totalSegmentBits.toFixed(2)} bits) — ${seg.summary}`
          );
        }
      }
      if (opts.minBits !== null) {
        lines.push(`Policy (--min-bits ${opts.minBits}): ${meetsMinBits ? 'PASS' : 'FAIL'}`);
      }
      stdout(`${lines.join('\n')}\n`);
    }
  }

  return meetsMinBits ? 0 : 1;
}

function isDirectExecution(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return pathToFileURL(realpathSync(entry)).href === import.meta.url;
  } catch {
    return pathToFileURL(entry).href === import.meta.url;
  }
}

if (isDirectExecution()) {
  process.exitCode = runCli(process.argv.slice(2));
}
