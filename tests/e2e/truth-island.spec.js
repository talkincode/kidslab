import { test, expect } from '@playwright/test';

const URL_PATH = '/courseware/truth-island/index.html';

function trackErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  return errors;
}

test.describe('truth-island 3D logic lab', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__truth_island_test_init')) {
        localStorage.clear();
        localStorage.setItem('kidslab.lang', 'zh');
        localStorage.setItem('kidslab.theme', 'light');
        sessionStorage.setItem('__truth_island_test_init', '1');
      }
    });
  });

  test('solves all 4 cases, explores truth table, sandbox & 5-step guided demo', async ({ page, isMobile }) => {
    test.setTimeout(90000);
    const errors = trackErrors(page);

    await page.goto(URL_PATH, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/真话岛/);
    await expect(page.locator('#scene canvas')).toBeVisible();
    await expect(page.locator('#bubbleLayer .speech-bubble')).toHaveCount(2);

    if (isMobile) {
      await page.locator('#panelToggleBtn').click();
      await expect(page.locator('#panel')).toHaveClass(/is-open/);
    }

    // Case 1: Wrong hypothesis -> contradiction detected
    await page.locator('[data-assign-id="mia"][data-assign-tribe="liar"]').click();
    await page.locator('[data-assign-id="noah"][data-assign-tribe="truth"]').click();
    await expect(page.locator('#hudLogic')).toContainText('矛盾');

    // Open Truth Table and click valid row (Mia=truth, Noah=liar -> index 1)
    await page.locator('#ttToggleBtn').click();
    await expect(page.locator('.tt-table tbody tr')).toHaveCount(4);
    await page.locator('[data-tt-row="1"]').click();
    await expect(page.locator('#hudLogic')).toContainText('完全自洽');
    await expect(page.locator('#hudProgress')).toHaveText('1 / 4');

    // Case 2: Trio Council (Mia=liar, Noah=truth, Leo=truth)
    await page.locator('[data-case-tab="1"]').click();
    await expect(page.locator('#bubbleLayer .speech-bubble')).toHaveCount(3);
    await page.locator('[data-assign-id="mia"][data-assign-tribe="liar"]').click();
    await page.locator('[data-assign-id="noah"][data-assign-tribe="truth"]').click();
    await page.locator('[data-assign-id="leo"][data-assign-tribe="truth"]').click();
    await expect(page.locator('#hudLogic')).toContainText('完全自洽');
    await expect(page.locator('#hudProgress')).toHaveText('2 / 4');

    // Case 3: Moon Gate (OR + NOT) -> Right fails, Left succeeds
    await page.locator('[data-case-tab="2"]').click();
    await page.locator('[data-road="right"]').click();
    await expect(page.locator('#statusToast')).toHaveClass(/is-warn/);
    await page.locator('[data-road="left"]').click();
    await expect(page.locator('#hudLogic')).toContainText('完全自洽');
    await expect(page.locator('#hudProgress')).toHaveText('3 / 4');

    // Case 4: Two Guards -> ask legendary nested question, then walk Left
    await page.locator('[data-case-tab="3"]').click();
    await page.locator('[data-guard-q="2"]').click();
    await expect(page.locator('[data-guard-road="left"]')).toBeVisible();
    await page.locator('[data-guard-road="left"]').click();
    await expect(page.locator('#hudLogic')).toContainText('完全自洽');
    await expect(page.locator('#hudProgress')).toHaveText('4 / 4');

    // Sandbox: switch to Paradox (self_liar)
    await page.locator('[data-case-tab="sandbox"]').click();
    await page.locator('[data-sb-tpl="0"]').selectOption('self_liar');
    await expect(page.locator('#sandboxVerdict')).toContainText('悖论');

    // Guided Demo 5 steps (auto-closes mobile drawer if open)
    await page.locator('#demoBtn').click();
    if (isMobile) {
      await expect(page.locator('#panel')).not.toHaveClass(/is-open/);
    }
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('3 / 5');
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    // Language & Theme toggles
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Truth Island/);
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    expect(errors).toEqual([]);
  });

  test('guided demo does not pollute localStorage progress', async ({ page }) => {
    const errors = trackErrors(page);

    await page.goto(URL_PATH, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/真话岛/);

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('3 / 5');
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    const saved = await page.evaluate(() => localStorage.getItem('kidslab.truth-island.v2'));
    expect(saved).toBeNull();
    expect(errors).toEqual([]);
  });
});
