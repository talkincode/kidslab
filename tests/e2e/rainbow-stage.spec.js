import { test, expect } from '@playwright/test';

async function openClean(page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__rainbow_e2e_init')) {
      localStorage.clear();
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      sessionStorage.setItem('__rainbow_e2e_init', '1');
    }
  });
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  await page.goto('/courseware/rainbow-stage/');
  await expect(page.locator('#rainbowScene')).toBeVisible();
  return errors;
}

async function ensurePanelOpen(page, isMobile) {
  if (isMobile) {
    const panel = page.locator('#panel');
    const isOpen = await panel.evaluate((el) => el.classList.contains('is-open'));
    if (!isOpen) {
      await page.locator('#panelToggleBtn').click();
      await expect(panel).toHaveClass(/is-open/);
    }
  }
}

test.describe('rainbow-stage 3D optical festival lab', () => {
  test('loads cleanly, mixes RGB additive light, CMY subtractive paint, and disperses prism spectrum', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name.includes('mobile');
    const errors = await openClean(page);

    await expect(page.locator('#hudResult')).toContainText('纯白光');
    await ensurePanelOpen(page, isMobile);

    // 1. RGB Additive presets: Yellow, Cyan, Magenta
    await page.locator('[data-rgb-preset="yellow"]').click();
    await expect(page.locator('#hudResult')).toContainText('黄光');
    await expect(page.locator('#rgbMixName')).toContainText('黄光');

    await page.locator('[data-rgb-preset="cyan"]').click();
    await expect(page.locator('#hudResult')).toContainText('青光');

    await page.locator('[data-rgb-preset="magenta"]').click();
    await expect(page.locator('#hudResult')).toContainText('品红');

    // 2. Switch to CMY Subtractive Studio: Cyan + Yellow = Green
    await page.locator('.mode-tab[data-mode="cmy"]').click();
    await expect(page.locator('#paneCmy')).toBeVisible();
    await page.locator('[data-cmy-preset="green"]').click();
    await expect(page.locator('#cmyMixName')).toContainText('绿色');
    await expect(page.locator('#cmyMixExplain')).toContainText('反射');

    await page.locator('[data-cmy-preset="dark"]').click();
    await expect(page.locator('#cmyMixName')).toContainText('深灰黑');

    // 3. Switch to Prism Dispersion Bench: Crown vs Flint + Filters
    await page.locator('.mode-tab[data-mode="prism"]').click();
    await expect(page.locator('#panePrism')).toBeVisible();
    const flintSpread = parseFloat((await page.locator('#prismSpreadVal').textContent()) || '0');
    await page.locator('[data-prism-mat="crown"]').click();
    const crownSpread = parseFloat((await page.locator('#prismSpreadVal').textContent()) || '0');
    expect(flintSpread).toBeGreaterThan(crownSpread);

    await page.locator('[data-prism-filter="rg"]').click();
    await expect(page.locator('#prismBandsVal')).toHaveText('4 / 7');
    await page.locator('[data-prism-filter="bv"]').click();
    await expect(page.locator('#prismBandsVal')).toHaveText('3 / 7');
    await page.locator('[data-prism-filter="white"]').click();
    await expect(page.locator('#prismBandsVal')).toHaveText('7 / 7');

    // Save snapshot
    await page.locator('#snapshotBtn').click();
    await expect(page.locator('#logCount')).toHaveText('1');

    if (isMobile) {
      await page.locator('#panelCloseBtn').click();
      await expect(page.locator('#panel')).not.toHaveClass(/is-open/);
    }

    // Switch language, theme, and camera view
    await page.locator('#langBtn').click();
    await expect(page.locator('#hudMode')).toContainText('Prism');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('.view-btn[data-view="top"]').click();
    await expect(page.locator('.view-btn[data-view="top"]')).toHaveClass(/is-active/);

    expect(errors).toEqual([]);
  });

  test('runs 5-step bilingual guided demo, handles handover, and restores state cleanly on exit', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name.includes('mobile');
    const errors = await openClean(page);

    // Pre-configure state to CMY Red before starting demo
    await ensurePanelOpen(page, isMobile);
    await page.locator('.mode-tab[data-mode="cmy"]').click();
    await page.locator('[data-cmy-preset="red"]').click();
    await expect(page.locator('#hudResult')).toContainText('红色');

    if (isMobile) {
      await page.locator('#panelCloseBtn').click();
    }

    // Start Guided Demo
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 1 / 5');
    if (isMobile) {
      await expect(page.locator('#panel')).not.toHaveClass(/is-open/);
    } else {
      // Desktop: verify demoCard does not overlap top HUD or right panel
      const boxes = await page.evaluate(() => {
        const card = document.getElementById('demoCard').getBoundingClientRect();
        const hud = document.querySelector('.hud').getBoundingClientRect();
        const panel = document.getElementById('panel').getBoundingClientRect();
        const overlap = (a, b) =>
          !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
        return {
          hudOverlap: overlap(card, hud),
          panelOverlap: overlap(card, panel),
        };
      });
      expect(boxes.hudOverlap).toBe(false);
      expect(boxes.panelOverlap).toBe(false);
    }

    // Step through all 5 steps manually
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 2 / 5');
    await expect(page.locator('#hudResult')).toContainText('黄光');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 3 / 5');
    await expect(page.locator('#hudMode')).toContainText('颜料减色');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 4 / 5');
    await expect(page.locator('#hudMode')).toContainText('棱镜色散');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 5 / 5');

    // Exit demo -> must restore CMY Red state and keep logbook at 0
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudMode')).toContainText('颜料减色');
    await expect(page.locator('#hudResult')).toContainText('红色');
    await expect(page.locator('#logCount')).toHaveText('0');

    // Verify smooth user handover when clicking a view button during demo
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('.view-btn[data-view="backdrop"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    expect(errors).toEqual([]);
  });
});
