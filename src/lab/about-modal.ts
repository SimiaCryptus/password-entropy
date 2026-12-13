/**
 * Standard Accessible Cognotik About Modal (<dialog>)
 * Provides identity, version/SHA, standard suite links, privacy statement,
 * live log-level control, and one-click Copy Diagnostics.
 */

import { buildDiagnosticsReport } from '../shared/diagnostics.ts';
import { getLogLevel, setLogLevel, type LogLevel } from '../shared/logger.ts';
import { labStore } from './state.ts';
import { getActiveTheme } from './topbar.ts';

declare const __APP_VERSION__: string | undefined;
declare const __GIT_SHA__: string | undefined;

export function createAboutModalController(): { open: () => void; close: () => void } {
  const dialog = document.getElementById('aboutDialog') as HTMLDialogElement | null;
  if (!dialog) {
    return {
      open: () => undefined,
      close: () => undefined,
    };
  }

  const version = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '1.0.0';
  const gitSha = typeof __GIT_SHA__ === 'string' ? __GIT_SHA__ : 'dev';

  dialog.innerHTML = `
    <div class="about-modal-inner">
      <div class="about-header">
        <div class="about-identity">
          <img src="./favicon.svg" alt="" width="36" height="36" class="about-logo" />
          <div>
            <h2 class="about-title">Honest Password Entropy</h2>
            <p class="about-version">v${version} · <code>${gitSha}</code> · Apache-2.0</p>
          </div>
        </div>
        <button type="button" class="about-close-btn" id="closeAboutBtn" aria-label="Close About dialog">✕</button>
      </div>

      <p class="about-summary">
        Evaluates password strength as a Minimum Description Length (MDL) compression problem across lexical,
        spatial keyboard, sequence, personal context, and mutation transducer models.
      </p>

      <div class="about-privacy-banner">
        <strong>Privacy &amp; Local-First:</strong> Runs 100% locally in your browser. Passwords and personal
        context never leave your device, make zero network requests, and are strictly redacted from logs and diagnostics.
      </div>

      <div class="about-section">
        <h3 class="about-section-title">Cognotik Suite &amp; Links</h3>
        <ul class="about-links-grid">
          <li><a href="https://tools.cognotik.com" target="_blank" rel="noopener noreferrer">Cognotik Tools Portal ↗</a></li>
          <li><a href="https://tools.cognotik.com/companion/password-entropy/" target="_blank" rel="noopener noreferrer">Portal Companion Page ↗</a></li>
          <li><a href="https://github.com/Simiacryptus/password-entropy" target="_blank" rel="noopener noreferrer">Source Code (GitHub) ↗</a></li>
          <li><a href="https://github.com/Simiacryptus/password-entropy/issues" target="_blank" rel="noopener noreferrer">Report an Issue ↗</a></li>
          <li><a href="./docs/model.md" target="_blank" rel="noopener noreferrer">Documentation (docs/) ↗</a></li>
          <li><a href="https://tools.cognotik.com/tools/password-entropy/demo/series/" target="_blank" rel="noopener noreferrer">Narrated Demo Series ↗</a></li>
        </ul>
      </div>

      <div class="about-section">
        <h3 class="about-section-title">Keyboard Shortcuts</h3>
        <div class="about-shortcuts">
          <span><kbd>?</kbd> Open About &amp; Diagnostics</span>
          <span><kbd>Esc</kbd> Close modal or menu</span>
        </div>
      </div>

      <div class="about-section">
        <h3 class="about-section-title">Runtime &amp; Diagnostics</h3>
        <div class="about-diag-controls">
          <label for="aboutLogLevel" class="about-diag-label">
            Log Level
            <select id="aboutLogLevel" class="topbar-select">
              <option value="silent">silent</option>
              <option value="error">error</option>
              <option value="warn">warn</option>
              <option value="info">info</option>
              <option value="debug">debug</option>
            </select>
          </label>
          <button type="button" class="lab-btn accent-btn" id="copyDiagBtn">Copy Diagnostics</button>
        </div>
        <p class="about-diag-status" id="copyDiagStatus" aria-live="polite"></p>
      </div>
    </div>
  `;

  const closeBtn = dialog.querySelector('#closeAboutBtn');
  const logLevelSelect = dialog.querySelector<HTMLSelectElement>('#aboutLogLevel');
  const copyDiagBtn = dialog.querySelector('#copyDiagBtn');
  const copyDiagStatus = dialog.querySelector('#copyDiagStatus');

  let lastTrigger: HTMLElement | null = null;

  if (logLevelSelect) {
    logLevelSelect.value = getLogLevel();
    logLevelSelect.addEventListener('change', () => {
      setLogLevel(logLevelSelect.value as LogLevel);
    });
  }

  copyDiagBtn?.addEventListener('click', () => {
    const snap = labStore.getSnapshot();
    const report = buildDiagnosticsReport({
      theme: getActiveTheme(),
      attackerModules: snap.attackerConfig,
    });
    const text = JSON.stringify(report, null, 2);
    void navigator.clipboard
      .writeText(text)
      .then(() => {
        if (copyDiagStatus)
          copyDiagStatus.textContent = 'Sanitized diagnostics copied to clipboard.';
      })
      .catch(() => {
        if (copyDiagStatus) copyDiagStatus.textContent = 'Clipboard unavailable in this context.';
      });
  });

  const close = (): void => {
    if (dialog.open) dialog.close();
    lastTrigger?.focus();
    lastTrigger = null;
  };

  const open = (): void => {
    lastTrigger = document.activeElement as HTMLElement | null;
    if (logLevelSelect) logLevelSelect.value = getLogLevel();
    if (copyDiagStatus) copyDiagStatus.textContent = '';
    if (!dialog.open) dialog.showModal();
  };

  closeBtn?.addEventListener('click', close);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) close();
  });
  dialog.addEventListener('cancel', () => {
    lastTrigger?.focus();
    lastTrigger = null;
  });

  return { open, close };
}
