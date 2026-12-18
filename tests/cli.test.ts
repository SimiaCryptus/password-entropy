import { describe, expect, it } from 'vitest';

import { runCli } from '../src/cli.ts';

function capture(argv: string[], stdin = '') {
  let out = '';
  let err = '';
  const code = runCli(argv, {
    stdout: (chunk) => {
      out += chunk;
    },
    stderr: (chunk) => {
      err += chunk;
    },
    readStdin: () => stdin,
  });
  return { code, out, err };
}

describe('pw-entropy CLI', () => {
  it('prints help and exits 0', () => {
    const res = capture(['--help']);
    expect(res.code).toBe(0);
    expect(res.out).toContain('pw-entropy');
    expect(res.out).toContain('--min-bits');
    expect(res.err).toBe('');
  });

  it('prints version and exits 0', () => {
    const res = capture(['--version']);
    expect(res.code).toBe(0);
    expect(res.out.trim()).toMatch(/^\d+\.\d+\.\d+/);
    expect(res.err).toBe('');
  });

  it('evaluates a password and outputs structured JSON on stdout', () => {
    const res = capture(['Tr0ub4dor&3', '--json']);
    expect(res.code).toBe(0);
    expect(res.err).toBe('');
    const parsed = JSON.parse(res.out) as {
      honestBits: number;
      naiveBits: number;
      meetsMinBits: boolean;
      segments: unknown[];
    };
    expect(parsed.honestBits).toBeGreaterThan(0);
    expect(parsed.naiveBits).toBeGreaterThan(parsed.honestBits);
    expect(parsed.meetsMinBits).toBe(true);
    expect(Array.isArray(parsed.segments)).toBe(true);
  });

  it('reads password from stdin when "-" is passed', () => {
    const res = capture(['-', '--json'], 'correct-horse-battery-staple\n');
    expect(res.code).toBe(0);
    expect(res.err).toBe('');
    const parsed = JSON.parse(res.out) as { honestBits: number };
    expect(parsed.honestBits).toBeGreaterThan(30);
  });

  it('enforces --min-bits and exits 1 on domain failure, 0 on pass', () => {
    const failRes = capture(['password123', '--min-bits', '60', '--quiet']);
    expect(failRes.code).toBe(1);
    expect(failRes.out).toBe('');
    expect(failRes.err).toBe('');

    const passRes = capture(['correct-horse-battery-staple-9x!', '--min-bits=20', '--quiet']);
    expect(passRes.code).toBe(0);
    expect(passRes.out).toBe('');
    expect(passRes.err).toBe('');
  });

  it('exits 2 on missing password or invalid arguments', () => {
    const missing = capture([]);
    expect(missing.code).toBe(2);
    expect(missing.out).toBe('');
    expect(missing.err).toContain('Missing');

    const badFlag = capture(['--unknown-flag']);
    expect(badFlag.code).toBe(2);
    expect(badFlag.out).toBe('');
    expect(badFlag.err).toContain('Unknown option');

    const badMinBits = capture(['abc', '--min-bits', 'not-a-number']);
    expect(badMinBits.code).toBe(2);
    expect(badMinBits.out).toBe('');
    expect(badMinBits.err).toContain('Invalid --min-bits');
  });
});
