import { test, expect } from '@playwright/test';

const URL = '/courseware/turtle-studio/';

async function clearStorageOnce(page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__turtle_cleared')) {
      localStorage.clear();
      sessionStorage.setItem('__turtle_cleared', '1');
    }
  });
}

function attachErrors(page) {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

test.describe('Turtle Studio 3D maker lab', () => {
  test('desktop: renders 3D studio, presets, 3D spiral lift, custom code error, bilingual & 5-step demo', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'desktop-only layout assertions');
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await clearStorageOnce(page);
    const errors = attachErrors(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#turtleScene canvas')).toBeVisible({ timeout: 20000 });
    // Default flower preset has 96 segments
    await expect(page.locator('#hudSegs')).toHaveText('96');
    await expect(page.locator('#hudDepth')).toContainText('2');

    // Instant mode for deterministic assertions
    await page.locator('[data-speed="instant"]').click();
    await page.locator('.preset-btn[data-preset="square"]').click();
    await expect(page.locator('#hudSegs')).toHaveText('4');
    await expect(page.locator('#hudTurn')).toHaveText('360°');

    await page.locator('.preset-btn[data-preset="star"]').click();
    await expect(page.locator('#hudSegs')).toHaveText('5');
    await expect(page.locator('#hudTurn')).toHaveText('720°');

    // Toggle 3D spiral lift
    await page.locator('#lift3dToggle').check();
    const lifted = await page.evaluate(() => window.__TURTLE_DEBUG__?.getState()?.lift3d);
    expect(lifted).toBe(true);

    // Friendly syntax error check
    await page.locator('#codeInput').fill('未知指令 10');
    await page.locator('#runBtn').click();
    await expect(page.locator('#errBox')).toBeVisible();

    // Restore preset and run 5-step demo
    await page.locator('.preset-btn[data-preset="flower"]').click();
    await expect(page.locator('#errBox')).toBeHidden();
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    for (let s = 1; s <= 5; s++) {
      await expect(page.locator('#demoBadge')).toContainText(`${s} / 5`);
      await page.locator('#demoNextBtn').click();
    }
    await expect(page.locator('#demoCard')).toBeHidden();

    // Bilingual switch & dark theme
    const titleBefore = await page.locator('h1').textContent();
    await page.locator('#langBtn').click();
    await expect(page.locator('h1')).not.toHaveText(titleBefore || '');
    const themeBefore = await page.locator('html').getAttribute('data-theme');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', themeBefore === 'dark' ? 'light' : 'dark');

    expect(errors).toEqual([]);
  });

  test('mobile: no horizontal overflow and drawer toggles cleanly', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 375, height: 667 });
    await clearStorageOnce(page);
    const errors = attachErrors(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#turtleScene canvas')).toBeVisible({ timeout: 20000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);

    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#controlPanel')).toHaveClass(/is-open/);
    expect(errors).toEqual([]);
  });
});
