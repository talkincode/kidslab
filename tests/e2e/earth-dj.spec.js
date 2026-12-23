import { test, expect } from '@playwright/test';

const URL = '/courseware/earth-dj/index.html';

async function clearStorageOnce(page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__kidslab_earth_dj_cleared__')) {
      localStorage.clear();
      sessionStorage.setItem('__kidslab_earth_dj_cleared__', '1');
    }
  });
}

function attachErrorCollector(page) {
  const errors = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  return errors;
}

test.describe('Earth Dispatcher (earth-dj) 3D Lab', () => {
  test('desktop: solstices, opposite seasons, Arctic polar day/night, 0° tilt, logs, i18n/views & 5-step guided demo', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await clearStorageOnce(page);
    const errors = attachErrorCollector(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#earthScene canvas')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('#beamCanvas')).toBeVisible();

    // 1. Default Summer Solstice (Jun 21, 23.5°, Beijing): North Summer / South Winter, subsolar 23.5°N
    await expect(page.locator('#hudDate')).toContainText('6月21日');
    await expect(page.locator('#hudDate')).toContainText('夏至');
    await expect(page.locator('#hudSubsolar')).toContainText('北纬 23.5°');
    await expect(page.locator('#hudSeasons')).toContainText('北夏');
    await expect(page.locator('#hudSeasons')).toContainText('南冬');
    await expect(page.locator('#statDaylight')).toContainText('14.8');

    // 2. Switch to Longyearbyen (85°N) -> Polar Day 24h in June, Polar Night 0h in December
    await page.locator('[data-city="longyearbyen"]').click();
    await expect(page.locator('#statDaylight')).toContainText('极昼 24h');

    await page.locator('[data-term="winter"]').click();
    await expect(page.locator('#hudDate')).toContainText('12月21日');
    await expect(page.locator('#hudSubsolar')).toContainText('南纬 23.5°');
    await expect(page.locator('#hudSeasons')).toContainText('北冬');
    await expect(page.locator('#hudSeasons')).toContainText('南夏');
    await expect(page.locator('#statDaylight')).toContainText('极夜 0h');

    // 3. Switch to Sydney (34°S) in Winter Solstice -> Southern Summer!
    await page.locator('[data-city="sydney"]').click();
    await expect(page.locator('#citySeasonBadge')).toContainText('夏季');

    // 4. Straighten axial tilt to 0° -> Seasons vanish, 12.0 h everywhere
    await page.locator('[data-tilt="0"]').click();
    await expect(page.locator('#hudTilt')).toHaveText('0.0°');
    await expect(page.locator('#hudSubsolar')).toContainText('赤道');
    await expect(page.locator('#hudSeasons')).toContainText('四季消失');
    await expect(page.locator('#statDaylight')).toHaveText('12.0 h');

    // Restore 23.5° real Earth tilt & Beijing
    await page.locator('[data-tilt="23.5"]').click();
    await page.locator('[data-city="beijing"]').click();

    // 5. Record observation log, reload to verify persistence, then clear
    await page.locator('#recordLogBtn').click();
    await expect(page.locator('#logList .log-item')).toHaveCount(1);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#earthScene canvas')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('#logList .log-item')).toHaveCount(1);
    await page.locator('#clearLogsBtn').click();
    await expect(page.locator('#logList .log-item')).toHaveCount(0);

    // 6. Camera views & Bilingual EN toggle
    await page.locator('[data-view="pole"]').click();
    await expect(page.locator('[data-view="pole"]')).toHaveClass(/is-active/);
    await page.locator('[data-view="sun"]').click();
    await expect(page.locator('[data-view="sun"]')).toHaveClass(/is-active/);
    await page.locator('#langBtn').click();
    await expect(page.locator('h1.topbar__title')).toContainText('Earth Dispatcher');
    await page.locator('#langBtn').click();
    await expect(page.locator('h1.topbar__title')).toContainText('地球调度员');

    // 7. 5-step Guided Demo: stepping, desktop no-overlap, clean restore & no log pollution
    await page.locator('[data-term="autumn"]').click();
    await expect(page.locator('#hudDate')).toContainText('9月22日');

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');

    // Verify no overlap between demoCard, hud, viewbar, and controlPanel on desktop
    const boxes = await page.evaluate(() => {
      const rect = (sel) => {
        const r = document.querySelector(sel).getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      };
      return {
        hud: rect('.hud'),
        demo: rect('#demoCard'),
        view: rect('.viewbar'),
        panel: rect('#controlPanel'),
      };
    });
    expect(boxes.demo.right).toBeLessThanOrEqual(boxes.panel.left + 1);
    expect(boxes.demo.bottom).toBeLessThanOrEqual(boxes.view.top + 1);
    expect(boxes.hud.bottom).toBeLessThanOrEqual(boxes.demo.top + 1);

    // Step through to Step 4 (0° tilt)
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 5');
    await expect(page.locator('#hudDate')).toContainText('12月21日');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 4 / 5');
    await expect(page.locator('#hudTilt')).toHaveText('0.0°');

    // Exit demo -> restores pre-demo state (Autumn Equinox 9月22日, 23.5°) and leaves logs empty
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudDate')).toContainText('9月22日');
    await expect(page.locator('#hudTilt')).toHaveText('23.5°');
    await expect(page.locator('#logList .log-item')).toHaveCount(0);

    // Smooth handover when user interacts during demo
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('[data-term="winter"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudDate')).toContainText('12月21日');

    expect(errors).toEqual([]);
  });

  test('mobile: drawer collapsed by default, opens on toggle, guided demo auto-collapses drawer cleanly', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 390, height: 844 });
    await clearStorageOnce(page);
    const errors = attachErrorCollector(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#earthScene canvas')).toBeVisible({ timeout: 20000 });

    // Drawer collapsed by default
    await expect(page.locator('#panelToggleBtn')).toBeVisible();
    await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);

    // Open drawer and interact
    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#controlPanel')).toHaveClass(/is-open/);
    await page.locator('[data-tilt="0"]').click();
    await expect(page.locator('#hudTilt')).toHaveText('0.0°');

    // Start guided demo -> auto-collapses drawer and shows demo card cleanly
    await page.locator('#demoBtn').click();
    await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudTilt')).toHaveText('0.0°');

    expect(errors).toEqual([]);
  });
});
