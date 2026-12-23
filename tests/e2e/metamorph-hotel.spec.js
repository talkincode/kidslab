import { test, expect } from '@playwright/test';

const URL = '/courseware/metamorph-hotel/index.html';

function attachFailureWatch(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  return errors;
}

test('metamorph-hotel 3D lifecycle, X-Ray, logs, and 5-step guided demo', async ({ page }, testInfo) => {
  const isMobile = testInfo.project.name === 'mobile';

  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__metamorph_e2e_reset')) {
      sessionStorage.setItem('__metamorph_e2e_reset', '1');
      localStorage.clear();
    }
  });

  const errors = attachFailureWatch(page);
  await page.goto(URL, { waitUntil: 'domcontentloaded' });

  // 1. Canvas renders & initial Butterfly state (4 stages with pupa)
  await expect(page.locator('#metamorphScene canvas')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#hudType')).toHaveText('完全变态');
  await expect(page.locator('#hudStage')).toContainText('毛毛虫');

  const drawerBtn = page.locator('#drawerBtn');
  if (isMobile) {
    await expect(drawerBtn).toBeVisible();
    await drawerBtn.click();
    await expect(page.locator('#controlPanel')).toHaveClass(/is-open/);
  }

  // Verify Butterfly has 4 stages including pupa
  await expect(page.locator('#stageBtns .stage-btn')).toHaveCount(4);
  await page.locator('[data-stage="pupa"]').click();
  await expect(page.locator('#hudStage')).toContainText('蝶蛹');
  await expect(page.locator('#xrayPinTitle')).toContainText('蛹内器官与翅芽大重组');

  // Quick Pupa Room quiz on butterfly
  await page.locator('#quizYesBtn').click();
  await expect(page.locator('#quizFeedback')).toBeVisible();
  await expect(page.locator('#quizFeedback')).toContainText('✅');

  // 2. Switch to Room 2 Frog (4 stages, water -> land)
  await page.locator('[data-guest="frog"]').click();
  await expect(page.locator('#hudType')).toHaveText('两栖变态');
  await expect(page.locator('#stageBtns .stage-btn')).toHaveCount(4);
  await page.locator('[data-stage="froglet"]').click();
  await expect(page.locator('#hudStage')).toContainText('幼蛙');
  await expect(page.locator('#bioBreath')).toContainText('肺');

  // 3. Switch to Room 3 Grasshopper (3 stages, NO pupa!)
  await page.locator('[data-guest="grasshopper"]').click();
  await expect(page.locator('#hudType')).toHaveText('不完全变态');
  await expect(page.locator('#stageBtns .stage-btn')).toHaveCount(3);
  await expect(page.locator('#pupaSkipBadge')).toBeVisible();

  await page.locator('#quizNoBtn').click();
  await expect(page.locator('#quizFeedback')).toContainText('✅');

  // Day slider & Time-lapse playback
  await page.locator('#daySlider').fill('30');
  await page.locator('#daySlider').dispatchEvent('input');
  await expect(page.locator('#hudStage')).toContainText('成虫');

  await page.locator('#playBtn').click();
  await expect(page.locator('#playBtn')).toHaveClass(/is-playing/);
  await page.locator('#playBtn').click();
  await expect(page.locator('#playBtn')).not.toHaveClass(/is-playing/);

  // Toggle Anatomy X-Ray off and back on
  await page.locator('#toggleXray').uncheck();
  await expect(page.locator('#toggleXray')).not.toBeChecked();
  await expect(page.locator('#xrayPin')).toBeHidden();
  await page.locator('#toggleXray').check();
  await expect(page.locator('#toggleXray')).toBeChecked();

  // 4. Observation Notebook save + persistence across reload + clear
  await page.locator('#saveLogBtn').click();
  await expect(page.locator('#logCount')).toHaveText('1');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('#metamorphScene canvas')).toBeVisible({ timeout: 15000 });
  if (isMobile) await drawerBtn.click();
  await expect(page.locator('#logCount')).toHaveText('1');
  await expect(page.locator('[data-guest="grasshopper"]')).toHaveClass(/is-active/);
  await page.locator('#clearLogBtn').click();
  await expect(page.locator('#logCount')).toHaveText('0');
  if (isMobile) await drawerBtn.click();

  // 5. Camera presets, Theme, Bilingual toggle
  await page.locator('[data-view="topdown"]').click();
  await expect(page.locator('[data-view="topdown"]')).toHaveClass(/is-active/);
  await page.locator('#themeBtn').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('#themeBtn').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.locator('#langBtn').click();
  await expect(page.locator('#hudType')).toHaveText('Incomplete Metamorphosis');
  await page.locator('#langBtn').click();
  await expect(page.locator('#hudType')).toHaveText('不完全变态');

  // 6. 5-step Guided Demo: step forward, mobile drawer closes, desktop no overlap, exit restores cleanly
  await page.locator('#demoBtn').click();
  await expect(page.locator('#demoCard')).toBeVisible();
  await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');
  await expect(page.locator('#hudType')).toHaveText('完全变态');
  if (isMobile) {
    await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);
  } else {
    const cardBox = await page.locator('#demoCard').boundingBox();
    const panelBox = await page.locator('#controlPanel').boundingBox();
    expect(cardBox && panelBox && cardBox.x + cardBox.width <= panelBox.x).toBeTruthy();
  }

  await page.locator('#demoNext').click();
  await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
  await expect(page.locator('#hudStage')).toContainText('蝶蛹');

  await page.locator('#demoNext').click();
  await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 5');
  await expect(page.locator('#hudStage')).toContainText('帝王蝶');

  await page.locator('#demoNext').click();
  await expect(page.locator('#demoBadge')).toHaveText('步骤 4 / 5');
  await expect(page.locator('#hudType')).toHaveText('两栖变态');

  // Exit demo restores pre-demo guest (grasshopper) and does not pollute logs
  await page.locator('#demoClose').click();
  await expect(page.locator('#demoCard')).toBeHidden();
  await expect(page.locator('#hudType')).toHaveText('不完全变态');
  await expect(page.locator('#logCount')).toHaveText('0');

  // 7. Demo user takeover: clicking a camera preset exits demo without rolling back
  await page.locator('#demoBtn').click();
  await expect(page.locator('#demoCard')).toBeVisible();
  await page.locator('[data-view="closeup"]').click();
  await expect(page.locator('#demoCard')).toBeHidden();
  await expect(page.locator('#hudType')).toHaveText('完全变态');

  expect(errors).toEqual([]);
});
