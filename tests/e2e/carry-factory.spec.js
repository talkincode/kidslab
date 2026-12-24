import { test, expect } from '@playwright/test';

const URL = '/courseware/carry-factory/index.html';

async function clearStorageOnce(page) {
  await page.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('__carry_factory_e2e_cleared')) {
        localStorage.clear();
        sessionStorage.setItem('__carry_factory_e2e_cleared', '1');
      }
    } catch { /* ignore */ }
  });
}

function attachErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push('console: ' + msg.text());
  });
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
  page.on('requestfailed', (req) => errors.push('requestfailed: ' + req.url()));
  return errors;
}

test.describe('Carry-Over Factory 3D Base-10 Workshop', () => {
  test('desktop: 3D workshop renders, carrying, chain-carry, borrowing, sandbox, demo & i18n all work', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await clearStorageOnce(page);
    const errors = attachErrors(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#scene canvas')).toBeVisible({ timeout: 20000 });
    await expect(page).toHaveTitle(/进位工厂|Carry-Over Factory/);

    // Order 1: 47 + 38 = 85
    await expect(page.locator('#hudValue')).toHaveText('47');
    await page.locator('#primaryBtn').click(); // load +38 -> 85 total, ones=15
    await expect(page.locator('#hudValue')).toHaveText('85');
    await page.locator('.act-btn--carry[data-idx="3"]').click(); // pack 10 ones -> 1 ten
    await page.locator('#primaryBtn').click(); // approve order
    await expect(page.locator('#feedbackBox')).toHaveClass(/is-ok/);

    // Order 6: 302 - 178 = 124 (borrow across zero)
    await page.locator('.order-pill[data-order="5"]').click();
    await expect(page.locator('#hudValue')).toHaveText('302');
    await page.locator('#primaryBtn').click(); // hang demand -178
    await page.locator('.act-btn--borrow[data-idx="1"]').click(); // split 1 hundred -> 10 tens
    await page.locator('.act-btn--borrow[data-idx="2"]').click(); // split 1 ten -> 10 ones
    await page.locator('#primaryBtn').click(); // ship order
    await expect(page.locator('#hudValue')).toHaveText('124');
    await expect(page.locator('#feedbackBox')).toHaveClass(/is-ok/);

    // Sandbox: free blocks & custom equation
    await page.locator('#tabSandbox').click();
    await expect(page.locator('#sandboxSection')).toBeVisible();
    await expect(page.locator('#hudValue')).toHaveText('128');
    await page.locator('.mini-btn[data-place="3"][data-delta="1"]').click();
    await page.locator('.mini-btn[data-place="3"][data-delta="1"]').click();
    await expect(page.locator('#hudValue')).toHaveText('130');
    await page.locator('.act-btn--carry[data-idx="3"]').click();
    await expect(page.locator('#hudValue')).toHaveText('130');

    // Guided Demo: 5 steps, manual navigation, clean restore
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('2 / 5');
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudValue')).toHaveText('130');

    // Bilingual & theme toggle
    const titleBefore = await page.title();
    await page.locator('#langBtn').click();
    await expect(page).not.toHaveTitle(titleBefore);

    const themeBefore = await page.locator('html').getAttribute('data-theme');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', themeBefore === 'dark' ? 'light' : 'dark');

    expect(errors).toEqual([]);
  });

  test('mobile: zero horizontal overflow, drawer opens, and guided demo auto-closes drawer', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 375, height: 667 });
    await clearStorageOnce(page);
    const errors = attachErrors(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#scene canvas')).toBeVisible({ timeout: 20000 });

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);

    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#sidePanel')).toHaveClass(/is-open/);

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#sidePanel')).not.toHaveClass(/is-open/);

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    expect(errors).toEqual([]);
  });
});
