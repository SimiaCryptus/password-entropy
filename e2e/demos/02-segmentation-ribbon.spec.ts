import { expect, test } from '@playwright/test';
import { defineEpisode, demoClick, installDemoCursor } from '../fixtures/demoHarness.ts';

defineEpisode(
  test,
  {
    slug: '02-segmentation-ribbon',
    title: 'Multi-Layer Parse Tree & Competing Hypotheses',
    narrationLines: [
      'The Segmentation Ribbon slices Tr0ub4dor&3 into stacked base generators and mutation transducers.',
      'Hovering or pinning a runner-up hypothesis re-renders the parse tree for direct comparison.',
    ],
  },
  async ({ page, demo, narrator, appUrl }) => {
    await page.goto(appUrl, { waitUntil: 'networkidle' });
    await installDemoCursor(page);

    demo.startSection('Load XKCD Tr0ub4dor&3 Preset');
    await demoClick(page, page.locator('[data-preset-id="xkcd-troubador"]'));
    await expect(page.locator('#ribbonMount .segment-column').first()).toBeVisible();
    await narrator.say(
      page,
      'The Segmentation Ribbon slices Tr0ub4dor&3 into stacked base generators and mutation transducers.'
    );
    await demo.capture(page, '01-stacked-ribbon', 'Stacked transducer layers for Tr0ub4dor&3');
    demo.endSection('passed');

    demo.startSection('Compare Competing Hypotheses');
    const runnerUp = page.locator('#hypothesesMount .hypothesis-row').nth(1);
    await runnerUp.scrollIntoViewIfNeeded();
    await runnerUp.click();
    await expect(page.locator('#resetPreviewBtn')).toBeVisible();
    await narrator.say(
      page,
      'Hovering or pinning a runner-up hypothesis re-renders the parse tree for direct comparison.'
    );
    await demo.capture(page, '02-pinned-hypothesis', 'Pinned alternative hypothesis on ribbon');
    await demoClick(page, page.locator('#resetPreviewBtn'));
    demo.endSection('passed');
  }
);
