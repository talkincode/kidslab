import { test, expect } from '@playwright/test';

const URL = '/courseware/clock-town/index.html';

async function clearStorageOnce(page) {
  await page.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('__clock_town_e2e_cleared')) {
        localStorage.clear();
        sessionStorage.setItem('__clock_town_e2e_cleared', '1');
      }
    } catch { /* ignore */ }
  });
}

function attachErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('requestfailed', (req) => errors.push(`requestfailed: ${req.url()}`));
  return errors;
}

test.describe('Clock Town 3D Mechanical Lab', () => {
  test('desktop: 3D clock tower renders, orders/elapsed/x-ray/demo/i18n all work cleanly', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await clearStorageOnce(page);
    const errors = attachErrors(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#scene canvas')).toBeVisible({ timeout: 20000 });
    await expect(page).toHaveTitle(/时钟小镇|Clock Town/);

    // Order 1 starts at 06:20, target is 07:00 (+40 min -> +15, +15, +5, +5)
    await expect(page.locator('#hudTime')).toHaveText('06:20');
    await page.locator('.step-btn[data-delta="15"]').click();
    await page.locator('.step-btn[data-delta="15"]').click();
    await page.locator('.step-btn[data-delta="5"]').click();
    await page.locator('.step-btn[data-delta="5"]').click();
    await expect(page.locator('#hudTime')).toHaveText('07:00');

    // Ring bell -> exact match
    await page.locator('#checkBtn').click();
    await expect(page.locator('#feedbackBox')).toHaveClass(/is-ok/);

    // Toggle X-Ray gears, Roman numerals, and 12h AM/PM format
    await page.locator('#xrayToggle').click();
    await expect(page.locator('#xrayToggle')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#hudRatio')).toContainText('X-RAY');

    await page.locator('#numeralToggle').click();
    await expect(page.locator('#numeralToggle')).toHaveAttribute('aria-pressed', 'true');

    await page.locator('#formatToggle').click();
    await expect(page.locator('#formatToggle')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#hudTime')).toContainText('7:00');
    await page.locator('#formatToggle').click(); // back to 24h

    // Switch to Elapsed Time mode: Challenge 1 is 08:00 + 30m -> 08:30
    await page.locator('.tab-btn[data-mode="elapsed"]').click();
    await expect(page.locator('#elapsedSection')).toBeVisible();
    await expect(page.locator('#hudTime')).toHaveText('08:00');
    await page.locator('.step-btn[data-delta="15"]').click();
    await page.locator('.step-btn[data-delta="15"]').click();
    await expect(page.locator('#elapsedReadout')).toContainText('30');
    await page.locator('#checkElapsedBtn').click();
    await expect(page.locator('#elapsedFeedback')).toHaveClass(/is-ok/);

    // Switch to Explore mode
    await page.locator('.tab-btn[data-mode="explore"]').click();
    await expect(page.locator('#exploreSection')).toBeVisible();

    // Guided Demo: start, navigate steps, close cleanly
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('2 / 5');
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    // Bilingual switch & theme switch
    const titleBefore = await page.title();
    await page.locator('#langBtn').click();
    await expect(page).not.toHaveTitle(titleBefore);
    const themeBefore = await page.locator('html').getAttribute('data-theme');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', themeBefore === 'dark' ? 'light' : 'dark');

    expect(errors).toEqual([]);
  });

  test('mobile: no horizontal overflow, drawer toggles, and demo closes drawer cleanly', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 375, height: 667 });
    await clearStorageOnce(page);
    const errors = attachErrors(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#scene canvas')).toBeVisible({ timeout: 20000 });

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);

    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#controlPanel')).toHaveClass(/is-open/);

    // Starting demo auto-closes mobile drawer
    await page.locator('#demoBtn').click();
    await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    expect(errors).toEqual([]);
  });
});
