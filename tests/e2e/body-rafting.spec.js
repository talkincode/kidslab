import { test, expect } from '@playwright/test';

const URL = '/courseware/body-rafting/index.html';

function attachErrorCollector(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push('console: ' + msg.text());
  });
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
  return errors;
}

async function clearStorageOnce(page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__br_cleared')) {
      localStorage.clear();
      sessionStorage.setItem('__br_cleared', '1');
    }
  });
}

test.describe('body-rafting 3D digestive lab', () => {
  test('desktop: 6 stations, pH & time, 4 foods absorption contrast, toggles, logs, i18n/theme/views, and 5-step guided demo', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await clearStorageOnce(page);
    const errors = attachErrorCollector(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#digestiveScene canvas')).toBeVisible({ timeout: 20000 });

    // 1. Default state: burger in mouth
    await expect(page.locator('#hudStation')).toHaveText('口腔');
    await expect(page.locator('#hudPh')).toHaveText('7.0');

    // 2. Jump across 6 stations -> pH and elapsed time update
    await page.locator('[data-station="stomach"]').click();
    await expect(page.locator('#hudStation')).toHaveText('胃');
    await expect(page.locator('#hudPh')).toHaveText('1.8');
    await expect(page.locator('#hudPhPill')).toHaveClass(/is-acidic/);

    await page.locator('[data-station="small_intestine"]').click();
    await expect(page.locator('#hudStation')).toContainText('小肠');
    await expect(page.locator('#hudPh')).toHaveText('7.8');
    await expect(page.locator('#hudPhPill')).toHaveClass(/is-alkaline/);

    await page.locator('[data-station="rectum"]').click();
    await expect(page.locator('#hudStation')).toContainText('直肠');
    const timeText = await page.locator('#hudTime').textContent();
    expect(parseFloat(timeText)).toBeGreaterThanOrEqual(24);

    // 3. Compare foods at rectum: rice (low fiber) vs broccoli (high fiber)
    await page.locator('[data-food="rice"]').click();
    const riceAbs = parseInt(await page.locator('#hudAbsorbed').textContent(), 10);
    await page.locator('[data-food="broccoli"]').click();
    const brocAbs = parseInt(await page.locator('#hudAbsorbed').textContent(), 10);
    expect(riceAbs).toBeGreaterThan(brocAbs + 15);
    await expect(page.locator('#statFiber')).toContainText('不吸收');

    // 4. Toggles, theme, language & camera views
    await page.locator('#xrayToggle').uncheck();
    await expect(page.locator('#xrayToggle')).not.toBeChecked();
    await page.locator('#xrayToggle').check();

    await page.locator('#torsoToggle').uncheck();
    await expect(page.locator('#torsoToggle')).not.toBeChecked();
    await page.locator('#torsoToggle').check();

    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#langBtn').click();
    await expect(page.locator('#appTitle')).toHaveText('Digestive Rafting');
    await page.locator('[data-view="stomach_helpers"]').click();
    await expect(page.locator('[data-view="stomach_helpers"]')).toHaveClass(/is-active/);
    await page.locator('#langBtn').click();
    await page.locator('#themeBtn').click();

    // 5. Observation log record & clear
    await page.locator('#recordLogBtn').click();
    await expect(page.locator('#logList .log-item')).toHaveCount(1);
    await page.locator('#clearLogBtn').click();
    await expect(page.locator('#logList .log-item')).toHaveCount(0);

    // 6. 5-step Guided Demo: stepping, non-overlap, no log pollution, clean exit restore
    await page.locator('[data-food="apple"]').click();
    await page.locator('[data-station="esophagus"]').click();

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');

    // Verify demoCard does not overlap controlPanel on desktop
    const [demoBox, panelBox] = await Promise.all([
      page.locator('#demoCard').boundingBox(),
      page.locator('#controlPanel').boundingBox(),
    ]);
    expect(demoBox.x + demoBox.width).toBeLessThanOrEqual(panelBox.x + 2);

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('2 / 5');
    await expect(page.locator('#hudPh')).toHaveText('1.8');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('3 / 5');
    await expect(page.locator('#hudPh')).toHaveText('7.8');

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    // Pre-demo state restored cleanly (apple + esophagus, zero logs)
    await expect(page.locator('[data-food="apple"]')).toHaveClass(/is-active/);
    await expect(page.locator('#hudStation')).toHaveText('食道');
    await expect(page.locator('#logList .log-item')).toHaveCount(0);

    // Handover on user interaction during demo keeps user's new selection
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('[data-food="rice"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('[data-food="rice"]')).toHaveClass(/is-active/);

    expect(errors).toEqual([]);
  });

  test('mobile: drawer toggle and guided demo auto-collapses drawer', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 390, height: 844 });
    await clearStorageOnce(page);
    const errors = attachErrorCollector(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#digestiveScene canvas')).toBeVisible({ timeout: 20000 });

    await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);
    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#controlPanel')).toHaveClass(/is-open/);

    // Starting guided demo auto-collapses drawer on mobile
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    expect(errors).toEqual([]);
  });
});
