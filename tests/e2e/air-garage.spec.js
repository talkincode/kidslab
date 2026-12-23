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

test.describe('air-garage 3D pressure & thermal workshop', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('kidslab.e2e.air-garage.inited')) {
        localStorage.clear();
        localStorage.setItem('kidslab.lang', 'zh');
        localStorage.setItem('kidslab.theme', 'light');
        sessionStorage.setItem('kidslab.e2e.air-garage.inited', '1');
      }
    });
  });

  test('loads 3D scene cleanly and tests piston, tire pump, thermal expansion, particle toggle, theme & language', async ({ page }) => {
    test.setTimeout(60_000);
    const errors = trackErrors(page);
    await page.goto('/courseware/air-garage/');

    await expect(page.locator('#airScene')).toBeVisible();
    await expect(page.locator('#nogl')).toBeHidden();
    await expect(page.locator('#hudPressure')).toContainText('101.3 kPa');

    const drawerBtn = page.locator('#panelToggleBtn');
    const isMobile = await drawerBtn.isVisible();
    if (isMobile) await drawerBtn.click();

    // 1. Piston Rig: sealed compression raises pressure -> open vent drops back to 101.3 kPa
    await page.locator('#pistonSlider').fill('40');
    await page.locator('#pistonSlider').dispatchEvent('input');
    await expect(page.locator('#hudPressure')).toContainText('253.2 kPa');
    await expect(page.locator('#hudStatus')).toContainText('压缩升压中');

    // Open vent -> air escapes, pressure returns to 101.3 kPa
    await page.locator('#ventBtn').click();
    await expect(page.locator('#hudPressure')).toContainText('101.3 kPa');
    await expect(page.locator('#hudStatus')).toContainText('放气无弹力');

    // Plug port again and release piston to rebound back to 100%
    await page.locator('#sealBtn').click();
    await expect(page.locator('#hudPressure')).toContainText('253.2 kPa');
    await page.locator('#reboundBtn').click();
    await expect(page.locator('#hudPressure')).toContainText('101.3 kPa');

    // 2. Tire Pump Station: pumping raises pressure & fullness; venting reduces it
    await page.locator('[data-rig="tire"]').click();
    await expect(page.locator('#ctrlTire')).toBeVisible();
    const initialPressureText = await page.locator('#hudPressure').textContent();
    await page.locator('#pumpBtn').click();
    await page.locator('#pumpBtn').click();
    await page.locator('#pumpBtn').click();
    await page.locator('#pumpBtn').click();
    await expect(page.locator('#hudPressure')).not.toHaveText(initialPressureText);
    await expect(page.locator('#hudStatus')).toContainText('最佳骑行胎压');

    await page.locator('#tireVentBtn').click();
    await expect(page.locator('#tirePumpVal')).toContainText('3');

    // 3. Thermal Expansion Rig: hot water inflates balloon, ice water shrinks it
    await page.locator('[data-rig="thermal"]').click();
    await expect(page.locator('#ctrlThermal')).toBeVisible();
    await page.locator('[data-bath="hot"]').click();
    await expect(page.locator('#hudStatus')).toContainText('受热膨胀');
    await expect(page.locator('#balloonVolVal')).toContainText('1.68×');

    await page.locator('[data-bath="ice"]').click();
    await expect(page.locator('#hudStatus')).toContainText('遇冷收缩');
    await expect(page.locator('#balloonVolVal')).toContainText('0.76×');

    // Toggle Particle X-Ray OFF and ON
    await page.locator('#toggleParticles').uncheck();
    await expect(page.locator('#toggleParticles')).not.toBeChecked();
    await page.locator('#toggleParticles').check();
    await expect(page.locator('#toggleParticles')).toBeChecked();

    // Save experiment log and verify persistence across reload
    await page.locator('#saveLogBtn').click();
    await expect(page.locator('#logCount')).toHaveText('1');

    // Camera preset, theme, and bilingual language switch
    if (isMobile) await drawerBtn.click();
    await page.locator('[data-view="gauge"]').click();
    await expect(page.locator('[data-view="gauge"]')).toHaveClass(/is-active/);

    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#hudStatus')).toContainText('Cold Contraction');

    await page.reload();
    await expect(page.locator('#logCount')).toHaveText('1');

    expect(errors).toEqual([]);
  });

  test('5-step guided demo steps, non-overlap, handover, and clean restore', async ({ page }) => {
    test.setTimeout(60_000);
    const errors = trackErrors(page);
    await page.goto('/courseware/air-garage/');

    const drawerBtn = page.locator('#panelToggleBtn');
    const isMobile = await drawerBtn.isVisible();

    // Set a known pre-demo state: Thermal rig at ice bath (0°C)
    if (isMobile) await drawerBtn.click();
    await page.locator('[data-rig="thermal"]').click();
    await page.locator('[data-bath="ice"]').click();
    await expect(page.locator('#hudStatus')).toContainText('遇冷收缩');

    // Start guided demo
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');
    await expect(page.locator('#hudPressure')).toContainText('101.3 kPa');

    if (isMobile) {
      await expect(page.locator('#panel')).not.toHaveClass(/is-open/);
    } else {
      const cardBox = await page.locator('#demoCard').boundingBox();
      const panelBox = await page.locator('#panel').boundingBox();
      expect(cardBox).not.toBeNull();
      expect(panelBox).not.toBeNull();
      expect(cardBox.x + cardBox.width).toBeLessThanOrEqual(panelBox.x + 2);
    }

    // Step 2: Sealed piston compressed to 40%
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
    await expect(page.locator('#demoStatus')).toContainText('暂停');
    await expect(page.locator('#hudPressure')).toContainText('253.2 kPa');

    // Step 3: Open vent comparison -> drops to 101.3 kPa
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 5');
    await expect(page.locator('#hudPressure')).toContainText('101.3 kPa');

    // Step 4: Tire pump station (8 strokes)
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 4 / 5');
    await expect(page.locator('#hudStatus')).toContainText('最佳骑行胎压');

    // Step 5: Thermal hot bath (85°C)
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 5 / 5');
    await expect(page.locator('#hudStatus')).toContainText('受热膨胀');

    // Exit demo -> restores pre-demo ice bath cleanly without polluting logs
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudStatus')).toContainText('遇冷收缩');
    await expect(page.locator('#logCount')).toHaveText('0');

    // Re-enter demo and verify smooth user handover via camera preset click
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#demoNextBtn').click(); // Step 2 (253.2 kPa)
    await expect(page.locator('#hudPressure')).toContainText('253.2 kPa');
    await page.locator('[data-view="overview"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudPressure')).toContainText('253.2 kPa');

    expect(errors).toEqual([]);
  });
});
