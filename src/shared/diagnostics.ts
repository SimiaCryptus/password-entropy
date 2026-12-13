/**
 * Sanitized diagnostics report builder for bug reports (zero-secret guaranteed).
 */

import type { AttackerConfig } from '../core/types.ts';
import { getLogHistory, getLogLevel, type LogEntry, type LogLevel } from './logger.ts';

declare const __APP_VERSION__: string | undefined;
declare const __GIT_SHA__: string | undefined;

export interface DiagnosticsReport {
  app: string;
  version: string;
  gitSha: string;
  timestamp: string;
  logLevel: LogLevel;
  theme: string;
  online: boolean;
  standalonePwa: boolean;
  userAgent: string;
  attackerModules?: AttackerConfig;
  recentLogs: readonly LogEntry[];
}

export function buildDiagnosticsReport(options?: {
  theme?: string;
  attackerModules?: AttackerConfig;
}): DiagnosticsReport {
  const version = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '1.0.0';
  const gitSha = typeof __GIT_SHA__ === 'string' ? __GIT_SHA__ : 'dev';
  const nav = typeof globalThis.navigator !== 'undefined' ? globalThis.navigator : undefined;
  const standalonePwa =
    typeof globalThis.matchMedia === 'function'
      ? globalThis.matchMedia('(display-mode: standalone)').matches
      : false;

  return {
    app: 'Honest Password Entropy',
    version,
    gitSha,
    timestamp: new Date().toISOString(),
    logLevel: getLogLevel(),
    theme: options?.theme ?? 'system',
    online: nav ? nav.onLine : true,
    standalonePwa,
    userAgent: nav?.userAgent ?? 'unknown',
    ...(options?.attackerModules ? { attackerModules: { ...options.attackerModules } } : {}),
    recentLogs: getLogHistory(),
  };
}
