/**
 * Competing Hypotheses Explorer
 */

import type { LabSnapshot } from './state.ts';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface HypothesesActions {
  onHoverHypothesis(hypId: string | null): void;
  onPinHypothesis(hypId: string): void;
}

export function renderHypothesesView(
  container: HTMLElement,
  snapshot: LabSnapshot,
  actions: HypothesesActions
): void {
  const { solution, displayedDerivation, pinnedHypothesisId } = snapshot;
  const hypotheses = solution.hypotheses;

  if (hypotheses.length === 0) {
    container.innerHTML = '';
    return;
  }

  const maxBits = Math.max(...hypotheses.map((h) => h.totalBits), 1);

  const rowsHtml = hypotheses
    .map((hyp, index) => {
      const isOptimal = index === 0;
      const isSelected = displayedDerivation.id === hyp.id;
      const isPinned = pinnedHypothesisId === hyp.id;
      const widthPct = Math.min(100, Math.max(6, (hyp.totalBits / maxBits) * 100));

      const segSummaryPills = hyp.segments
        .map(
          (s) => `
      <span class="hyp-seg-chip cat-${s.category}">
        <span class="chip-mod">${escapeHtml(s.summary)}</span>
        <span class="chip-bits">${s.totalSegmentBits.toFixed(1)}b</span>
      </span>
    `
        )
        .join('<span class="hyp-plus">+</span>');

      return `
      <div
        class="hypothesis-row ${isSelected ? 'is-selected' : ''} ${isPinned ? 'is-pinned' : ''}"
        data-hyp-id="${hyp.id}"
        tabindex="0"
        role="button"
      >
        <div class="hyp-left-col">
          <div class="hyp-title-line">
            <span class="hyp-rank-badge ${isOptimal ? 'optimal-rank' : hyp.isNaiveReference ? 'naive-rank' : ''}">
              #${index + 1}
            </span>
            <span class="hyp-name">${escapeHtml(hyp.label)}</span>
            ${isOptimal ? '<span class="hyp-status-tag optimal-tag">Optimal MDL (Selected)</span>' : ''}
            ${isPinned ? '<span class="hyp-status-tag pinned-tag">Pinned Preview</span>' : ''}
          </div>
          <div class="hyp-segments-chain">
            ${segSummaryPills}
          </div>
        </div>

        <div class="hyp-right-col">
          <div class="hyp-bits-readout">
            <span class="hyp-total-bits">${hyp.totalBits.toFixed(1)} bits</span>
            <span class="hyp-sub-bits">
              L(π)=${hyp.modelBits.toFixed(1)}b · L(S|π)=${hyp.dataBits.toFixed(1)}b
            </span>
          </div>
          <div class="hyp-mini-bar-track">
            <div class="hyp-mini-bar-fill ${isOptimal ? 'fill-optimal' : ''}" style="width: ${widthPct}%"></div>
          </div>
        </div>
      </div>
    `;
    })
    .join('');

  container.innerHTML = `
    <div class="attacker-card hypotheses-card">
      <div class="card-header">
        <div>
          <h3 class="section-title">Competing Hypotheses Explorer (Π(S))</h3>
          <p class="section-subtitle">
            Hover or click any runner-up derivation below to preview how that model segments the password on the Parse Ribbon above
          </p>
        </div>
      </div>
      <div class="hypotheses-list">
        ${rowsHtml}
      </div>
    </div>
  `;

  container.querySelectorAll<HTMLElement>('.hypothesis-row').forEach((row) => {
    const hypId = row.dataset.hypId;
    if (!hypId) return;
    row.addEventListener('mouseenter', () => {
      actions.onHoverHypothesis(hypId);
    });
    row.addEventListener('mouseleave', () => {
      actions.onHoverHypothesis(null);
    });
    row.addEventListener('click', () => {
      actions.onPinHypothesis(hypId);
    });
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        actions.onPinHypothesis(hypId);
      }
    });
  });
}
