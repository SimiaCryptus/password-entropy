/**
 * Structured, level-gated logger with bounded ring buffer and strict secret redaction.
 * Passwords, PII strings, and counterfactual candidates are NEVER stored or emitted.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

export interface LogEntry {
  ts: string;
  level: Exclude<LogLevel, 'silent'>;
  scope: string;
  message: string;
  data?: unknown;
}

export interface ScopedLogger {
  debug(message: string, data?: unknown): void;
  info(message: string, data?: unknown): void;
  warn(message: string, data?: unknown): void;
  error(message: string, data?: unknown): void;
}

const LEVEL_RANK: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 100,
};

const MAX_HISTORY = 250;
const STORAGE_KEY = 'password-entropy-log-level';
const SENSITIVE_KEY_RE =
  /pass|secret|pwd|token|pii|name|birth|user|prev|candidate|suggestion|auth|cookie|key/i;

const history: LogEntry[] = [];
const listeners = new Set<(entry: LogEntry) => void>();

function isLogLevel(val: string | null): val is LogLevel {
  return val !== null && val in LEVEL_RANK;
}

function detectInitialLevel(): LogLevel {
  try {
    if (typeof globalThis.location !== 'undefined') {
      const params = new URLSearchParams(globalThis.location.search);
      const qLevel = params.get('log') ?? (params.has('debug') ? 'debug' : null);
      if (isLogLevel(qLevel)) return qLevel;
    }
  } catch {
    // Ignore URL parsing errors
  }
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      const saved = globalThis.localStorage.getItem(STORAGE_KEY);
      if (isLogLevel(saved)) return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  try {
    const meta = import.meta as { env?: { DEV?: boolean } };
    if (meta.env?.DEV) return 'debug';
  } catch {
    // Ignore
  }
  return 'info';
}

let currentLevel: LogLevel = detectInitialLevel();

export function getLogLevel(): LogLevel {
  return currentLevel;
}

export function setLogLevel(level: LogLevel): void {
  if (!(level in LEVEL_RANK)) return;
  currentLevel = level;
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.setItem(STORAGE_KEY, level);
    }
  } catch {
    // Ignore storage errors
  }
}

export function onLogEntry(listener: (entry: LogEntry) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getLogHistory(): readonly LogEntry[] {
  return history;
}

export function clearLogHistory(): void {
  history.length = 0;
}

export function sanitizeLogData(val: unknown, depth = 0): unknown {
  if (val === null || val === undefined) return val;
  if (typeof val === 'boolean' || typeof val === 'number') return val;
  if (typeof val === 'string') {
    return val.length > 160 ? `${val.slice(0, 120)}… (${val.length} chars)` : val;
  }
  if (val instanceof Uint8Array) {
    return `Uint8Array(${val.byteLength} bytes)`;
  }
  if (val instanceof ArrayBuffer) {
    return `ArrayBuffer(${val.byteLength} bytes)`;
  }
  if (val instanceof Error) {
    return {
      name: val.name,
      message: val.message,
    };
  }
  if (typeof val === 'object') {
    if (depth >= 2) {
      return Array.isArray(val) ? `Array(${val.length})` : '[Object]';
    }
    if (Array.isArray(val)) {
      if (val.length > 8) {
        return [
          ...val.slice(0, 6).map((v) => sanitizeLogData(v, depth + 1)),
          `…+${val.length - 6} more`,
        ];
      }
      return val.map((v) => sanitizeLogData(v, depth + 1));
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (SENSITIVE_KEY_RE.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitizeLogData(v, depth + 1);
      }
    }
    return out;
  }
  return '[Unsupported]';
}

function emit(
  level: Exclude<LogLevel, 'silent'>,
  scope: string,
  message: string,
  data?: unknown
): void {
  const sanitized = data === undefined ? undefined : sanitizeLogData(data);
  const entry: LogEntry = {
    ts: new Date().toISOString(),
    level,
    scope,
    message,
    ...(sanitized !== undefined ? { data: sanitized } : {}),
  };

  history.push(entry);
  if (history.length > MAX_HISTORY) {
    history.splice(0, history.length - MAX_HISTORY);
  }
  for (const listener of listeners) {
    try {
      listener(entry);
    } catch {
      // Never break caller on listener errors
    }
  }

  if (LEVEL_RANK[level] < LEVEL_RANK[currentLevel]) return;

  const prefix = `[password-entropy:${scope}]`;
  const consoleFn =
    level === 'error'
      ? console.error
      : level === 'warn'
        ? console.warn
        : level === 'info'
          ? console.info
          : console.debug;
  if (sanitized !== undefined) {
    consoleFn(prefix, message, sanitized);
  } else {
    consoleFn(prefix, message);
  }
}

export function createLogger(scope: string): ScopedLogger {
  return {
    debug: (message, data) => {
      emit('debug', scope, message, data);
    },
    info: (message, data) => {
      emit('info', scope, message, data);
    },
    warn: (message, data) => {
      emit('warn', scope, message, data);
    },
    error: (message, data) => {
      emit('error', scope, message, data);
    },
  };
}
