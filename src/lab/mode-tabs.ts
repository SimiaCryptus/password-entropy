/**
 * WAI-ARIA Tablist controller for top-level workspace mode tabs.
 * Implements role="tablist" / role="tab" / role="tabpanel" with roving tabindex
 * and ArrowLeft / ArrowRight / Home / End keyboard navigation.
 */

export function initModeTabs(root: ParentNode = document): void {
  const tabs = Array.from(
    root.querySelectorAll<HTMLButtonElement>('[role="tab"][data-tab-target]')
  );
  const panels = Array.from(root.querySelectorAll<HTMLElement>('.tab-view-panel[role="tabpanel"]'));

  if (tabs.length === 0) return;

  const activateTab = (targetTab: HTMLButtonElement, moveFocus: boolean): void => {
    const targetPanelId = targetTab.dataset.tabTarget;

    for (const tab of tabs) {
      const isSelected = tab === targetTab;
      tab.classList.toggle('active', isSelected);
      tab.setAttribute('aria-selected', String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
    }

    for (const panel of panels) {
      panel.hidden = panel.id !== targetPanelId;
    }

    if (moveFocus) {
      targetTab.focus();
    }
  };

  for (let i = 0; i < tabs.length; i += 1) {
    const tab = tabs[i];
    if (!tab) continue;

    tab.addEventListener('click', () => {
      activateTab(tab, false);
    });

    tab.addEventListener('keydown', (event: KeyboardEvent) => {
      let nextIndex: number | null = null;

      switch (event.key) {
        case 'ArrowRight':
          nextIndex = (i + 1) % tabs.length;
          break;
        case 'ArrowLeft':
          nextIndex = (i - 1 + tabs.length) % tabs.length;
          break;
        case 'Home':
          nextIndex = 0;
          break;
        case 'End':
          nextIndex = tabs.length - 1;
          break;
        default:
          return;
      }

      event.preventDefault();
      const nextTab = tabs[nextIndex];
      if (nextTab) {
        activateTab(nextTab, true);
      }
    });
  }
}
