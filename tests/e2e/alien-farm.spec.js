import { test, expect } from '@playwright/test';

async function setRange(page, value) {
  await page.locator('#mixRange').evaluate((range, nextValue) => {
    range.value = String(nextValue);
    range.dispatchEvent(new Event('input', { bubbles: true }));
    range.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

async function finishFirstNight(page) {
  await setRange(page, 7);
  await page.locator('#checkTrialBtn').click();
  await expect(page.locator('#status')).toContainText('5 只三脚兽 + 7 只四脚兽');
  await page.locator('#nextBtn').click();
}

async function finishSecondNight(page) {
  await page.locator('#assumeBtn').click();
  await expect(page.locator('#status')).toContainText('14 × 3 = 42');
  await expect(page.locator('#assumptionFormula')).not.toContainText('6');
  await page.locator('#exchangeBtn').click();
  await expect(page.locator('#status')).toContainText('正好 48 条腿');
  await page.locator('#nextBtn').click();
}

test.describe('alien farm', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.removeItem('kidslab.alien-farm');
      localStorage.removeItem('kidslab.progress.alien-farm');
      localStorage.removeItem('kidslab.sound.muted');
    });
    await page.goto('/courseware/alien-farm/');
  });

  test('recovers from sensor mismatches and completes all three night shifts', async ({ page }) => {
    test.setTimeout(90000);
    await expect(page.getByRole('heading', { name: '保持 12 只，调到 43 条腿' })).toBeVisible();
    await page.locator('#checkTrialBtn').click();
    await expect(page.locator('#status')).toContainText('36 条腿');
    await expect(page.locator('#mixRange')).toHaveValue('0');
    await finishFirstNight(page);

    await expect(page.getByRole('heading', { name: '不用挨个试，一步找出 48 条腿' })).toBeVisible();
    await finishSecondNight(page);

    await expect(page.getByRole('heading', { name: '只看 20 只眼、48 条腿' })).toBeVisible();
    await page.locator('#checkSensorsBtn').click();
    await expect(page.locator('#status')).toContainText('12 只眼、28 条腿');
    await expect(page.locator('#sensorTriCount')).toHaveText('4');
    await expect(page.locator('#sensorQuadCount')).toHaveText('4');

    for (let index = 0; index < 4; index += 1) {
      await page.locator('[data-species="tri"][data-delta="1"]').click();
    }
    for (let index = 0; index < 2; index += 1) {
      await page.locator('[data-species="quad"][data-delta="1"]').click();
    }
    await expect(page.locator('#eyeCount')).toHaveText('20');
    await expect(page.locator('#legCount')).toHaveText('48');
    await page.locator('#checkSensorsBtn').click();

    await expect(page.getByRole('heading', { name: '天亮了，农场全貌出现！' })).toBeVisible();
    await expect(page.locator('#playAgainBtn')).toBeFocused();
    await expect(page.locator('#course')).toHaveJSProperty('inert', true);
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('kidslab.progress.alien-farm') || 'null')?.status)).toBe('completed');
  });

  test('supports sound, language, theme, persistence, and target viewports', async ({ page }) => {
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#soundBtn').click();
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#langBtn').click();
    await expect(page.getByRole('heading', { name: 'Keep 12 Creatures and Reach 43 Legs' })).toBeVisible();
    await expect(page.locator('#missionNav')).toHaveAttribute('aria-label', 'Farm missions');

    await setRange(page, 7);
    await page.locator('#checkTrialBtn').click();
    await page.locator('#nextBtn').click();
    await page.locator('#assumeBtn').click();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Reach 48 Legs without Guessing' })).toBeVisible();
    await expect(page.locator('#assumptionFormula')).toContainText('14 × 3 = 42');
    await expect(page.locator('#assumptionFormula')).not.toContainText('6');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('restores completion and can start a fresh night shift', async ({ page }) => {
    test.setTimeout(90000);
    await finishFirstNight(page);
    await finishSecondNight(page);
    for (let index = 0; index < 4; index += 1) {
      await page.locator('[data-species="tri"][data-delta="-1"]').click();
    }
    await page.reload();
    await expect(page.locator('#sensorTriCount')).toHaveText('0');
    for (let index = 0; index < 8; index += 1) {
      await page.locator('[data-species="tri"][data-delta="1"]').click();
    }
    for (let index = 0; index < 2; index += 1) {
      await page.locator('[data-species="quad"][data-delta="1"]').click();
    }
    await page.locator('#checkSensorsBtn').click();
    await page.reload();
    await expect(page.getByRole('heading', { name: '天亮了，农场全貌出现！' })).toBeVisible();
    await page.locator('#playAgainBtn').click();
    await expect(page.getByRole('heading', { name: '保持 12 只，调到 43 条腿' })).toBeVisible();
    await expect(page.locator('#mixRange')).toHaveValue('0');
    await expect(page.locator('#legCount')).toHaveText('36');
  });

  test('hides herd answers before success, including the guided demo', async ({ page }) => {
    test.setTimeout(90000);
    const text = async () => page.evaluate(() => document.body.innerText);
    expect(await text()).not.toMatch(/5 只三脚兽|7 只四脚兽/);
    await finishFirstNight(page);
    expect(await text()).not.toMatch(/一次换 6|48 − 42 = 6/);
    await page.locator('#assumeBtn').click();
    expect(await text()).not.toMatch(/6 只四脚兽|换 6/);
    await page.locator('#exchangeBtn').click();
    await page.locator('#nextBtn').click();
    expect(await text()).not.toMatch(/8 只三脚兽|6 只四脚兽/);

    await page.locator('#demoBtn').click();
    for (let step = 0; step < 5; step++) {
      await expect(page.locator('#demoBadge')).toHaveText((step + 1) + ' / 5');
      await expect(page.locator('#demoCard')).toContainText('这是什么');
      await expect(page.locator('#demoCard')).toContainText('怎么玩');
      const demoText = await page.locator('#demoCard').innerText();
      expect(demoText).not.toMatch(/5 只三脚兽|7 只四脚兽|8 只三脚兽|6 只四脚兽/);
      await page.locator('#demoNextBtn').click();
    }
    await expect(page.locator('#demoCard')).toBeHidden();
  });

  test('keeps the 390px top bar inside the viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    const bar = await page.evaluate(() => {
      const top = document.querySelector('#topbar');
      const rect = top.getBoundingClientRect();
      return { left: rect.left, right: rect.right, scroll: top.scrollWidth, client: top.clientWidth, vw: innerWidth };
    });
    expect(bar.left).toBeGreaterThanOrEqual(-1);
    expect(bar.right).toBeLessThanOrEqual(bar.vw + 1);
    expect(bar.scroll).toBeLessThanOrEqual(bar.client + 1);
  });
});
