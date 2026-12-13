/**
 * Chromeless iframe embed bootstrap + typed postMessage bridge for embed.html.
 * Note: Raw passwords are NEVER read from URL query strings to avoid history/referer leakage.
 */

import type { AttackerConfig, EntropyChangeDetail, PiiContext } from '../core/types.ts';
import { createLogger, setLogLevel, type LogLevel } from '../shared/logger.ts';
import { defineHonestPasswordInput, type HonestPasswordInput } from './honest-password-input.ts';

const log = createLogger('iframe');

interface InboundEmbedMessage {
  type: 'password-entropy:configure';
  label?: string;
  placeholder?: string;
  minBits?: number;
  showRibbon?: boolean;
  theme?: string;
  context?: PiiContext;
  attackerConfig?: Partial<AttackerConfig>;
  logLevel?: LogLevel;
}

function isInboundMessage(data: unknown): data is InboundEmbedMessage {
  if (!data || typeof data !== 'object') return false;
  return (data as { type?: unknown }).type === 'password-entropy:configure';
}

export function initIframeEmbed(): void {
  defineHonestPasswordInput();
  const el = document.getElementById('embedPasswordInput') as HonestPasswordInput | null;
  if (!el) return;

  const params = new URLSearchParams(globalThis.location.search);
  const theme = params.get('theme');
  const label = params.get('label');
  const minBits = params.get('minBits');
  const showRibbon = params.get('showRibbon');

  if (theme) {
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'light') el.setAttribute('theme', 'light');
  }
  if (label) el.setAttribute('label', label);
  if (minBits) el.setAttribute('min-bits', minBits);
  if (showRibbon === 'false') el.setAttribute('show-ribbon', 'false');

  el.addEventListener('entropy-change', (event) => {
    const detail = (event as CustomEvent<EntropyChangeDetail>).detail;
    if (window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'password-entropy:change',
          detail: {
            honestBits: detail.honestBits,
            naiveBits: detail.naiveBits,
            taxBits: detail.taxBits,
            taxPercent: detail.taxPercent,
            isStrong: detail.isStrong,
            crackTime: detail.crackTime,
          },
        },
        '*'
      );
    }
  });

  globalThis.addEventListener('message', (event: MessageEvent<unknown>) => {
    if (!isInboundMessage(event.data)) return;
    const msg = event.data;
    if (msg.logLevel) setLogLevel(msg.logLevel);
    if (msg.theme) {
      document.documentElement.setAttribute('data-theme', msg.theme);
      el.setAttribute('theme', msg.theme);
    }
    if (msg.label !== undefined) el.setAttribute('label', msg.label);
    if (msg.placeholder !== undefined) el.setAttribute('placeholder', msg.placeholder);
    if (msg.minBits !== undefined) el.setAttribute('min-bits', String(msg.minBits));
    if (msg.showRibbon !== undefined) el.setAttribute('show-ribbon', String(msg.showRibbon));
    if (msg.context) el.context = msg.context;
    if (msg.attackerConfig) el.attackerConfig = msg.attackerConfig;
    log.debug('Applied iframe configuration message');
  });

  if (window.parent !== window) {
    window.parent.postMessage({ type: 'password-entropy:ready' }, '*');
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initIframeEmbed, { once: true });
  } else {
    initIframeEmbed();
  }
}
