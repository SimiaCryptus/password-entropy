import { expect, test } from '@playwright/test';
import { defineEpisode, demoClick, demoType, installDemoCursor } from '../fixtures/demoHarness.ts';

defineEpisode(
  test,
  {
    slug: '01-naive-vs-honest',
    title: 'Naive Entropy vs. Honest MDL Entropy',
    narrationLines: [
      'Traditional password meters treat P@ssw0rd123! as 78 bits of uniform randomness.',
      'Honest Password Entropy exposes the Human Predictability Tax, compressing it below 20 bits.',
      'Generating a four-word diceware passphrase immediately raises honest entropy above 50 bits.',
    ],
  },
  async ({ page, demo, narrator, appUrl }) => {
    await page.goto(appUrl, { waitUntil: 'networkidle' });
    await installDemoCursor(page);

    demo.startSection('Inspect P@ssw0rd123! Predictability Tax');
    await expect(page.locator('#labPasswordInput')).toHaveValue('P@ssw0rd123!');
    await expect(page.locator('.honest-card .stat-big-number')).toBeVisible();
    await narrator.say(
      page,
      'Traditional password meters treat P@ssw0rd123! as 78 bits of uniform randomness.'
    );
    await demo.capture(page, '01-naive-vs-honest-ledger', 'Dual Naive vs Honest MDL ledger');
    await narrator.say(
      page,
      'Honest Password Entropy exposes the Human Predictability Tax, compressing it below 20 bits.'
    );
    demo.endSection('passed');

    demo.startSection('Generate High-MDL Passphrase');
    await demoClick(page, page.locator('#labRandomPassBtn'));
    await narrator.say(
      page,
      'Generating a four-word diceware passphrase immediately raises honest entropy above 50 bits.'
    );
    await demo.capture(page, '02-diceware-passphrase', 'Generated 4-word diceware passphrase');
    demo.endSection('passed');

    demo.startSection('Type Custom Random Password');
    const input = page.locator('#labPasswordInput');
    await input.fill('');
    await demoType(page, input, 'xK9#mP2$vLq7');
    await demo.capture(page, '03-custom-random', 'High-MDL random password evaluation');
    demo.endSection('passed');
  }
);
