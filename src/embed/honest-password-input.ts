/**
 * Reusable Shadow DOM Web Component: <honest-password-input>
 * Drop-in custom element with live Honest MDL vs. Naive entropy metering,
 * inline segmentation pills, 1-click counterfactual fixes, passphrase generator,
 * and automatic ThemeCAD / light-dark theme synchronization.
 */

import { formatCrackTime } from '../core/coding.ts';
import { computeCounterfactuals } from '../core/counterfactuals.ts';
import { samplePassphraseWords } from '../core/data/dictionary.ts';
import { solvePasswordMDL } from '../core/solver.ts';
import type {
  AttackerConfig,
  CounterfactualRecommendation,
  EntropyChangeDetail,
  PiiContext,
} from '../core/types.ts';
import { createLogger } from '../shared/logger.ts';

const log = createLogger('element');

const COMPONENT_STYLES = `
  :host {
    display: block;
    font-family: var(--font-sans, 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
    color: var(--hpi-text, var(--color-text, #f1f5f9));
    --hpi-surface: var(--color-surface-1, #0f172a);
    --hpi-surface-2: var(--color-surface-2, #1e293b);
    --hpi-input-bg: var(--color-canvas, #0a0d14);
    --hpi-border: var(--color-border, #334155);
    --hpi-text: var(--color-text, #f8fafc);
    --hpi-muted: var(--color-text-muted, #94a3b8);
    --hpi-brand: var(--color-brand, #58a6ff);
    --hpi-success: var(--color-success, #3fb950);
    --hpi-warning: var(--color-warning, #d29922);
    --hpi-danger: #f43f5e;
    --hpi-accent: var(--color-accent-2, #a855f7);
    --hpi-on-accent: var(--color-on-accent, #0a0d14);
  }

  :host([theme="light"]) {
    --hpi-surface: #f1f5f9;
    --hpi-surface-2: #e2e8f0;
    --hpi-input-bg: #ffffff;
    --hpi-border: #94a3b8;
    --hpi-text: #0f172a;
    --hpi-muted: #475569;
    --hpi-brand: #0369a1;
    --hpi-success: #15803d;
    --hpi-warning: #b45309;
    --hpi-danger: #be123c;
    --hpi-accent: #7e22ce;
    --hpi-on-accent: #ffffff;
  }

  .hpi-card {
    background: var(--hpi-surface);
    border: 1px solid var(--hpi-border);
    border-radius: 12px;
    padding: 16px;
    box-sizing: border-box;
    box-shadow: 0 8px 24px -6px rgba(0, 0, 0, 0.25);
  }

  .hpi-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    font-size: 0.84rem;
    gap: 8px;
  }

  .hpi-label {
    font-weight: 600;
    color: var(--hpi-text);
    letter-spacing: 0.01em;
  }

  .hpi-crack-badge {
    font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace);
    font-size: 0.74rem;
    font-weight: 600;
    padding: 2px 9px;
    border-radius: 999px;
    border: 1px solid var(--hpi-border);
    background: var(--hpi-surface-2);
    color: var(--hpi-muted);
  }

  .hpi-crack-badge[data-tier="critical"] { color: var(--hpi-danger); border-color: var(--hpi-danger); }
  .hpi-crack-badge[data-tier="weak"]     { color: var(--hpi-warning); border-color: var(--hpi-warning); }
  .hpi-crack-badge[data-tier="moderate"] { color: var(--hpi-brand); border-color: var(--hpi-brand); }
  .hpi-crack-badge[data-tier="strong"],
  .hpi-crack-badge[data-tier="fortress"] { color: var(--hpi-success); border-color: var(--hpi-success); }

  .hpi-input-row {
    position: relative;
    display: flex;
    align-items: center;
    background: var(--hpi-input-bg);
    border: 1px solid var(--hpi-border);
    border-radius: 8px;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  .hpi-input-row:focus-within {
    border-color: var(--hpi-brand);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--hpi-brand) 22%, transparent);
  }

  .hpi-input {
    flex: 1;
    background: transparent;
    border: none;
    color: var(--hpi-text);
    font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace);
    font-size: 0.96rem;
    padding: 10px 12px;
    outline: none;
    width: 100%;
    min-width: 0;
  }

  .hpi-actions {
    display: flex;
    gap: 5px;
    padding-right: 8px;
  }

  .hpi-icon-btn {
    background: var(--hpi-surface-2);
    border: 1px solid var(--hpi-border);
    color: var(--hpi-text);
    border-radius: 6px;
    padding: 5px 9px;
    font-size: 0.74rem;
    font-weight: 500;
    cursor: pointer;
    transition: border-color 0.15s ease, background-color 0.15s ease;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
  }

  .hpi-icon-btn:hover {
    border-color: var(--hpi-brand);
  }

  .hpi-icon-btn:focus-visible,
  .hpi-tip-btn:focus-visible {
    outline: 2px solid var(--hpi-brand);
    outline-offset: 2px;
  }

  .hpi-meter-wrap {
    margin-top: 12px;
  }

  .hpi-meter-labels {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 6px;
    font-size: 0.75rem;
    margin-bottom: 5px;
    color: var(--hpi-muted);
  }

  .hpi-meter-honest {
    color: var(--hpi-text);
    font-weight: 700;
    font-family: var(--font-mono, ui-monospace, monospace);
  }

  .hpi-meter-track {
    position: relative;
    height: 10px;
    background: var(--hpi-surface-2);
    border-radius: 999px;
    overflow: hidden;
  }

  .hpi-bar-naive {
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    background: repeating-linear-gradient(
      -45deg,
      color-mix(in srgb, var(--hpi-muted) 28%, transparent),
      color-mix(in srgb, var(--hpi-muted) 28%, transparent) 5px,
      color-mix(in srgb, var(--hpi-muted) 12%, transparent) 5px,
      color-mix(in srgb, var(--hpi-muted) 12%, transparent) 10px
    );
    border-right: 2px dashed var(--hpi-muted);
    transition: width 0.25s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .hpi-bar-honest {
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    border-radius: 999px;
    background: var(--hpi-brand);
    transition: width 0.25s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease;
  }

  .hpi-bar-honest[data-tier="critical"] { background: var(--hpi-danger); }
  .hpi-bar-honest[data-tier="weak"]     { background: var(--hpi-warning); }
  .hpi-bar-honest[data-tier="moderate"] { background: var(--hpi-brand); }
  .hpi-bar-honest[data-tier="strong"],
  .hpi-bar-honest[data-tier="fortress"] { background: var(--hpi-success); }

  .hpi-ribbon {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 10px;
  }

  .hpi-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 8px;
    border-radius: 6px;
    font-size: 0.74rem;
    font-family: var(--font-mono, ui-monospace, monospace);
    border: 1px solid var(--hpi-border);
    background: var(--hpi-surface-2);
    color: var(--hpi-text);
  }

  .hpi-pill[data-cat="dict"]    { border-color: var(--hpi-brand); }
  .hpi-pill[data-cat="walk"]    { border-color: var(--hpi-warning); }
  .hpi-pill[data-cat="seq"],
  .hpi-pill[data-cat="rep"]     { border-color: var(--hpi-accent); }
  .hpi-pill[data-cat="pii"]     { border-color: var(--hpi-danger); }
  .hpi-pill[data-cat="charset"] { border-color: var(--hpi-success); }

  .hpi-pill-bits {
    color: var(--hpi-muted);
    font-size: 0.68rem;
  }

  .hpi-tip {
    margin-top: 10px;
    padding: 8px 10px;
    border-radius: 8px;
    background: color-mix(in srgb, var(--hpi-brand) 10%, var(--hpi-surface-2));
    border: 1px solid color-mix(in srgb, var(--hpi-brand) 35%, var(--hpi-border));
    font-size: 0.76rem;
    color: var(--hpi-text);
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }

  .hpi-tip-btn {
    background: var(--hpi-brand);
    border: 1px solid transparent;
    color: var(--hpi-on-accent);
    border-radius: 5px;
    padding: 4px 9px;
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }

  .hpi-tip-btn:hover {
    filter: brightness(1.08);
  }
`;

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class HonestPasswordInput extends HTMLElement {
  static get observedAttributes(): string[] {
    return ['value', 'placeholder', 'label', 'min-bits', 'show-ribbon', 'context', 'theme'];
  }

  private _value: string;
  private _context: PiiContext;
  private _attackerConfig: Partial<AttackerConfig>;
  private _visible: boolean;
  private _lastSuggestion: CounterfactualRecommendation | null;
  private _lastDetail: EntropyChangeDetail | null;
  private _inputEl: HTMLInputElement | null;
  private _abortController: AbortController | null;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._value = this.getAttribute('value') ?? '';
    this._context = {};
    this._attackerConfig = {};
    this._visible = true;
    this._lastSuggestion = null;
    this._lastDetail = null;
    this._inputEl = null;
    this._abortController = null;
  }

  connectedCallback(): void {
    this._parseContextAttr();
    this._render();
    this._evaluate();
  }

  disconnectedCallback(): void {
    this._abortController?.abort();
    this._abortController = null;
    this._inputEl = null;
  }

  attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void {
    if (oldVal === newVal) return;
    if (name === 'value') {
      this._value = newVal ?? '';
      if (this._inputEl && this._inputEl.value !== this._value) {
        this._inputEl.value = this._value;
      }
      this._evaluate();
    } else if (name === 'context') {
      this._parseContextAttr();
      this._evaluate();
    } else if (name === 'theme') {
      // Handled via :host([theme="..."]) CSS selector
    } else if (this.isConnected) {
      this._render();
      this._evaluate();
    }
  }

  get value(): string {
    return this._value;
  }

  set value(val: string) {
    this._value = val;
    if (this._inputEl) {
      this._inputEl.value = this._value;
    }
    this._evaluate();
  }

  get context(): PiiContext {
    return this._context;
  }

  set context(ctx: PiiContext) {
    this._context = typeof ctx === 'object' ? { ...ctx } : {};
    this._evaluate();
  }

  get attackerConfig(): Partial<AttackerConfig> {
    return this._attackerConfig;
  }

  set attackerConfig(cfg: Partial<AttackerConfig>) {
    this._attackerConfig = { ...cfg };
    this._evaluate();
  }

  getState(): EntropyChangeDetail | null {
    return this._lastDetail;
  }

  private _parseContextAttr(): void {
    const raw = this.getAttribute('context');
    if (raw) {
      try {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          this._context = parsed;
        }
      } catch {
        log.warn('Invalid JSON in context attribute; ignoring.');
        this._context = {};
      }
    }
  }

  private _render(): void {
    const root = this.shadowRoot;
    if (!root) return;

    this._abortController?.abort();
    this._abortController = new AbortController();
    const { signal } = this._abortController;

    const label = escapeHtml(this.getAttribute('label') ?? 'Password (MDL Audited)');
    const placeholder = escapeHtml(
      this.getAttribute('placeholder') ?? 'Type a password to audit...'
    );

    root.innerHTML = `
      <style>${COMPONENT_STYLES}</style>
      <div class="hpi-card">
        <div class="hpi-header">
          <label class="hpi-label" for="pwdInput">${label}</label>
          <span class="hpi-crack-badge" id="crackBadge">Instant</span>
        </div>
        <div class="hpi-input-row">
          <input
            id="pwdInput"
            class="hpi-input"
            type="${this._visible ? 'text' : 'password'}"
            placeholder="${placeholder}"
            autocomplete="off"
            spellcheck="false"
          />
          <div class="hpi-actions">
            <button type="button" class="hpi-icon-btn" id="toggleVisBtn" title="Toggle visibility">
              ${this._visible ? 'Hide' : 'Show'}
            </button>
            <button type="button" class="hpi-icon-btn" id="genBtn" title="Generate high-MDL passphrase">
              Generate
            </button>
          </div>
        </div>

        <div class="hpi-meter-wrap">
          <div class="hpi-meter-labels">
            <span>Honest MDL: <strong class="hpi-meter-honest" id="honestBitsText">0.0 bits</strong></span>
            <span id="naiveBitsText">Naive: 0.0 bits (Tax: 0%)</span>
          </div>
          <div class="hpi-meter-track">
            <div class="hpi-bar-naive" id="naiveBar" style="width: 0%"></div>
            <div class="hpi-bar-honest" id="honestBar" style="width: 0%"></div>
          </div>
        </div>

        <div class="hpi-ribbon" id="miniRibbon"></div>
        <div class="hpi-tip" id="tipBox" style="display: none;">
          <span id="tipText"></span>
          <button type="button" class="hpi-tip-btn" id="applyTipBtn">Apply Edit</button>
        </div>
      </div>
    `;

    const inputEl = root.getElementById('pwdInput') as HTMLInputElement | null;
    this._inputEl = inputEl;
    if (!inputEl) return;
    inputEl.value = this._value;

    inputEl.addEventListener(
      'input',
      () => {
        this._value = inputEl.value;
        this._evaluate();
      },
      { signal }
    );

    const toggleBtn = root.getElementById('toggleVisBtn');
    toggleBtn?.addEventListener(
      'click',
      () => {
        this._visible = !this._visible;
        inputEl.type = this._visible ? 'text' : 'password';
        toggleBtn.textContent = this._visible ? 'Hide' : 'Show';
      },
      { signal }
    );

    const genBtn = root.getElementById('genBtn');
    genBtn?.addEventListener(
      'click',
      () => {
        const words = samplePassphraseWords(4);
        this.value = words.join('-');
      },
      { signal }
    );

    const applyTipBtn = root.getElementById('applyTipBtn');
    applyTipBtn?.addEventListener(
      'click',
      () => {
        if (this._lastSuggestion) {
          this.value = this._lastSuggestion.newPassword;
        }
      },
      { signal }
    );
  }

  private _evaluate(): void {
    const root = this.shadowRoot;
    if (!root || !this._inputEl) return;

    const sol = solvePasswordMDL(this._value, this._attackerConfig, this._context, 3);
    const suggestions = computeCounterfactuals(
      this._value,
      this._attackerConfig,
      this._context,
      sol
    );
    const crack = formatCrackTime(sol.honestBits);
    const minBits = Number.parseFloat(this.getAttribute('min-bits') ?? '50');
    const threshold = Number.isFinite(minBits) ? minBits : 50;

    const honestBitsEl = root.getElementById('honestBitsText');
    const naiveBitsEl = root.getElementById('naiveBitsText');
    const honestBar = root.getElementById('honestBar');
    const naiveBar = root.getElementById('naiveBar');
    const crackBadge = root.getElementById('crackBadge');
    const miniRibbon = root.getElementById('miniRibbon');
    const tipBox = root.getElementById('tipBox');
    const tipText = root.getElementById('tipText');

    if (honestBitsEl) honestBitsEl.textContent = `${sol.honestBits.toFixed(1)} bits`;
    if (naiveBitsEl) {
      naiveBitsEl.textContent = `Naive: ${sol.naiveBits.toFixed(1)}b (Tax: -${sol.taxBits.toFixed(1)}b / ${sol.taxPercent}%)`;
    }

    const scaleMax = Math.max(100, sol.naiveBits * 1.05);
    if (honestBar) {
      honestBar.style.width = `${Math.min(100, (sol.honestBits / scaleMax) * 100)}%`;
      honestBar.setAttribute('data-tier', crack.tier);
    }
    if (naiveBar) {
      naiveBar.style.width = `${Math.min(100, (sol.naiveBits / scaleMax) * 100)}%`;
    }
    if (crackBadge) {
      crackBadge.textContent = crack.label;
      crackBadge.setAttribute('data-tier', crack.tier);
    }

    if (miniRibbon) {
      if (this.getAttribute('show-ribbon') !== 'false') {
        miniRibbon.innerHTML = sol.optimal.segments
          .map(
            (seg) => `
          <span class="hpi-pill" data-cat="${seg.category}" title="${escapeHtml(seg.summary)}">
            <span>${escapeHtml(seg.token)}</span>
            <span class="hpi-pill-bits">${seg.totalSegmentBits.toFixed(1)}b</span>
          </span>
        `
          )
          .join('');
      } else {
        miniRibbon.innerHTML = '';
      }
    }

    const topSuggestion = suggestions[0] ?? null;
    this._lastSuggestion = topSuggestion;
    if (tipBox && tipText) {
      if (topSuggestion) {
        tipBox.style.display = 'flex';
        tipText.textContent = `${topSuggestion.title} (+${topSuggestion.deltaBits.toFixed(1)} bits)`;
      } else {
        tipBox.style.display = 'none';
      }
    }

    const detail: EntropyChangeDetail = {
      honestBits: sol.honestBits,
      naiveBits: sol.naiveBits,
      taxBits: sol.taxBits,
      taxPercent: sol.taxPercent,
      isStrong: sol.honestBits >= threshold,
      crackTime: crack,
      derivation: sol.optimal,
      recommendation: topSuggestion,
    };
    this._lastDetail = detail;

    log.debug('Evaluated component input', {
      inputLength: this._value.length,
      honestBits: Number(sol.honestBits.toFixed(2)),
      naiveBits: Number(sol.naiveBits.toFixed(2)),
      segments: sol.optimal.segments.length,
    });

    this.dispatchEvent(
      new CustomEvent<EntropyChangeDetail>('entropy-change', {
        bubbles: true,
        composed: true,
        detail,
      })
    );
  }
}

export function defineHonestPasswordInput(tagName = 'honest-password-input'): void {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, HonestPasswordInput);
  }
}

defineHonestPasswordInput();
