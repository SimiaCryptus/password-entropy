import { beforeEach, describe, expect, it } from 'vitest';
import { initModeTabs } from '../src/lab/mode-tabs.ts';

function renderTabFixture(): {
  labTab: HTMLButtonElement;
  componentTab: HTMLButtonElement;
  labPanel: HTMLElement;
  componentPanel: HTMLElement;
} {
  document.body.innerHTML = `
    <div class="mode-tabs" role="tablist" aria-label="View Mode">
      <button
        type="button"
        id="tabLabView"
        class="mode-tab-btn active"
        role="tab"
        data-tab-target="labViewPanel"
        aria-selected="true"
        aria-controls="labViewPanel"
        tabindex="0"
      >
        Adversarial Lab
      </button>
      <button
        type="button"
        id="tabComponentView"
        class="mode-tab-btn"
        role="tab"
        data-tab-target="componentViewPanel"
        aria-selected="false"
        aria-controls="componentViewPanel"
        tabindex="-1"
      >
        &lt;honest-password-input&gt;
      </button>
    </div>
    <section
      id="labViewPanel"
      class="tab-view-panel"
      role="tabpanel"
      aria-labelledby="tabLabView"
      tabindex="0"
    >Lab</section>
    <section
      id="componentViewPanel"
      class="tab-view-panel"
      role="tabpanel"
      aria-labelledby="tabComponentView"
      tabindex="0"
      hidden
    >Component</section>
  `;

  initModeTabs(document);

  return {
    labTab: document.getElementById('tabLabView') as HTMLButtonElement,
    componentTab: document.getElementById('tabComponentView') as HTMLButtonElement,
    labPanel: document.getElementById('labViewPanel')!,
    componentPanel: document.getElementById('componentViewPanel')!,
  };
}

describe('WAI-ARIA mode tabs controller', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('switches tabs on click and updates aria-selected, roving tabindex, and panel hidden state', () => {
    const { labTab, componentTab, labPanel, componentPanel } = renderTabFixture();

    componentTab.click();

    expect(labTab.getAttribute('aria-selected')).toBe('false');
    expect(labTab.tabIndex).toBe(-1);
    expect(labTab.classList.contains('active')).toBe(false);
    expect(labPanel.hidden).toBe(true);

    expect(componentTab.getAttribute('aria-selected')).toBe('true');
    expect(componentTab.tabIndex).toBe(0);
    expect(componentTab.classList.contains('active')).toBe(true);
    expect(componentPanel.hidden).toBe(false);
  });

  it('supports ArrowRight and ArrowLeft with wrap-around and moves focus', () => {
    const { labTab, componentTab, labPanel, componentPanel } = renderTabFixture();

    labTab.focus();
    labTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

    expect(document.activeElement).toBe(componentTab);
    expect(componentTab.getAttribute('aria-selected')).toBe('true');
    expect(componentTab.tabIndex).toBe(0);
    expect(labTab.tabIndex).toBe(-1);
    expect(labPanel.hidden).toBe(true);
    expect(componentPanel.hidden).toBe(false);

    // Wrap around from last tab to first tab
    componentTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(labTab);
    expect(labTab.getAttribute('aria-selected')).toBe('true');
    expect(labPanel.hidden).toBe(false);
    expect(componentPanel.hidden).toBe(true);

    // Wrap around backward from first tab to last tab
    labTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(document.activeElement).toBe(componentTab);
    expect(componentTab.getAttribute('aria-selected')).toBe('true');
    expect(componentPanel.hidden).toBe(false);
  });

  it('supports Home and End keys and moves focus', () => {
    const { labTab, componentTab, labPanel, componentPanel } = renderTabFixture();

    labTab.focus();
    labTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));

    expect(document.activeElement).toBe(componentTab);
    expect(componentTab.getAttribute('aria-selected')).toBe('true');
    expect(componentPanel.hidden).toBe(false);
    expect(labPanel.hidden).toBe(true);

    componentTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));

    expect(document.activeElement).toBe(labTab);
    expect(labTab.getAttribute('aria-selected')).toBe('true');
    expect(labPanel.hidden).toBe(false);
    expect(componentPanel.hidden).toBe(true);
  });
});
