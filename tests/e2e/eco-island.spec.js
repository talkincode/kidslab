import { test, expect } from '@playwright/test';

const URL = '/courseware/eco-island/';

function watchErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push('console: ' + msg.text());
  });
  page.on('pageerror', (err) => {
    errors.push('pageerror: ' + err.message);
  });
  return errors;
}

test.describe('eco-island 3D food-web lab', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__ei_init')) {
        sessionStorage.setItem('__ei_init', '1');
        localStorage.clear();
        localStorage.setItem('kidslab.lang', 'zh');
        localStorage.setItem('kidslab.theme', 'light');
      }
    });
  });

  test('loads cleanly, steps population curves, supports interventions, presets, views, logs & bilingual/theme switch', async ({ page, isMobile }) => {
    const errors = watchErrors(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#ecoScene')).toBeVisible();
    await expect(page.locator('#nogl')).toBeHidden();
    await expect(page.locator('#hudStatus')).toBeVisible();

    if (isMobile) {
      await page.locator('#panelToggleBtn').click();
      await expect(page.locator('#panel')).toHaveClass(/is-open/);
    }

    // Pause and manually step +1 month twice -> tick advances and SVG polyline updates
    await page.locator('#playBtn').click();
    const tickBefore = Number(await page.locator('#tickVal').textContent());
    const curveBefore = await page.locator('#curveGrass').getAttribute('points');
    await page.locator('#stepBtn').click();
    await page.locator('#stepBtn').click();
    const tickAfter = Number(await page.locator('#tickVal').textContent());
    const curveAfter = await page.locator('#curveGrass').getAttribute('points');
    expect(tickAfter).toBe(tickBefore + 2);
    expect(curveAfter).not.toBe(curveBefore);

    // Switch to No Foxes preset -> foxes become 0
    await page.locator('[data-preset="noFox"]').click();
    await expect(page.locator('#hudFox')).toHaveText('0');

    // Add foxes via species intervention button -> foxes increase to 2
    await page.locator('[data-species="fox"][data-delta="2"]').click();
    await expect(page.locator('#hudFox')).toHaveText('2');

    // Switch to Drought preset -> rainfall drops to 25%
    await page.locator('[data-preset="drought"]').click();
    await expect(page.locator('#rainVal')).toHaveText('25%');

    // Save snapshot and verify persistence across reload
    await page.locator('#recordBtn').click();
    await expect(page.locator('#logCount')).toHaveText('1');
    await page.reload({ waitUntil: 'domcontentloaded' });
    if (isMobile) await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#logCount')).toHaveText('1');

    // Camera view button
    if (isMobile) await page.locator('#panelToggleBtn').click();
    await page.locator('[data-view="bay"]').click();
    await expect(page.locator('[data-view="bay"]')).toHaveClass(/is-active/);

    // Bilingual switch & dark theme toggle
    await page.locator('#langBtn').click();
    await expect(page.locator('#demoBtnLabel')).toHaveText('Guided Demo');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    expect(errors).toEqual([]);
  });

  test('5-step guided demo steps through ecological lessons, supports handover, and restores cleanly on exit', async ({ page, isMobile }) => {
    const errors = watchErrors(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });

    // Customize non-default state (drought) before starting demo
    if (isMobile) await page.locator('#panelToggleBtn').click();
    await page.locator('[data-preset="drought"]').click();
    await expect(page.locator('#rainVal')).toHaveText('25%');

    // Start guided demo
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');

    if (isMobile) {
      await expect(page.locator('#panel')).not.toHaveClass(/is-open/);
    } else {
      const cardBox = await page.locator('#demoCard').boundingBox();
      const panelBox = await page.locator('#panel').boundingBox();
      expect(cardBox).not.toBeNull();
      expect(panelBox).not.toBeNull();
      expect(cardBox.x + cardBox.width).toBeLessThanOrEqual(panelBox.x + 2);
    }

    // Step 2: Boosted sunlight & rainfall (135%), meadow close-up
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
    await expect(page.locator('#demoStatus')).toContainText('暂停');
    await expect(page.locator('[data-view="meadow"]')).toHaveClass(/is-active/);

    // Step 3: 4x oscillations, bay view
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 5');
    await expect(page.locator('[data-view="bay"]')).toHaveClass(/is-active/);

    // Step 4: Remove foxes -> fox count 0
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 4 / 5');
    await expect(page.locator('#hudFox')).toHaveText('0');

    // Exit demo -> restores pre-demo drought (25% rain) without polluting logs
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#rainVal')).toHaveText('25%');
    await expect(page.locator('#logCount')).toHaveText('0');

    // Re-enter demo and test user handover (clicking camera view keeps demo state & exits demo)
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#demoNextBtn').click(); // Step 2 (135% rain)
    await page.locator('[data-view="section"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#rainVal')).toHaveText('135%');

    expect(errors).toEqual([]);
  });
});
