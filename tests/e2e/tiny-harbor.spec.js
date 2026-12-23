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

test.describe('tiny-harbor 3D buoyancy dock', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__e2e_init__')) {
        localStorage.clear();
        sessionStorage.setItem('__e2e_init__', '1');
      }
    });
  });

  test('buoyancy physics, cargo trim, seawater draft, persistence, and 5-step guided demo', async ({ page }) => {
    test.setTimeout(90000);
    const failures = observeFailures(page);

    await page.goto('/courseware/tiny-harbor/');
    await expect(page.locator('#harborScene canvas')).toBeVisible();
    await expect(page.locator('#nogl')).toBeHidden();
    await expect(page.locator('#hudStatus')).toContainText('稳健浮航');

    // Open mobile drawer if on narrow viewport
    const drawerBtn = page.locator('#panelToggleBtn');
    const isMobile = await drawerBtn.isVisible();
    if (isMobile) {
      await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);
      await drawerBtn.click();
      await expect(page.locator('#controlPanel')).toHaveClass(/is-open/);
    }

    // 1. Solid steel block (18 t) sinks directly to bottom
    await page.locator('[data-hull="steel-block"]').click();
    await expect(page.locator('#hudStatus')).toContainText('沉入水底');
    await expect(page.locator('[data-zone-add="center"]')).toBeDisabled();

    // 2. Switch to Wide Cargo Ship (18 t hollow steel) -> floats steadily
    await page.locator('[data-hull="wide-cargo"]').click();
    await expect(page.locator('#hudStatus')).toContainText('稳健浮航');

    // Clear deck and record empty draft
    if (await page.locator('#clearCargoBtn').isEnabled()) {
      await page.locator('#clearCargoBtn').click();
    }
    const emptyDraftText = await page.locator('#hudDraft').textContent();
    const emptyDraft = parseFloat(emptyDraftText || '0');

    // 3. Load heavy 10 t containers onto starboard -> draft deepens & rolls to capsize
    await page.locator('[data-cargo-type="heavy"]').click();
    await page.locator('[data-zone-add="starboard"]').click();
    await page.locator('[data-zone-add="starboard"]').click();
    await page.locator('[data-zone-add="starboard"]').click();
    await expect(page.locator('#hudStatus')).toContainText('偏载倾覆');
    await expect(page.locator('#rightingBtn')).toBeVisible();

    // Emergency righting recovers to safe
    await page.locator('#rightingBtn').click();
    await expect(page.locator('#hudStatus')).toContainText('稳健浮航');
    await expect(page.locator('#rightingBtn')).toBeHidden();

    // 4. Balanced load & Freshwater vs Seawater draft comparison
    await page.locator('#balancedBtn').click();
    const freshDraft = parseFloat((await page.locator('#hudDraft').textContent()) || '0');
    expect(freshDraft).toBeGreaterThan(emptyDraft);

    await page.locator('[data-water="sea"]').click();
    const seaDraft = parseFloat((await page.locator('#hudDraft').textContent()) || '0');
    expect(seaDraft).toBeLessThan(freshDraft);

    // Toggle Force X-Ray off and back on
    await page.locator('#toggleForces').uncheck();
    await expect(page.locator('#toggleForces')).not.toBeChecked();
    await page.locator('#toggleForces').check();
    await expect(page.locator('#toggleForces')).toBeChecked();

    // 5. Save snapshot log and verify persistence across reload
    await page.locator('#saveLogBtn').click();
    await expect(page.locator('#logCount')).toHaveText('1');
    await page.reload();
    await expect(page.locator('#harborScene canvas')).toBeVisible();
    if (isMobile) await drawerBtn.click();
    await expect(page.locator('#logCount')).toHaveText('1');
    await expect(page.locator('[data-water="sea"]')).toHaveClass(/is-active/);
    if (isMobile) await drawerBtn.click();

    // 6. Camera presets, theme, and bilingual toggle
    await page.locator('[data-view="underwater"]').click();
    await expect(page.locator('[data-view="underwater"]')).toHaveClass(/is-active/);
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.locator('#langBtn').click();
    await expect(page.locator('#hudStatus')).toContainText('Steady Float');
    await page.locator('#langBtn').click();
    await expect(page.locator('#hudStatus')).toContainText('稳健浮航');

    // 7. 5-step Guided Demo: step forward, pause on manual step, exit restores state cleanly
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('步骤 1 / 5');
    await expect(page.locator('#hudStatus')).toContainText('沉入水底');
    if (isMobile) {
      await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);
    }

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('步骤 2 / 5');
    await expect(page.locator('#hudStatus')).toContainText('稳健浮航');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('步骤 3 / 5');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('步骤 4 / 5');
    await expect(page.locator('#hudStatus')).toContainText('偏载倾覆');

    // Close demo -> restores pre-demo seawater balanced state without polluting logs
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudStatus')).toContainText('稳健浮航');
    if (isMobile) await drawerBtn.click();
    await expect(page.locator('[data-water="sea"]')).toHaveClass(/is-active/);
    await expect(page.locator('#logCount')).toHaveText('1');

    // User interaction handover during demo
    if (isMobile) await drawerBtn.click();
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    if (isMobile) await drawerBtn.click();
    await page.locator('[data-hull="narrow-boat"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('[data-hull="narrow-boat"]')).toHaveClass(/is-active/);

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
