import { expect, test } from '@playwright/test';
import { defineEpisode, demoClick, installDemoCursor } from '../fixtures/demoHarness.ts';

defineEpisode(
  test,
  {
    slug: '04-counterfactual-advisor',
    title: 'Counterfactual Parse-Tree Advisor',
    narrationLines: [
      'Instead of generic complexity rules, the Counterfactual Advisor targets the cheapest segment in your parse tree.',
      'Applying a single suggested edit fractures the pattern and immediately boosts honest entropy.',
    ],
  },
  async ({ page, demo, narrator, appUrl }) => {
    await page.goto(appUrl, { waitUntil: 'networkidle' });
    await installDemoCursor(page);

    demo.startSection('Inspect & Apply Counterfactual Edit');
    const applyBtn = page.locator('#advisorMount .apply-edit-btn').first();
    await applyBtn.scrollIntoViewIfNeeded();
    await expect(applyBtn).toBeVisible();
    await narrator.say(
      page,
      'Instead of generic complexity rules, the Counterfactual Advisor targets the cheapest segment in your parse tree.'
    );
    await demo.capture(page, '01-advisor-cards', 'Actionable counterfactual recommendations');

    await demoClick(page, applyBtn);
    await narrator.say(
      page,
      'Applying a single suggested edit fractures the pattern and immediately boosts honest entropy.'
    );
    await demo.capture(page, '02-after-edit', 'Updated entropy after applying edit');
    demo.endSection('passed');
  }
);
