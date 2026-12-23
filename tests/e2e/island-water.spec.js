import { test, expect } from '@playwright/test';

function trackErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('requestfailed', (req) => {
    errors.push(`requestfailed: ${req.url()} (${req.failure()?.errorText || 'failed'})`);
  });
  return errors;
}

test.describe('island-water 3D purification lab', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('kidslab.e2e.inited')) {
        localStorage.clear();
        localStorage.setItem('kidslab.lang', 'zh');
        localStorage.setItem('kidslab.theme', 'light');
        sessionStorage.setItem('kidslab.e2e.inited', '1');
      }
    });
  });

  test('loads 3D scene cleanly and tests water sources, stations, micro X-ray, theme & language', async ({ page }) => {
    test.setTimeout(60_000);
    const errors = trackErrors(page);
    await page.goto('/courseware/island-water/');

    await expect(page.locator('#waterScene')).toBeVisible();
    await expect(page.locator('#nogl')).toBeHidden();
    await expect(page.locator('#hudVerdict')).toContainText('安全直饮');

    // Open mobile drawer if on narrow viewport
    const drawerBtn = page.locator('#panelToggleBtn');
    const isMobile = await drawerBtn.isVisible();
    if (isMobile) await drawerBtn.click();

    // 1. Switch to Clear Seawater, turn off Distillation -> crystal clear yet still salty!
    await page.locator('[data-source="sea"]').click();
    await page.locator('#toggleDistill').uncheck();
    await expect(page.locator('#hudVerdict')).toContainText('清澈但仍咸');
    await expect(page.locator('#hudSalt')).toContainText('35,000');

    // Enable Micro X-Ray view
    await page.locator('#toggleMicro').check();
    await expect(page.locator('#toggleMicro')).toBeChecked();

    // Turn Distillation back ON -> becomes safely drinkable with ~0 ppm salt
    await page.locator('#toggleDistill').check();
    await expect(page.locator('#hudVerdict')).toContainText('安全直饮');
    await expect(page.locator('#hudSalt')).toContainText('8 ppm');

    // 2. Switch to Muddy River, turn off Distillation -> still drinkable via sediment + carbon filter
    await page.locator('[data-source="river"]').click();
    await page.locator('#toggleDistill').uncheck();
    await expect(page.locator('#hudVerdict')).toContainText('安全直饮');

    // Turn off Carbon -> clear but has odor
    await page.locator('#toggleCarbon').uncheck();
    await expect(page.locator('#hudVerdict')).toContainText('清澈但有异味');
    await page.locator('#toggleCarbon').check();

    // 3. Save experiment log and verify persistence across reload
    await page.locator('#saveLogBtn').click();
    await expect(page.locator('#logCount')).toHaveText('1');

    // 4. Switch camera view, theme, and language
    if (isMobile) await drawerBtn.click();
    await page.locator('[data-view="distill"]').click();
    await expect(page.locator('[data-view="distill"]')).toHaveClass(/is-active/);

    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#hudVerdict')).toContainText('Safe to Drink');

    // Verify log survived reload
    await page.reload();
    await expect(page.locator('#logCount')).toHaveText('1');

    expect(errors).toEqual([]);
  });

  test('5-step guided demo steps, non-overlap, handover, and clean restore', async ({ page }) => {
    test.setTimeout(60_000);
    const errors = trackErrors(page);
    await page.goto('/courseware/island-water/');

    const drawerBtn = page.locator('#panelToggleBtn');
    const isMobile = await drawerBtn.isVisible();

    // Set a known pre-demo state: Clear Seawater with distillation OFF (clear_but_salty)
    if (isMobile) await drawerBtn.click();
    await page.locator('[data-source="sea"]').click();
    await page.locator('#toggleDistill').uncheck();
    await expect(page.locator('#hudVerdict')).toContainText('清澈但仍咸');

    // Start guided demo
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');
    await expect(page.locator('#hudVerdict')).toContainText('未处理原水');

    if (isMobile) {
      // Mobile drawer should auto-collapse when demo starts
      await expect(page.locator('#panel')).not.toHaveClass(/is-open/);
    } else {
      // Desktop: demoCard must not overlap right panel
      const cardBox = await page.locator('#demoCard').boundingBox();
      const panelBox = await page.locator('#panel').boundingBox();
      expect(cardBox).not.toBeNull();
      expect(panelBox).not.toBeNull();
      expect(cardBox.x + cardBox.width).toBeLessThanOrEqual(panelBox.x + 2);
    }

    // Step 2: Sedimentation ON -> still turbid & salty
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
    await expect(page.locator('#demoStatus')).toContainText('暂停');
    await expect(page.locator('#hudVerdict')).toContainText('浑浊且含盐');

    // Step 3: Filter + Micro X-Ray -> clear but salty
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 5');
    await expect(page.locator('[data-view="micro"]')).toHaveClass(/is-active/);
    await expect(page.locator('#hudVerdict')).toContainText('清澈但仍咸');

    // Step 4: Distillation ON -> safe to drink!
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 4 / 5');
    await expect(page.locator('[data-view="distill"]')).toHaveClass(/is-active/);
    await expect(page.locator('#hudVerdict')).toContainText('安全直饮');

    // Exit demo -> cleanly restores pre-demo seawater (clear_but_salty) without polluting logs
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudVerdict')).toContainText('清澈但仍咸');
    await expect(page.locator('#logCount')).toHaveText('0');

    // Re-enter demo and verify smooth user handover via camera preset click
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#demoNextBtn').click(); // Step 2 (turbid_and_salty)
    await expect(page.locator('#hudVerdict')).toContainText('浑浊且含盐');
    await page.locator('[data-view="overview"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudVerdict')).toContainText('浑浊且含盐');

    expect(errors).toEqual([]);
  });
});
