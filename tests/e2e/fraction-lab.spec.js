import { test, expect } from '@playwright/test';

const URL = '/courseware/fraction-lab/';

async function clearStorageOnce(page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__kidslab_e2e_cleared')) {
      sessionStorage.setItem('__kidslab_e2e_cleared', '1');
      localStorage.clear();
    }
  });
}

function attachErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('requestfailed', (req) => errors.push(`requestfailed: ${req.url()}`));
  return errors;
}

test.describe('Fraction Pizzeria 3D Workshop', () => {
  test('desktop: 3D scene, explore, simplify, improper, compare, operate, challenge, guided demo, i18n/theme', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await clearStorageOnce(page);
    const errors = attachErrors(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#scene canvas')).toBeVisible({ timeout: 20000 });
    await expect(page).toHaveTitle(/分数披萨店|Fraction Pizzeria/);

    // Initial state: 3/4 = 0.75 · 75%
    await expect(page.locator('#hudFraction')).toHaveText('3/4');
    await expect(page.locator('#hudDecPct')).toContainText('0.75');

    // Preset 4/8 -> simplify to 1/2
    await page.locator('#explorePresets .preset-btn[data-n="4"][data-d="8"]').click();
    await expect(page.locator('#hudFraction')).toHaveText('4/8');
    await page.locator('#simplifyBtn').click();
    await expect(page.locator('#hudFraction')).toHaveText('1/2');

    // Improper fraction preset 7/4 -> mixed number 1 3/4
    await page.locator('#explorePresets .preset-btn[data-n="7"][data-d="4"]').click();
    await expect(page.locator('#hudFraction')).toHaveText('7/4');
    await expect(page.locator('#hudForm')).toContainText('1 3/4');

    // Toggle ceramic glaze style
    await page.locator('#styleToggleBtn').click();
    await expect(page.locator('#styleToggleBtn')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#styleToggleBtn').click();
    await expect(page.locator('#styleToggleBtn')).toHaveAttribute('aria-pressed', 'false');

    // Compare tab: 2/3 < 3/4
    await page.locator('.tab-btn[data-mode="compare"]').click();
    await expect(page.locator('#cmpSignBadge')).toHaveText('<');
    await expect(page.locator('#cmpLcdPill')).toHaveText('LCD = 12');

    // Operate tab: 1/2 + 1/3 = 5/6
    await page.locator('.tab-btn[data-mode="operate"]').click();
    await expect(page.locator('#opEqText')).toContainText('5/6');
    await page.locator('#animateOpBtn').click();

    // Challenge tab: Level 1 starts at 1/4, target 3/4 -> +1, +1 -> Serve
    await page.locator('.tab-btn[data-mode="challenge"]').click();
    await page.locator('#chNumPlusBtn').click();
    await page.locator('#chNumPlusBtn').click();
    await page.locator('#checkChallengeBtn').click();
    await expect(page.locator('#feedbackBox')).toHaveClass(/is-ok/);

    // Guided Demo 5 steps -> exits and restores state
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('2 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('3 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('4 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('5 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    // Language & Theme toggle
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Fraction Pizzeria/);
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    expect(errors).toEqual([]);
  });

  test('mobile: drawer opens cleanly and auto-closes when starting Guided Demo', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 390, height: 844 });
    await clearStorageOnce(page);
    const errors = attachErrors(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#scene canvas')).toBeVisible({ timeout: 20000 });
    await expect(page).toHaveTitle(/分数披萨店|Fraction Pizzeria/);

    // Open mobile drawer
    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#controlPanel')).toHaveClass(/is-open/);

    // Starting demo auto-closes mobile drawer
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    expect(errors).toEqual([]);
  });
});
