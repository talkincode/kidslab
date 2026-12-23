import { test, expect } from '@playwright/test';

function observeFailures(page) {
  const failures = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') failures.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => failures.push(`page: ${err.message}`));
  page.on('requestfailed', (req) => {
    failures.push(`request: ${req.url()} (${req.failure()?.errorText || 'failed'})`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) failures.push(`response: ${res.status()} ${res.url()}`);
  });
  return failures;
}

test.describe('ice-bridges 3D Konigsberg Euler graph lab', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__e2e_init__')) {
        localStorage.clear();
        sessionStorage.setItem('__e2e_init__', '1');
      }
    });
  });

  test('classic 7 bridges, 8th bridge trail, Euler circuit, engineer mode, xray, i18n, and 5-step guided demo', async ({ page }) => {
    test.setTimeout(90000);
    const failures = observeFailures(page);

    await page.goto('/courseware/ice-bridges/');
    await expect(page.locator('#iceScene canvas')).toBeVisible();
    await expect(page.locator('#nogl')).toBeHidden();
    await expect(page.locator('#hudVerdict')).toContainText('4 奇点');
    await expect(page.locator('#hudBridges')).toHaveText('0 / 7');

    const drawerBtn = page.locator('#panelToggleBtn');
    const isMobile = await drawerBtn.isVisible();
    if (isMobile) {
      await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);
      await drawerBtn.click();
      await expect(page.locator('#controlPanel')).toHaveClass(/is-open/);
    }

    // 1. Classic 7 bridges: skate 1 bridge & undo
    await page.locator('[data-move-bridge="b1"]').click();
    await expect(page.locator('#hudBridges')).toHaveText('1 / 7');
    await expect(page.locator('#hudPos')).toHaveText('北岸');
    await page.locator('#undoBtn').click();
    await expect(page.locator('#hudBridges')).toHaveText('0 / 7');
    await expect(page.locator('#hudPos')).toHaveText('中心岛');

    // 2. Build 8th Bridge -> 2 odd vertices -> complete full 8/8 Euler trail
    await page.locator('[data-level="eighth-bridge"]').click();
    await expect(page.locator('#hudVerdict')).toContainText('2 奇点');
    await expect(page.locator('#hudBridges')).toHaveText('0 / 8');
    await expect(page.locator('#autoSolveBtn')).toBeEnabled();

    // Skate all 8 bridges manually by clicking available moves in a valid Euler trail
    for (const bid of ['b3', 'b1', 'b2', 'b8', 'b6', 'b5', 'b4', 'b7']) {
      await page.locator(`[data-move-bridge="${bid}"]`).click();
    }
    await expect(page.locator('#hudBridges')).toHaveText('8 / 8');
    await expect(page.locator('#phaseTag')).toContainText('欧拉通路通关');

    // 3. Perfect Euler Circuit -> 0 odd vertices
    await page.locator('[data-level="euler-circuit"]').click();
    await expect(page.locator('#hudVerdict')).toContainText('0 奇点');
    await expect(page.locator('#hudOdd')).toHaveText('0 个');

    // 4. Bridge Engineer: build b8 (4 -> 2 odd) then build b9 (2 -> 0 odd circuit)
    await page.locator('[data-level="engineer"]').click();
    await expect(page.locator('#engineerCard')).toBeVisible();
    await expect(page.locator('#hudOdd')).toHaveText('4 个');
    await page.locator('[data-toggle-bridge="b8"]').click();
    await expect(page.locator('#hudOdd')).toHaveText('2 个');
    await expect(page.locator('#hudVerdict')).toContainText('欧拉通路');
    await page.locator('[data-toggle-bridge="b9"]').click();
    await expect(page.locator('#hudOdd')).toHaveText('0 个');
    await expect(page.locator('#hudVerdict')).toContainText('欧拉回路');

    // Toggle Graph X-Ray off and back on
    await page.locator('#toggleXray').uncheck();
    await expect(page.locator('#toggleXray')).not.toBeChecked();
    await page.locator('#toggleXray').check();
    await expect(page.locator('#toggleXray')).toBeChecked();

    // 5. Save snapshot log and verify persistence across reload
    await page.locator('#saveLogBtn').click();
    await expect(page.locator('#logCount')).toHaveText('1');
    await page.reload();
    await expect(page.locator('#iceScene canvas')).toBeVisible();
    if (isMobile) await drawerBtn.click();
    await expect(page.locator('#logCount')).toHaveText('1');
    await expect(page.locator('[data-level="engineer"]')).toHaveClass(/is-active/);
    await expect(page.locator('#hudOdd')).toHaveText('0 个');
    if (isMobile) await drawerBtn.click();

    // 6. Camera presets, theme, and bilingual toggle
    await page.locator('[data-view="topdown"]').click();
    await expect(page.locator('[data-view="topdown"]')).toHaveClass(/is-active/);
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.locator('#langBtn').click();
    await expect(page.locator('#hudVerdict')).toContainText('Euler Circuit');
    await page.locator('#langBtn').click();
    await expect(page.locator('#hudVerdict')).toContainText('欧拉回路');

    // 7. 5-step Guided Demo: step forward, pause on manual step, exit restores state cleanly
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('步骤 1 / 5');
    await expect(page.locator('#hudVerdict')).toContainText('4 奇点');
    if (isMobile) {
      await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);
    }

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('步骤 2 / 5');
    await expect(page.locator('#hudBridges')).toHaveText('6 / 7');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('步骤 3 / 5');
    await expect(page.locator('[data-view="topdown"]')).toHaveClass(/is-active/);

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('步骤 4 / 5');
    await expect(page.locator('#hudBridges')).toHaveText('8 / 8');

    // Close demo -> restores pre-demo engineer 0-odd state without polluting logs
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudVerdict')).toContainText('欧拉回路');
    if (isMobile) await drawerBtn.click();
    await expect(page.locator('#logCount')).toHaveText('1');

    // User interaction handover during demo
    if (isMobile) await drawerBtn.click();
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    if (isMobile) await drawerBtn.click();
    await page.locator('[data-level="classic"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('[data-level="classic"]')).toHaveClass(/is-active/);

    // No horizontal overflow
    const overflow = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      return [...document.body.querySelectorAll('*')].filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        if (r.right <= vw + 1) return false;
        for (let p = el.parentElement; p; p = p.parentElement) {
          const s = getComputedStyle(p);
          if (['auto', 'scroll', 'hidden', 'clip'].includes(s.overflowX)) return false;
        }
        return true;
      }).length;
    });
    expect(overflow).toBe(0);
    expect(failures).toEqual([]);
  });
});
