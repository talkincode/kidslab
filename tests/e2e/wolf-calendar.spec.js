import { test, expect } from '@playwright/test';

const URL = '/courseware/wolf-calendar/';

function attachErrorCollector(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  return errors;
}

async function clearStorageOnce(page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('kidslab.e2e.wolf-calendar.cleared')) {
      localStorage.clear();
      sessionStorage.setItem('kidslab.e2e.wolf-calendar.cleared', '1');
    }
  });
}

test.describe('Werewolf Moon Calendar 3D Lab', () => {
  test('desktop: 8 phases, tides, eclipse alignment, challenge, logs, i18n/views & 5-step guided demo', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await clearStorageOnce(page);
    const errors = attachErrorCollector(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#wolfScene canvas')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('#phaseCanvas')).toBeVisible();

    // 1. Default Full Moon (Day 14.77): 100%, 农历十五, 朔望大潮, no eclipse when tilted
    await expect(page.locator('#hudPhase')).toContainText('满月');
    await expect(page.locator('#hudIllum')).toHaveText('100%');
    await expect(page.locator('#hudLunar')).toContainText('农历十五');
    await expect(page.locator('#hudTide')).toHaveText('朔望大潮');
    await expect(page.locator('#hudEclipseChip')).toBeHidden();

    // 2. Jump across classic phases: New Moon -> 0%, First Quarter -> 50% & Neap Tide
    await page.locator('[data-phase="new"]').click();
    await expect(page.locator('#hudPhase')).toContainText('新月');
    await expect(page.locator('#hudIllum')).toHaveText('0%');
    await expect(page.locator('#hudLunar')).toContainText('农历初一');
    await expect(page.locator('#hudTide')).toHaveText('朔望大潮');

    await page.locator('[data-phase="first-quarter"]').click();
    await expect(page.locator('#hudPhase')).toContainText('上弦月');
    await expect(page.locator('#hudIllum')).toHaveText('50%');
    await expect(page.locator('#hudTide')).toHaveText('上下弦小潮');

    // 3. Align orbits at Full Moon -> Total Lunar Eclipse (Blood Moon!)
    await page.locator('[data-phase="full"]').click();
    await page.locator('#alignToggle').check();
    await expect(page.locator('#hudEclipseChip')).toBeVisible();
    await expect(page.locator('#hudEclipse')).toContainText('月全食');

    // Uncheck align -> back to 5.14° tilt, no eclipse
    await page.locator('#alignToggle').uncheck();
    await expect(page.locator('#hudEclipseChip')).toBeHidden();

    // 4. Views & bilingual toggle
    await page.locator('[data-view="wolf"]').click();
    await expect(page.locator('[data-view="wolf"]')).toHaveClass(/is-active/);
    await page.locator('[data-view="top"]').click();
    await expect(page.locator('[data-view="top"]')).toHaveClass(/is-active/);

    await page.locator('#langBtn').click();
    await expect(page.locator('#hudPhase')).toContainText('Full Moon');
    await expect(page.locator('#hudTide')).toHaveText('Spring Tide');
    await page.locator('#langBtn').click();
    await expect(page.locator('#hudPhase')).toContainText('满月');

    // 5. Observation log record & clear
    await page.locator('#recordLogBtn').click();
    await expect(page.locator('#logList .log-item')).toHaveCount(1);
    await page.locator('#clearLogsBtn').click();
    await expect(page.locator('#logList .log-item')).toHaveCount(0);

    // 6. 5-step Guided Demo: step through, verify eclipse on step 4, verify no overlap & zero-trace restore
    await page.locator('[data-phase="last-quarter"]').click();
    await expect(page.locator('#hudPhase')).toContainText('下弦月');

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');
    await expect(page.locator('#hudPhase')).toContainText('新月');

    // Check no overlap between demoCard and right controlPanel on 1280x800
    const boxes = await page.evaluate(() => {
      const card = document.getElementById('demoCard').getBoundingClientRect();
      const panel = document.getElementById('controlPanel').getBoundingClientRect();
      return { cardRight: card.right, panelLeft: panel.left };
    });
    expect(boxes.cardRight).toBeLessThan(boxes.panelLeft);

    // Advance manually to step 4 (Blood Moon eclipse)
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 4 / 5');
    await expect(page.locator('#hudEclipseChip')).toBeVisible();

    // Close demo -> zero-trace restore back to Last Quarter & no eclipse & 0 logs
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudPhase')).toContainText('下弦月');
    await expect(page.locator('#hudEclipseChip')).toBeHidden();
    await expect(page.locator('#logList .log-item')).toHaveCount(0);

    // Start demo again and take over via phase button
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('[data-phase="full"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    expect(errors).toEqual([]);
  });

  test('mobile: drawer collapses on guided demo and viewport stays clean', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 390, height: 844 });
    await clearStorageOnce(page);
    const errors = attachErrorCollector(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#wolfScene canvas')).toBeVisible({ timeout: 20000 });

    // Open mobile drawer, then start demo -> drawer auto-collapses
    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#controlPanel')).toHaveClass(/is-open/);

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    expect(errors).toEqual([]);
  });
});
