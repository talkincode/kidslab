import { test, expect } from '@playwright/test';

async function openClean(page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__strata_e2e_init')) {
      localStorage.clear();
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      sessionStorage.setItem('__strata_e2e_init', '1');
    }
  });
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  await page.goto('/courseware/strata-dig/');
  await expect(page.locator('#strataScene')).toBeVisible();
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

test.describe('strata-dig 3D geological lab', () => {
  test('loads cleanly, digs through strata to uncover fossils, and switches language/theme/views', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name.includes('mobile');
    const errors = await openClean(page);

    await expect(page.locator('#hudDepth')).toHaveText('0 m');
    await expect(page.locator('#hudFinds')).toHaveText('0 / 5');

    await ensurePanelOpen(page, isMobile);

    // Dig 4 layers down to Jurassic Sandstone (40 m)
    for (let i = 0; i < 4; i += 1) {
      await page.locator('#digNextBtn').click();
    }
    await expect(page.locator('#hudDepth')).toHaveText('40 m');
    await expect(page.locator('#hudFinds')).toHaveText('4 / 5');
    await expect(page.locator('#fossilName')).toContainText('恐龙');

    // Dig 5th layer to Cambrian Limestone (70 m)
    await page.locator('#digNextBtn').click();
    await expect(page.locator('#hudDepth')).toHaveText('70 m');
    await expect(page.locator('#hudFinds')).toHaveText('5 / 5');
    await expect(page.locator('#fossilName')).toContainText('三叶虫');
    await expect(page.locator('#digNextBtn')).toBeDisabled();

    // Record a field logbook snapshot
    await page.locator('#snapshotBtn').click();
    await expect(page.locator('#logCount')).toHaveText('1');

    // Close drawer on mobile to test top-bar controls and camera views
    if (isMobile) {
      await page.locator('#panelCloseBtn').click();
      await expect(page.locator('#panel')).not.toHaveClass(/is-open/);
    }

    // Switch camera view
    await page.locator('[data-view="section"]').click();
    await expect(page.locator('[data-view="section"]')).toHaveClass(/is-active/);

    // Switch theme & language
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#demoBtnLabel')).toHaveText('Guided Demo');

    expect(errors).toEqual([]);
  });

  test('3D fault mode aligns volcanic ash marker bed via slip slider', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name.includes('mobile');
    const errors = await openClean(page);

    await ensurePanelOpen(page, isMobile);

    // Switch to Fault Alignment tab
    await page.locator('#tabFault').click();
    await expect(page.locator('#paneFault')).toBeVisible();
    await expect(page.locator('#faultStatusBox')).not.toHaveClass(/is-aligned/);

    // Drag/set fault slider to +1.4 to realign normal fault (-1.4 + 1.4 = 0)
    await page.locator('#faultSlider').fill('1.4');
    await page.locator('#faultSlider').dispatchEvent('input');
    await expect(page.locator('#faultStatusBox')).toHaveClass(/is-aligned/);
    await expect(page.locator('#hudFault')).toContainText('已对齐');

    // Switch to Reverse Fault (+1.2) -> becomes unaligned again, then align with -1.2
    await page.locator('[data-fault="reverse"]').click();
    await expect(page.locator('#faultStatusBox')).not.toHaveClass(/is-aligned/);
    await page.locator('#faultSlider').fill('-1.2');
    await page.locator('#faultSlider').dispatchEvent('input');
    await expect(page.locator('#faultStatusBox')).toHaveClass(/is-aligned/);

    expect(errors).toEqual([]);
  });

  test('5-step guided demo steps cleanly, avoids overlap, supports handover, and restores state without polluting logs', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name.includes('mobile');
    const errors = await openClean(page);

    // Set a recognizable pre-demo state: dig 1 layer (2 m)
    await ensurePanelOpen(page, isMobile);
    await page.locator('#digNextBtn').click();
    await expect(page.locator('#hudDepth')).toHaveText('2 m');
    await expect(page.locator('#logCount')).toHaveText('0');

    if (isMobile) {
      await page.locator('#panelCloseBtn').click();
    }

    // Start guided demo
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');
    await expect(page.locator('#hudDepth')).toHaveText('0 m');

    if (isMobile) {
      await expect(page.locator('#panel')).not.toHaveClass(/is-open/);
    } else {
      const cardBox = await page.locator('#demoCard').boundingBox();
      const panelBox = await page.locator('#panel').boundingBox();
      expect(cardBox).not.toBeNull();
      expect(panelBox).not.toBeNull();
      expect(cardBox.x + cardBox.width).toBeLessThanOrEqual(panelBox.x + 2);
    }

    // Step 2: Excavate shallow layers (depth 6 m, pit view)
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
    await expect(page.locator('#demoStatus')).toContainText('暂停');
    await expect(page.locator('#hudDepth')).toHaveText('6 m');
    await expect(page.locator('[data-view="pit"]')).toHaveClass(/is-active/);

    // Step 3: Deep dig (depth 70 m, section view)
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 5');
    await expect(page.locator('#hudDepth')).toHaveText('70 m');

    // Step 4: 3D Fault mode
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 4 / 5');
    await expect(page.locator('#hudFault')).toContainText('错位');
    await expect(page.locator('[data-view="fault"]')).toHaveClass(/is-active/);

    // Close demo -> cleanly restores pre-demo state (2 m) and 0 logs
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudDepth')).toHaveText('2 m');
    await expect(page.locator('#logCount')).toHaveText('0');

    // Re-enter demo and test smooth handover (clicking a camera view keeps demo state & exits demo)
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#demoNextBtn').click(); // Step 2 (6 m)
    await page.locator('[data-view="section"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudDepth')).toHaveText('6 m');

    expect(errors).toEqual([]);
  });
});
