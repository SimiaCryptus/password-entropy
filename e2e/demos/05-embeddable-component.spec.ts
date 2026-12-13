import { expect, test } from '@playwright/test';
import {
  defineEpisode,
  demoClick,
  demoSelect,
  installDemoCursor,
} from '../fixtures/demoHarness.ts';

defineEpisode(
  test,
  {
    slug: '05-embeddable-component',
    title: 'Embeddable Web Component, Themes & About Diagnostics',
    narrationLines: [
      'Honest Password Entropy ships as a drop-in Shadow DOM custom element emitting live entropy-change events.',
      'The standalone embedding demo runs multiple isolated instances with host-controlled light and dark themes.',
    ],
  },
  async ({ page, demo, narrator, appUrl }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(appUrl, { waitUntil: 'networkidle' });
    await installDemoCursor(page);

    demo.startSection('Component Playground & Theme Switcher');
    await demoClick(page, page.locator('[data-tab-target="componentViewPanel"]'));
    await expect(page.locator('#componentEventPayload')).toContainText('honestBits');
    await narrator.say(
      page,
      'Honest Password Entropy ships as a drop-in Shadow DOM custom element emitting live entropy-change events.'
    );
    await demo.capture(page, '01-component-playground', 'Drop-in Web Component & live payload');

    await demoSelect(page, page.locator('#themeSelect'), 'light');
    await demoClick(page, page.locator('#openAboutBtn'));
    await expect(page.locator('#aboutDialog')).toBeVisible();
    await demo.capture(page, '02-light-theme-about', 'Daylight ThemeCAD theme and About modal');
    await demoClick(page, page.locator('#closeAboutBtn'));
    demo.endSection('passed');

    demo.startSection('Standalone Third-Party Host Embed Demo');
    await page.goto(`${appUrl}/examples/embed.html`, { waitUntil: 'networkidle' });
    await expect(page.locator('#consumerStatus')).toContainText('Honest:');
    await expect(page.locator('#enterpriseStatus')).toContainText('Honest:');
    await demoClick(page, page.locator('#toggleHostThemeBtn'));
    await narrator.say(
      page,
      'The standalone embedding demo runs multiple isolated instances with host-controlled light and dark themes.'
    );
    await demo.capture(page, '03-host-embed-demo', 'Standalone third-party host embedding demo');
    expect(errors).toEqual([]);
    demo.endSection('passed');
  }
);
