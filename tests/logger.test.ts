import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_ATTACKER_CONFIG } from '../src/core/index.ts';
import { buildDiagnosticsReport } from '../src/shared/diagnostics.ts';
import {
  clearLogHistory,
  createLogger,
  getLogHistory,
  getLogLevel,
  onLogEntry,
  sanitizeLogData,
  setLogLevel,
} from '../src/shared/logger.ts';

describe('Security-first structured logger & diagnostics', () => {
  beforeEach(() => {
    clearLogHistory();
    setLogLevel('silent');
  });

  it('redacts sensitive password, PII, token, and secret fields', () => {
    const sentinel = 'S3cr3t-Hunt3r-99!';
    const sanitized = sanitizeLogData({
      password: sentinel,
      previousPassword: sentinel,
      username: 'alice_secret',
      birthdate: '1990-01-01',
      candidate: sentinel,
      safeMetric: 42.5,
      nested: { piiToken: sentinel, length: 17 },
    }) as Record<string, unknown>;

    const serialized = JSON.stringify(sanitized);
    expect(serialized).not.toContain(sentinel);
    expect(serialized).not.toContain('alice_secret');
    expect(serialized).not.toContain('1990-01-01');
    expect(sanitized.safeMetric).toBe(42.5);
    expect(sanitized.password).toBe('[REDACTED]');
  });

  it('records scoped entries in bounded ring buffer and notifies listeners', () => {
    const log = createLogger('test-scope');
    const received: string[] = [];
    const unsub = onLogEntry((entry) => received.push(`${entry.scope}:${entry.message}`));

    setLogLevel('debug');
    expect(getLogLevel()).toBe('debug');

    log.info('Solved lattice', { inputLength: 12, password: 'NEVER_LEAK_THIS_VALUE' });
    unsub();

    expect(received).toEqual(['test-scope:Solved lattice']);
    const hist = getLogHistory();
    expect(hist).toHaveLength(1);
    expect(JSON.stringify(hist)).not.toContain('NEVER_LEAK_THIS_VALUE');
  });

  it('builds sanitized diagnostics report without secrets', () => {
    const log = createLogger('diag');
    log.warn('Test warning', { secretKey: 'TOP_SECRET_ABC', honestBits: 44.2 });

    const report = buildDiagnosticsReport({
      theme: 'nordic',
      attackerModules: DEFAULT_ATTACKER_CONFIG,
    });

    const json = JSON.stringify(report);
    expect(report.app).toBe('Honest Password Entropy');
    expect(report.theme).toBe('nordic');
    expect(report.attackerModules?.useDictionary).toBe(true);
    expect(json).not.toContain('TOP_SECRET_ABC');
  });
});
