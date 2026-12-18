/**
 * Main Bootstrap & Event Coordinator for the Honest Password Entropy Lab PWA
 */

import '../shared/themes.css';
import '../../styles/main.css';
import '../../styles/ribbon.css';

import { samplePassphraseWords } from '../core/data/dictionary.ts';
import type { EntropyChangeDetail } from '../core/types.ts';
import { defineHonestPasswordInput } from '../embed/honest-password-input.ts';
import { createLogger } from '../shared/logger.ts';
import { createAboutModalController } from './about-modal.ts';
import { renderAdvisorView } from './advisor-view.ts';
import { renderAttackerPanel } from './attacker-panel.ts';
import { renderHypothesesView } from './hypotheses-view.ts';
import { renderLedgerView } from './ledger-view.ts';
import { renderRibbonView } from './ribbon-view.ts';
import { labStore, PRESET_SCENARIOS } from './state.ts';
import { initTopbar } from './topbar.ts';

const log = createLogger('app');

defineHonestPasswordInput();

function registerServiceWorker(): void {
  const isProd = Boolean((import.meta as { env?: { PROD?: boolean } }).env?.PROD);
  if (!isProd || !('serviceWorker' in navigator) || globalThis.self !== globalThis.top) {
    return;
  }
  const doRegister = (): void => {
    void navigator.serviceWorker.register('./sw.js').catch((err: unknown) => {
      log.warn('Service worker registration skipped', {
        error: err instanceof Error ? err.message : 'unknown',
      });
    });
  };
  if (document.readyState === 'complete') {
    doRegister();
  } else {
    window.addEventListener('load', doRegister, { once: true });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  registerServiceWorker();

  const aboutModal = createAboutModalController();
  initTopbar({ onOpenAbout: aboutModal.open });

  const pwdInput = document.getElementById('labPasswordInput') as HTMLInputElement | null;
  const toggleVisBtn = document.getElementById('labToggleVisBtn');
  const randomPassBtn = document.getElementById('labRandomPassBtn');
  const presetBar = document.getElementById('presetChipsBar');
  const presetDescEl = document.getElementById('presetScenarioDesc');
  const charRulerEl = document.getElementById('passwordCharRuler');

  const ledgerContainer = document.getElementById('ledgerMount');
  const ribbonContainer = document.getElementById('ribbonMount');
  const attackerContainer = document.getElementById('attackerMount');
  const hypothesesContainer = document.getElementById('hypothesesMount');
  const advisorContainer = document.getElementById('advisorMount');

  const tabButtons = document.querySelectorAll<HTMLButtonElement>('[data-tab-target]');
  const tabPanels = document.querySelectorAll<HTMLElement>('.tab-view-panel');

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.tabTarget;
      tabButtons.forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', String(b === btn));
      });
      tabPanels.forEach((panel) => {
        panel.style.display = panel.id === targetId ? 'block' : 'none';
      });
    });
  });

  function renderPresets(activePresetId: string | null): void {
    if (!presetBar) return;
    presetBar.innerHTML = PRESET_SCENARIOS.map(
      (preset) => `
      <button
        type="button"
        class="preset-chip ${preset.id === activePresetId ? 'active' : ''}"
        data-preset-id="${preset.id}"
      >
        <span class="preset-chip-badge">${preset.badge}</span>
        <code class="preset-chip-pwd">${preset.label}</code>
      </button>
    `
    ).join('');

    presetBar.querySelectorAll<HTMLButtonElement>('.preset-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const id = chip.dataset.presetId;
        if (id) labStore.loadPreset(id);
      });
    });
  }

  function renderCharRuler(password: string): void {
    if (!charRulerEl) return;
    if (!password) {
      charRulerEl.innerHTML = '<span class="ruler-empty">0 chars</span>';
      return;
    }
    const cells = password
      .split('')
      .map(
        (ch, i) => `
      <span class="ruler-cell">
        <span class="ruler-char">${ch === ' ' ? '␣' : ch.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>
        <span class="ruler-idx">${i}</span>
      </span>
    `
      )
      .join('');
    charRulerEl.innerHTML = cells;
  }

  pwdInput?.addEventListener('input', () => {
    labStore.setPassword(
      pwdInput.value,
      'Custom password evaluation under Minimum Description Length.'
    );
  });

  let isPasswordVisible = true;
  toggleVisBtn?.addEventListener('click', () => {
    if (!pwdInput) return;
    isPasswordVisible = !isPasswordVisible;
    pwdInput.type = isPasswordVisible ? 'text' : 'password';
    toggleVisBtn.textContent = isPasswordVisible ? 'Hide' : 'Show';
  });

  randomPassBtn?.addEventListener('click', () => {
    const words = samplePassphraseWords(4);
    labStore.setPassword(
      words.join('-'),
      'Generated 4-word diceware passphrase (~60 bits Honest MDL Entropy).'
    );
  });

  labStore.subscribe((snapshot) => {
    if (pwdInput && document.activeElement !== pwdInput && pwdInput.value !== snapshot.password) {
      pwdInput.value = snapshot.password;
    }

    renderPresets(snapshot.activePresetId);
    renderCharRuler(snapshot.password);

    if (presetDescEl) {
      presetDescEl.textContent = snapshot.presetDescription || '';
    }

    if (ledgerContainer) renderLedgerView(ledgerContainer, snapshot);

    if (ribbonContainer) {
      renderRibbonView(ribbonContainer, snapshot, () => {
        labStore.togglePinHypothesis(null);
        labStore.setPreviewHypothesis(null);
      });
    }

    if (advisorContainer) {
      renderAdvisorView(advisorContainer, snapshot, (newPwd, desc) => {
        labStore.setPassword(newPwd, desc);
      });
    }

    if (attackerContainer) {
      renderAttackerPanel(attackerContainer, snapshot, {
        onToggleModule: (key, enabled) => {
          labStore.toggleAttackerModule(key, enabled);
        },
        onUpdatePii: (field, val) => {
          labStore.updatePiiField(field, val);
        },
        onSelectPreset: (presetId) => {
          labStore.loadPreset(presetId);
        },
      });
    }

    if (hypothesesContainer) {
      renderHypothesesView(hypothesesContainer, snapshot, {
        onHoverHypothesis: (hypId) => {
          labStore.setPreviewHypothesis(hypId);
        },
        onPinHypothesis: (hypId) => {
          labStore.togglePinHypothesis(hypId);
        },
      });
    }
  });

  const demoComponent = document.getElementById('showcasePasswordComponent');
  const demoEventLog = document.getElementById('componentEventPayload');
  if (demoComponent && demoEventLog) {
    demoComponent.addEventListener('entropy-change', (e) => {
      const detail = (e as CustomEvent<EntropyChangeDetail>).detail;
      demoEventLog.textContent = JSON.stringify(
        {
          honestBits: Number(detail.honestBits.toFixed(2)),
          naiveBits: Number(detail.naiveBits.toFixed(2)),
          humanPredictabilityTaxBits: Number(detail.taxBits.toFixed(2)),
          meetsMinimumThreshold: detail.isStrong,
          crackTime: detail.crackTime.label,
          segments: detail.derivation.segments.map((s) => ({
            token: s.token,
            generator: s.moduleId,
            bits: Number(s.totalSegmentBits.toFixed(2)),
          })),
          topCounterfactual: detail.recommendation
            ? {
                title: detail.recommendation.title,
                deltaBits: Number(detail.recommendation.deltaBits.toFixed(2)),
                suggestedPassword: detail.recommendation.newPassword,
              }
            : null,
        },
        null,
        2
      );
    });
    Object.assign(demoComponent, {
      context: {
        name: 'Alex Morgan',
        username: 'amorgan',
        birthdate: '1994-05-14',
      },
    });
  }

  log.info('Honest Password Entropy Lab initialized');
});
