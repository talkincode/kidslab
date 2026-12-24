import { test, expect } from '@playwright/test';

const URL = '/courseware/lantern-lane/';

async function clearStorageOnce(page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__kidslab_e2e_cleared__')) {
      localStorage.clear();
      sessionStorage.setItem('__kidslab_e2e_cleared__', '1');
    }
  });
}

function attachErrors(page) {
  const errors = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!/favicon|BGM|audio/i.test(txt)) errors.push(`console.error: ${txt}`);
    }
  });
  return errors;
}

test.describe('Lantern Lane 3D (lantern-lane)', () => {
  test('desktop: 5 stages, order validation, sandbox, 5-step guided demo, lang & theme', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await clearStorageOnce(page);
    const errors = attachErrors(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#scene canvas')).toBeVisible({ timeout: 25000 });
    await expect(page).toHaveTitle(/灯笼街|Lantern Lane/);

    // Stage 1 (Street): default order 10 -> short, increment to 11 -> exact
    await expect(page.locator('#orderValue')).toHaveText('10');
    await page.locator('#placeBtn').click();
    await expect(page.locator('#feedbackBox')).toHaveAttribute('data-tone', 'short');

    await page.locator('#plusBtn').click();
    await expect(page.locator('#orderValue')).toHaveText('11');
    await page.locator('#placeBtn').click();
    await expect(page.locator('#feedbackBox')).toHaveAttribute('data-tone', 'exact');
    await expect(page.locator('#progressPill')).toContainText('1 / 5');

    // Stage 2 (Bridge): default 5 -> extra, decrement to 4 -> exact
    await page.locator('.stage-tab[data-stage="bridge"]').click();
    await expect(page.locator('#orderValue')).toHaveText('5');
    await page.locator('#minusBtn').click();
    await page.locator('#placeBtn').click();
    await expect(page.locator('#feedbackBox')).toHaveAttribute('data-tone', 'exact');
    await expect(page.locator('#progressPill')).toContainText('2 / 5');

    // Stage 3 (Lake): 6 lanterns
    await page.locator('.stage-tab[data-stage="lake"]').click();
    await page.locator('#minusBtn').click();
    await page.locator('#placeBtn').click();
    await expect(page.locator('#feedbackBox')).toHaveAttribute('data-tone', 'exact');

    // Stage 4 (Saw): 4 cuts
    await page.locator('.stage-tab[data-stage="saw"]').click();
    await page.locator('#minusBtn').click();
    await page.locator('#placeBtn').click();
    await expect(page.locator('#feedbackBox')).toHaveAttribute('data-tone', 'exact');

    // Stage 5 (Stairs): 5 floors
    await page.locator('.stage-tab[data-stage="stairs"]').click();
    await page.locator('#minusBtn').click();
    await page.locator('#placeBtn').click();
    await expect(page.locator('#feedbackBox')).toHaveAttribute('data-tone', 'exact');
    await expect(page.locator('#progressPill')).toContainText('5 / 5');

    // Sandbox: switch rule to ring & place
    await page.locator('.stage-tab[data-stage="sandbox"]').click();
    await expect(page.locator('#sandboxBox')).toBeVisible();
    await page.locator('.rule-pill[data-rule="ring"]').click();
    await page.locator('#placeBtn').click();
    await expect(page.locator('#feedbackBox')).toHaveAttribute('data-tone', 'exact');

    // 5-step Guided Demo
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

    // Language & Theme toggles (toggle from whatever initial preference is active)
    const initialLang = await page.locator('html').getAttribute('lang');
    await page.locator('#langBtn').click();
    if (initialLang && initialLang.startsWith('en')) {
      await expect(page).toHaveTitle(/灯笼街/);
    } else {
      await expect(page).toHaveTitle(/Lantern Lane/);
    }
    const initialTheme = await page.locator('html').getAttribute('data-theme');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', initialTheme === 'dark' ? 'light' : 'dark');

    expect(errors).toEqual([]);
  });

  test('mobile: drawer opens cleanly and auto-closes when starting Guided Demo', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 390, height: 844 });
    await clearStorageOnce(page);
    const errors = attachErrors(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#scene canvas')).toBeVisible({ timeout: 25000 });
    await expect(page).toHaveTitle(/灯笼街|Lantern Lane/);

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
