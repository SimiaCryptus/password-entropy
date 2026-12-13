/**
 * Public library entrypoint for @cognotik/password-entropy
 * Combines the zero-DOM MDL core, <honest-password-input> custom element,
 * and imperative mount(container, options) handle.
 */

export * from '../core/index.ts';
export { getLogLevel, setLogLevel, type LogEntry, type LogLevel } from '../shared/logger.ts';
export { defineHonestPasswordInput, HonestPasswordInput } from './honest-password-input.ts';

import { solvePasswordMDL } from '../core/solver.ts';
import type {
  AttackerConfig,
  EntropyChangeDetail,
  EntropySolution,
  PiiContext,
} from '../core/types.ts';
import { setLogLevel, type LogLevel } from '../shared/logger.ts';
import { defineHonestPasswordInput, HonestPasswordInput } from './honest-password-input.ts';

export interface MountOptions {
  label?: string;
  placeholder?: string;
  value?: string;
  minBits?: number;
  showRibbon?: boolean;
  theme?: string;
  context?: PiiContext;
  attackerConfig?: Partial<AttackerConfig>;
  logLevel?: LogLevel;
  onChange?: (detail: EntropyChangeDetail) => void;
}

export interface MountedPasswordEntropy {
  element: HonestPasswordInput;
  update(options: Partial<MountOptions>): void;
  getState(): EntropyChangeDetail | null;
  evaluate(password: string): EntropySolution;
  destroy(): void;
}

export function mount(container: HTMLElement, options: MountOptions = {}): MountedPasswordEntropy {
  if (options.logLevel) {
    setLogLevel(options.logLevel);
  }
  defineHonestPasswordInput();

  const el = new HonestPasswordInput();
  let currentContext: PiiContext = options.context ?? {};
  let currentConfig: Partial<AttackerConfig> = options.attackerConfig ?? {};
  let onChangeCb = options.onChange;

  const applyOptions = (opts: Partial<MountOptions>): void => {
    if (opts.label !== undefined) el.setAttribute('label', opts.label);
    if (opts.placeholder !== undefined) el.setAttribute('placeholder', opts.placeholder);
    if (opts.minBits !== undefined) el.setAttribute('min-bits', String(opts.minBits));
    if (opts.showRibbon !== undefined) el.setAttribute('show-ribbon', String(opts.showRibbon));
    if (opts.theme !== undefined) el.setAttribute('theme', opts.theme);
    if (opts.context !== undefined) {
      currentContext = opts.context;
      el.context = opts.context;
    }
    if (opts.attackerConfig !== undefined) {
      currentConfig = opts.attackerConfig;
      el.attackerConfig = opts.attackerConfig;
    }
    if (opts.value !== undefined) el.value = opts.value;
    if (opts.onChange !== undefined) onChangeCb = opts.onChange;
  };

  const listener = (event: Event): void => {
    const detail = (event as CustomEvent<EntropyChangeDetail>).detail;
    onChangeCb?.(detail);
  };

  el.addEventListener('entropy-change', listener);
  applyOptions(options);
  container.appendChild(el);

  return {
    element: el,
    update: applyOptions,
    getState: () => el.getState(),
    evaluate: (password: string) => solvePasswordMDL(password, currentConfig, currentContext),
    destroy: () => {
      el.removeEventListener('entropy-change', listener);
      el.remove();
    },
  };
}
