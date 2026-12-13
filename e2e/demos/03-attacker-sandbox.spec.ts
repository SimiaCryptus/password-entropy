import { expect, test } from '@playwright/test';
import { defineEpisode, demoClick, installDemoCursor } from '../fixtures/demoHarness.ts';

defineEpisode(
  test,
  {
    slug: '03-attacker-sandbox',
    title: 'Attacker Knowledge Sandbox & Kerckhoffs Principle',
    narrationLines: [
      'When an attacker knows your previous password Summer2024!, rotating to Summer2025! collapses to a single edit-distance segment.',
      'Blinding the attacker by disabling keyboard-walk awareness shows how security depends on adversary knowledge.',
    ],
  },
  async ({ page, demo, narrator, appUrl }) => {
    await page.goto(appUrl, { waitUntil: 'networkidle' });
    await installDemoCursor(page);

    demo.startSection('PII Edit-Distance Rotation Collapse');
    await demoClick(page, page.locator('[data-preset-id="pii-rotation"]'));
    await expect(page.locator('#pii-previousPassword')).toHaveValue('Summer2024!');
    await narrator.say(
      page,
      'When an attacker knows your previous password Summer2024!, rotating to Summer2025! collapses to a single edit-distance segment.'
    );
    await demo.capture(page, '01-pii-rotation', 'PII edit-distance collapse');
    demo.endSection('passed');

    demo.startSection('Toggle Keyboard Walk Knowledge');
    await demoClick(page, page.locator('[data-preset-id="spatial-walk"]'));
    await page.locator('#toggle-useKeyboard').scrollIntoViewIfNeeded();
    await demoClick(page, page.locator('label[for="toggle-useKeyboard"]'));
    await narrator.say(
      page,
      'Blinding the attacker by disabling keyboard-walk awareness shows how security depends on adversary knowledge.'
    );
    await demo.capture(page, '02-blind-attacker', 'Entropy jump when blinding keyboard model');
    demo.endSection('passed');
  }
);
