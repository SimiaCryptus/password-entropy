/**
 * Standard Cognotik Top Navigation Bar (<header class="topbar">)
 * Manages theme switching (13 ThemeCAD palettes), Docs menu, Demos link,
 * PWA install prompt, and About modal trigger.
 */

import { createLogger } from '../shared/logger.ts';

const log = createLogger('topbar');
const THEME_STORAGE_KEY = 'password-entropy-theme';

export const THEME_OPTIONS: { id: string; label: string; group: 'Dark' | 'Light' }[] = [
  { id: 'dark', label: 'Midnight (Dark)', group: 'Dark' },
  { id: 'synthwave', label: 'Synthwave', group: 'Dark' },
  { id: 'cyberAmber', label: 'Cyber Amber', group: 'Dark' },
  { id: 'nordic', label: 'Nordic Fjord', group: 'Dark' },
  { id: 'emerald', label: 'Emerald Pine', group: 'Dark' },
  { id: 'crimson', label: 'Crimson Velvet', group: 'Dark' },
  { id: 'highContrast', label: 'High Contrast', group: 'Dark' },
  { id: 'light', label: 'Daylight (Light)', group: 'Light' },
  { id: 'warm', label: 'Warm Linen', group: 'Light' },
  { id: 'sakura', label: 'Sakura', group: 'Light' },
  { id: 'oceanic', label: 'Oceanic', group: 'Light' },
  { id: 'solarized', label: 'Solarized', group: 'Light' },
  { id: 'lavender', label: 'Lavender', group: 'Light' },
];

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let activeTheme = 'system';

export function getActiveTheme(): string {
  return activeTheme;
}

export function applyTheme(themeId: string): void {
  activeTheme = themeId;
  const root = document.documentElement;
  if (themeId === 'system') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', themeId);
  }
  const showcase = document.getElementById('showcasePasswordComponent');
  if (showcase) {
    const isLight = THEME_OPTIONS.some((t) => t.id === themeId && t.group === 'Light');
    if (isLight) {
      showcase.setAttribute('theme', 'light');
    } else {
      showcase.removeAttribute('theme');
    }
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, themeId);
  } catch {
    // Ignore storage errors
  }
}

export function initTopbar(options: { onOpenAbout: () => void }): void {
  const themeSelect = document.getElementById('themeSelect') as HTMLSelectElement | null;
  const aboutBtn = document.getElementById('openAboutBtn');
  const installBtn = document.getElementById('pwaInstallBtn');

  if (themeSelect) {
    const darkOpts = THEME_OPTIONS.filter((t) => t.group === 'Dark')
      .map((t) => `<option value="${t.id}">${t.label}</option>`)
      .join('');
    const lightOpts = THEME_OPTIONS.filter((t) => t.group === 'Light')
      .map((t) => `<option value="${t.id}">${t.label}</option>`)
      .join('');
    themeSelect.innerHTML = `
      <option value="system">System Theme</option>
      <optgroup label="Dark Themes">${darkOpts}</optgroup>
      <optgroup label="Light Themes">${lightOpts}</optgroup>
    `;

    let saved = 'system';
    try {
      saved = localStorage.getItem(THEME_STORAGE_KEY) ?? 'system';
    } catch {
      saved = 'system';
    }
    themeSelect.value = saved;
    applyTheme(saved);

    themeSelect.addEventListener('change', () => {
      applyTheme(themeSelect.value);
      log.info('Switched theme', { theme: themeSelect.value });
    });
  }

  aboutBtn?.addEventListener('click', () => {
    options.onOpenAbout();
  });

  // Close <details class="docs-menu"> when clicking outside or pressing Escape
  const docsMenu = document.getElementById('docsMenu') as HTMLDetailsElement | null;
  if (docsMenu) {
    document.addEventListener('click', (e) => {
      if (docsMenu.open && !docsMenu.contains(e.target as Node)) {
        docsMenu.open = false;
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && docsMenu.open) {
        docsMenu.open = false;
      }
    });
  }

  // PWA beforeinstallprompt wiring
  let deferredPrompt: BeforeInstallPromptEvent | null = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    if (installBtn) installBtn.hidden = false;
  });

  installBtn?.addEventListener('click', () => {
    if (!deferredPrompt) return;
    void deferredPrompt.prompt().then(() => {
      installBtn.hidden = true;
      deferredPrompt = null;
    });
  });

  // Global '?' shortcut to open About modal when not typing in an input
  document.addEventListener('keydown', (e) => {
    if (e.key !== '?' || e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }
    e.preventDefault();
    options.onOpenAbout();
  });
}
