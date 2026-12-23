import { test, expect } from '@playwright/test';

const URL = '/courseware/cloud-factory/';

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

test.describe('cloud-factory 3D meteorology lab', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__cf_init')) {
        sessionStorage.setItem('__cf_init', '1');
        localStorage.clear();
        localStorage.setItem('kidslab.lang', 'zh');
        localStorage.setItem('kidslab.theme', 'light');
      }
    });
  });

  test('loads cleanly, responds to weather presets, condensation nuclei toggle, views, theme & bilingual switch', async ({ page, isMobile }) => {
    const errors = watchErrors(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#cloudScene')).toBeVisible();
    await expect(page.locator('#nogl')).toBeHidden();
    await expect(page.locator('#hudCloud')).toContainText('淡积云');

    if (isMobile) {
      await page.locator('#panelToggleBtn').click();
      await expect(page.locator('#panel')).toHaveClass(/is-open/);
    }

    // Switch to thunderstorm preset -> cumulonimbus + hail/rain
    await page.locator('[data-preset="thunderstorm"]').click();
    await expect(page.locator('#hudCloud')).toContainText('积雨云');
    await expect(page.locator('#hudPrecip')).toContainText('冰雹');

    // Toggle condensation nuclei OFF -> clear sky suppressed
    await page.locator('#nucleiBtn').click();
    await expect(page.locator('#nucleiBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#hudCloud')).toContainText('晴空无云');
    await expect(page.locator('#hudPrecip')).toContainText('无降水');

    // Toggle nuclei back ON -> clouds return
    await page.locator('#nucleiBtn').click();
    await expect(page.locator('#nucleiBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#hudCloud')).toContainText('积雨云');

    // Switch to snow preset -> 0°C freezing level & snow
    await page.locator('[data-preset="snowMountain"]').click();
    await expect(page.locator('#hudPrecip')).toContainText('雪');
    await expect(page.locator('#hudFreeze')).toHaveText('0.0 km');

    // Save snapshot & verify log persistence across reload
    await page.locator('#recordBtn').click();
    await expect(page.locator('#logCount')).toHaveText('1');
    await page.reload({ waitUntil: 'domcontentloaded' });
    if (isMobile) await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#logCount')).toHaveText('1');

    // Camera view buttons
    if (isMobile) await page.locator('#panelToggleBtn').click();
    await page.locator('[data-view="mountain"]').click();
    await expect(page.locator('[data-view="mountain"]')).toHaveClass(/is-active/);

    // Bilingual switch & dark theme toggle
    await page.locator('#langBtn').click();
    await expect(page.locator('#demoBtnLabel')).toHaveText('Guided Demo');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    expect(errors).toEqual([]);
  });

  test('5-step guided demo steps through meteorology states, supports handover, and restores cleanly on exit', async ({ page, isMobile }) => {
    const errors = watchErrors(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });

    // Customize a non-default preset before starting demo
    if (isMobile) await page.locator('#panelToggleBtn').click();
    await page.locator('[data-preset="highCirrus"]').click();
    await expect(page.locator('#hudCloud')).toContainText('卷云');

    // Start guided demo
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');

    // On mobile, starting demo auto-collapses the control drawer
    if (isMobile) {
      await expect(page.locator('#panel')).not.toHaveClass(/is-open/);
    } else {
      // On desktop, demo card does not overlap right panel
      const cardBox = await page.locator('#demoCard').boundingBox();
      const panelBox = await page.locator('#panel').boundingBox();
      expect(cardBox).not.toBeNull();
      expect(panelBox).not.toBeNull();
      expect(cardBox.x + cardBox.width).toBeLessThanOrEqual(panelBox.x + 2);
    }

    // Step 2: Condensation nuclei OFF
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
    await expect(page.locator('#demoStatus')).toContainText('暂停');
    await expect(page.locator('#hudCloud')).toContainText('晴空无云');

    // Step 3: Mountain lift
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 5');
    await expect(page.locator('[data-view="mountain"]')).toHaveClass(/is-active/);

    // Step 4: Cumulonimbus storm
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 4 / 5');
    await expect(page.locator('#hudCloud')).toContainText('积雨云');

    // Exit demo -> restores pre-demo highCirrus without polluting logs
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudCloud')).toContainText('卷云');
    await expect(page.locator('#logCount')).toHaveText('0');

    // Re-enter demo and test user handover (clicking camera view keeps current state & exits demo)
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#demoNextBtn').click(); // Step 2 (no nuclei -> clear sky)
    await expect(page.locator('#hudCloud')).toContainText('晴空无云');
    await page.locator('[data-view="coast"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudCloud')).toContainText('晴空无云');

    expect(errors).toEqual([]);
  });
});
