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

test.describe('Robo-Vacuum Lab 3D (vacuum-lab)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('kidslab.e2e.vacuum-lab.inited')) {
        localStorage.clear();
        localStorage.setItem('kidslab.lang', 'zh');
        localStorage.setItem('kidslab.theme', 'light');
        sessionStorage.setItem('kidslab.e2e.vacuum-lab.inited', '1');
      }
    });
  });

  test('loads 3D scene cleanly, runs algorithms across rooms, toggles visuals, records benchmarks, theme & i18n', async ({ page }) => {
    test.setTimeout(60_000);
    const errors = trackErrors(page);
    await page.goto('/courseware/vacuum-lab/');

    await expect(page.locator('#vacuumScene')).toBeVisible();
    await expect(page.locator('#nogl')).toBeHidden();
    await expect(page.locator('#hudSteps')).toHaveText('0');
    await expect(page.locator('#hudBattery')).toHaveText('100%');

    const drawerBtn = page.locator('#panelToggleBtn');
    const isMobile = await drawerBtn.isVisible();
    if (isMobile) await drawerBtn.click();

    // 1. Single-step & live run in Living Room
    await page.locator('#stepBtn').click();
    await expect(page.locator('#hudSteps')).toHaveText('1');

    await page.locator('[data-speed="4"]').click();
    await page.locator('#runBtn').click();
    await page.waitForFunction(() => Number(document.getElementById('hudSteps')?.textContent || '0') >= 12);
    await page.locator('#runBtn').click(); // pause

    // Record benchmark score
    await page.locator('#recordBtn').click();
    await expect(page.locator('#logList .log-item')).toHaveCount(1);

    // 2. Switch to Two-Room Partition (duplex) & Smart LIDAR algorithm
    await page.locator('[data-room="duplex"]').click();
    await expect(page.locator('#hudSteps')).toHaveText('0');
    await page.locator('[data-algo="smart"]').click();
    await page.locator('#runBtn').click();
    await page.waitForFunction(() => Number(document.getElementById('hudSteps')?.textContent || '0') >= 18);
    await page.locator('#runBtn').click(); // pause
    const smartCovText = await page.locator('#hudCoverage').textContent();
    expect(parseFloat(smartCovText || '0')).toBeGreaterThan(10);

    // Switch to Dining Maze & test Random + Wall chips
    await page.locator('[data-room="dining"]').click();
    await page.locator('[data-algo="random"]').click();
    await page.locator('#stepBtn').click();
    await expect(page.locator('#hudSteps')).toHaveText('1');
    await page.locator('[data-algo="wall"]').click();
    await page.locator('#stepBtn').click();
    await expect(page.locator('#hudSteps')).toHaveText('1');

    // 3. Visual toggles: LIDAR & Heatmap
    await page.locator('#lidarToggle').uncheck();
    await expect(page.locator('#lidarToggle')).not.toBeChecked();
    await page.locator('#lidarToggle').check();
    await page.locator('#heatmapToggle').uncheck();
    await expect(page.locator('#heatmapToggle')).not.toBeChecked();
    await page.locator('#heatmapToggle').check();

    // Reset dust & clear logs
    await page.locator('#resetBtn').click();
    await expect(page.locator('#hudSteps')).toHaveText('0');
    await page.locator('#clearLogsBtn').click();
    await expect(page.locator('#logList .log-item')).toHaveCount(0);

    if (isMobile) await drawerBtn.click();

    // 4. Camera views, theme & bilingual switch
    for (const v of ['follow', 'topdown', 'lidar', 'overview']) {
      await page.locator(`[data-view="${v}"]`).click();
      await expect(page.locator(`[data-view="${v}"]`)).toHaveClass(/is-active/);
    }

    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#demoBtnLabel')).toHaveText('Guided Demo');
    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');

    expect(errors).toEqual([]);
  });

  test('5-step guided demo steps cleanly, auto-collapses mobile drawer, hands over on interaction, and restores state on exit', async ({ page }) => {
    test.setTimeout(60_000);
    const errors = trackErrors(page);
    await page.goto('/courseware/vacuum-lab/');

    const drawerBtn = page.locator('#panelToggleBtn');
    const isMobile = await drawerBtn.isVisible();

    // Set a known pre-demo state: dining + wall + 2 steps
    if (isMobile) await drawerBtn.click();
    await page.locator('[data-room="dining"]').click();
    await page.locator('[data-algo="wall"]').click();
    await page.locator('#stepBtn').click();
    await page.locator('#stepBtn').click();
    await expect(page.locator('#hudSteps')).toHaveText('2');

    // Start Guided Demo
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');
    await expect(page.locator('#demoBtnLabel')).toHaveText('退出演示');

    if (isMobile) {
      await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);
    } else {
      // Desktop: demoCard must not overlap controlPanel
      const demoBox = await page.locator('#demoCard').boundingBox();
      const panelBox = await page.locator('#controlPanel').boundingBox();
      expect(demoBox).not.toBeNull();
      expect(panelBox).not.toBeNull();
      expect(demoBox.x + demoBox.width).toBeLessThanOrEqual(panelBox.x);
    }

    // Manual step forward pauses auto-play and advances through all 5 steps
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
    await expect(page.locator('#demoStatus')).toContainText('已暂停');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 5');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 4 / 5');

    // Step back to 3 then exit via close button -> restores pre-demo state (2 steps)
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 5');

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudSteps')).toHaveText('2');
    await expect(page.locator('[data-room="dining"]')).toHaveClass(/is-active/);
    await expect(page.locator('[data-algo="wall"]')).toHaveClass(/is-active/);

    // Verify user interaction takes over smoothly without restoring
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('[data-view="topdown"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('[data-view="topdown"]')).toHaveClass(/is-active/);

    expect(errors).toEqual([]);
  });
});
