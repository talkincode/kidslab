import { test, expect } from '@playwright/test';

const URL = '/courseware/star-sailor/';

async function clearStorageOnce(page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__star_sailor_cleared')) {
      localStorage.clear();
      sessionStorage.setItem('__star_sailor_cleared', '1');
    }
  });
}

function attachErrorCollector(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  return errors;
}

test.describe('Star Sailor 3D celestial navigation lab', () => {
  test('desktop: loads 3D scene, waypoints update Polaris/Crux sextant, seasons, layers, log & 5-step demo', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await clearStorageOnce(page);
    const errors = attachErrorCollector(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#starScene canvas')).toBeVisible({ timeout: 20000 });

    // Default state: 40°N Beijing Lat, Spring 21:00
    await expect(page.locator('#hudLat')).toContainText('40.0°N');
    await expect(page.locator('#hudSextant')).toContainText('40.0°');
    await expect(page.locator('#hudDipper')).toContainText('斗柄东指');

    // Waypoints: Equator 0°, Arctic 85°N, Sydney 34°S (Southern Cross)
    await page.locator('[data-waypoint="equator"]').click();
    await expect(page.locator('#hudLat')).toContainText('0.0°');
    await expect(page.locator('#statPolaris')).toHaveText('0.0°');

    await page.locator('[data-waypoint="arctic"]').click();
    await expect(page.locator('#hudLat')).toContainText('85.0°N');
    await expect(page.locator('#statPolaris')).toHaveText('85.0°');

    await page.locator('[data-waypoint="sydney"]').click();
    await expect(page.locator('#hudLat')).toContainText('34.0°S');
    await expect(page.locator('#guideBadge')).toContainText('南十字');
    await expect(page.locator('#statBearing')).toContainText('正南');

    // Seasons verify Big Dipper handle directions
    await page.locator('[data-season="summer"]').click();
    await expect(page.locator('#hudDipper')).toContainText('斗柄南指');
    await page.locator('[data-season="autumn"]').click();
    await expect(page.locator('#hudDipper')).toContainText('斗柄西指');
    await page.locator('[data-season="winter"]').click();
    await expect(page.locator('#hudDipper')).toContainText('斗柄北指');

    // Visual toggles
    await page.locator('#toggleTrails').check();
    await expect(page.locator('#toggleTrails')).toBeChecked();
    await page.locator('#toggleGrid').check();
    await expect(page.locator('#toggleGrid')).toBeChecked();

    // Sailing log record & clear
    await page.locator('#recordLogBtn').click();
    await expect(page.locator('#logList .log-item')).toHaveCount(1);
    await page.locator('#clearLogBtn').click();
    await expect(page.locator('#logList .log-item')).toHaveCount(0);

    // Camera view preset & bilingual toggle
    await page.locator('[data-view="sextant"]').click();
    await expect(page.locator('[data-view="sextant"]')).toHaveClass(/is-active/);
    await page.locator('#langBtn').click();
    await expect(page.locator('#langBtn')).toHaveText('中文');
    await expect(page.locator('#demoBtn')).toContainText('Guided Demo');
    await page.locator('#langBtn').click();
    await expect(page.locator('#langBtn')).toHaveText('EN');

    // 5-Step Guided Demo: step through, verify no overlap, exit restores pre-demo state cleanly
    await page.locator('[data-waypoint="beijing"]').click();
    await page.locator('[data-season="spring"]').click();
    await page.locator('#toggleTrails').uncheck();
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');

    // Verify demoCard does not overlap controlPanel on desktop
    const [cardBox, panelBox] = await Promise.all([
      page.locator('#demoCard').boundingBox(),
      page.locator('#controlPanel').boundingBox(),
    ]);
    expect(cardBox.x + cardBox.width).toBeLessThanOrEqual(panelBox.x + 2);

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 5');
    await expect(page.locator('#hudLat')).toContainText('34.0°S');

    // Close demo -> restores 40°N & leaves log clean
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudLat')).toContainText('40.0°N');
    await expect(page.locator('#logList .log-item')).toHaveCount(0);

    // Smooth handover when user interacts during demo
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('[data-season="winter"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudDipper')).toContainText('斗柄北指');

    expect(errors).toEqual([]);
  });

  test('mobile: drawer collapsed by default, opens on toggle, guided demo auto-collapses drawer cleanly', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 390, height: 844 });
    await clearStorageOnce(page);
    const errors = attachErrorCollector(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#starScene canvas')).toBeVisible({ timeout: 20000 });

    await expect(page.locator('#panelToggleBtn')).toBeVisible();
    await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);

    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#controlPanel')).toHaveClass(/is-open/);
    await page.locator('[data-waypoint="sydney"]').click();
    await expect(page.locator('#hudLat')).toContainText('34.0°S');

    // Start guided demo -> auto-collapses drawer
    await page.locator('#demoBtn').click();
    await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudLat')).toContainText('34.0°S');

    expect(errors).toEqual([]);
  });
});
