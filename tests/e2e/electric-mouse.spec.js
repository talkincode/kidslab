import { test, expect } from '@playwright/test';

const URL = '/courseware/electric-mouse/index.html';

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
    if (!sessionStorage.getItem('__em_cleared')) {
      localStorage.clear();
      sessionStorage.setItem('__em_cleared', '1');
    }
  });
}

test.describe('electric-mouse 3D circuit lab', () => {
  test('desktop: closed loop, conductors vs insulators, series vs parallel, short fuse, i18n/theme/views, and 5-step guided demo', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await clearStorageOnce(page);
    const errors = attachErrorCollector(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#circuitScene canvas')).toBeVisible({ timeout: 20000 });

    // 1. Default copper key loop is active
    await expect(page.locator('#hudStatus')).toHaveText('回路导通');
    await expect(page.locator('#hudCurrent')).toContainText('0.28 A');

    // Open knife switch -> 0.00 A
    await page.locator('#switchBtn').click();
    await expect(page.locator('#hudCurrent')).toHaveText('0.00 A');
    await expect(page.locator('#hudStatus')).toContainText('断路');
    await page.locator('#switchBtn').click();
    await expect(page.locator('#hudStatus')).toHaveText('回路导通');

    // 2. Conductors vs insulators & conductivity log
    await page.locator('[data-material="copper"]').click();
    await page.locator('[data-material="rubber"]').click();
    await expect(page.locator('#hudStatus')).toContainText('绝缘体');
    await expect(page.locator('#hudCurrent')).toHaveText('0.00 A');

    await page.locator('[data-material="graphite"]').click();
    await expect(page.locator('#hudStatus')).toHaveText('回路导通');
    await expect(page.locator('#readoutBulbA')).toContainText('柔和微亮');
    await expect(page.locator('#materialLogList .log-item')).toHaveCount(3);

    // 3. Series mode: unscrewing Bulb A extinguishes Bulb B
    await page.locator('[data-mode="series"]').click();
    await expect(page.locator('#readoutBulbB')).toContainText('1.5 V');
    await page.locator('#bulbABtn').click();
    await expect(page.locator('#hudCurrent')).toHaveText('0.00 A');
    await expect(page.locator('#readoutBulbB')).toContainText('熄灭');

    // 4. Parallel mode: unscrewing Bulb A keeps Bulb B bright!
    await page.locator('[data-mode="parallel"]').click();
    await expect(page.locator('#readoutBulbB')).toContainText('2.9 V');
    await expect(page.locator('#readoutBulbB')).toContainText('明亮');

    // Re-screw Bulb A and check trunk current rises
    await page.locator('#bulbABtn').click();
    await expect(page.locator('#hudCurrent')).toContainText('0.55 A');

    // 5. Short-circuit triggers fuse blow & Replace Fuse restores circuit
    await page.locator('#shortBtn').click();
    await expect(page.locator('#fuseBadge')).toHaveText('已熔断');
    await expect(page.locator('#hudCurrent')).toHaveText('0.00 A');
    await expect(page.locator('#replaceFuseBtn')).toBeEnabled();
    await page.locator('#replaceFuseBtn').click();
    await expect(page.locator('#fuseBadge')).toHaveText('完好');
    await expect(page.locator('#hudStatus')).toHaveText('回路导通');

    // 6. Theme, language, and view presets
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#langBtn').click();
    await expect(page.locator('#appTitle')).toHaveText('Electric Mouse Lab');
    await page.locator('[data-view="mouse"]').click();
    await expect(page.locator('[data-view="mouse"]')).toHaveClass(/is-active/);
    await page.locator('#langBtn').click();
    await page.locator('#themeBtn').click();

    // 7. 5-step guided demo: stepping, no log pollution, clean exit restore
    await page.locator('#clearLogBtn').click();
    await expect(page.locator('#materialLogList .log-item')).toHaveCount(0);

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('2 / 5');
    await expect(page.locator('#hudStatus')).toContainText('绝缘体');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('3 / 5');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('4 / 5');
    await expect(page.locator('#readoutBulbB')).toContainText('明亮');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('5 / 5');
    await expect(page.locator('#fuseBadge')).toHaveText('已熔断');

    // Exit restores pre-demo parallel intact state & empty log
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('[data-mode="parallel"]')).toHaveClass(/is-active/);
    await expect(page.locator('#fuseBadge')).toHaveText('完好');
    await expect(page.locator('#materialLogList .log-item')).toHaveCount(0);

    // 8. Smooth user handover during demo
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('[data-batteries="3"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudVoltage')).toHaveText('4.5 V');

    expect(errors).toEqual([]);
  });

  test('mobile: drawer opens/closes and auto-collapses when guided demo starts', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 390, height: 844 });
    await clearStorageOnce(page);
    const errors = attachErrorCollector(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#circuitScene canvas')).toBeVisible({ timeout: 20000 });

    await expect(page.locator('#panelToggleBtn')).toBeVisible();
    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#controlPanel')).toHaveClass(/is-open/);

    await page.locator('#demoBtn').click();
    await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    expect(errors).toEqual([]);
  });
});
