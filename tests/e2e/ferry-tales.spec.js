import { test, expect } from '@playwright/test';

async function openPanel(page, isMobile) {
  if (isMobile && !(await page.locator('#sidePanel').evaluate((el) => el.classList.contains('is-open')))) {
    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#sidePanel')).toHaveClass(/is-open/);
  }
}
async function closePanel(page, isMobile) {
  if (isMobile && (await page.locator('#completeModal').isHidden()) && (await page.locator('#sidePanel').evaluate((el) => el.classList.contains('is-open')))) {
    await page.locator('#panelCloseBtn').click();
  }
}
const state = (page) => page.evaluate(() => window.__ferryTales.getState());
async function idle(page) {
  await page.waitForFunction(() => !window.__ferryTales.getState().busy, null, { timeout: 20000 });
}

async function sailWith(page, passenger, isMobile) {
  await idle(page);
  await openPanel(page, isMobile);
  if (passenger) await page.getByRole('button', { name: new RegExp('^' + passenger + '在') }).click();
  await page.locator('#sailBtn').click();
    await idle(page);
}

test.describe('ferry tales 3D river crossing', () => {
  test.describe.configure({ timeout: 120000 });
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.removeItem('kidslab.ferry-tales');
      localStorage.removeItem('kidslab.progress.ferry-tales');
      localStorage.removeItem('kidslab.sound.muted');
    });
    await page.goto('/courseware/ferry-tales/');
    await page.waitForFunction(() => Boolean(window.__ferryTales));
  });

  test('rewinds an unsafe crossing and completes all three chapters', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile';
    await openPanel(page, isMobile);
    await expect(page.locator('#levelTitle')).toHaveText('狼、羊和白菜');
    await expect(page.locator('#ruleList')).toContainText('狼 会欺负 羊');
    await expect(page.locator('#ruleList')).toContainText('羊 会欺负 白菜');
        expect(await page.evaluate(() => window.__ferryTales.webgl())).toBe(true);

    await sailWith(page, '狼', isMobile);
    await openPanel(page, isMobile);
    await expect(page.locator('#status')).toContainText('时光倒流');
    await expect(page.getByRole('button', { name: /^狼在故事岸/ })).toBeVisible();
        expect((await state(page)).trips).toBe(0);

    for (const passenger of ['羊', null, '狼', '羊', '白菜', null, '羊']) await sailWith(page, passenger, isMobile);
    await expect(page.getByRole('heading', { name: '所有乘客都安全抵达！' })).toBeVisible();
    await expect(page.locator('#completeStat')).toContainText('7 趟');
    await page.getByRole('button', { name: '翻到下一章' }).click();

    await openPanel(page, isMobile);
    await expect(page.locator('#levelTitle')).toHaveText('鹦鹉停战日');
        for (const passenger of ['红鹦鹉', null, '大狗', null, '蓝鹦鹉']) await sailWith(page, passenger, isMobile);
    await page.getByRole('button', { name: '翻到下一章' }).click();

    await openPanel(page, isMobile);
    await expect(page.locator('#levelTitle')).toHaveText('森林庆典队');
        for (const passenger of ['猫', null, '种子', null, '大狗', null, '小鸟']) await sailWith(page, passenger, isMobile);

    await expect(page.getByRole('heading', { name: '金色摆渡人' })).toBeVisible();
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('kidslab.progress.ferry-tales') || 'null')?.status)).toBe('completed');
  });

  test('offers state-aware hints, undo, state map, sound, language, and theme controls', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile';
    await openPanel(page, isMobile);
    await page.getByRole('button', { name: /轻提示/ }).click();
    await expect(page.locator('#status')).toContainText('试试带上羊');
    
    await sailWith(page, '羊', isMobile);
    await openPanel(page, isMobile);
    await page.getByRole('button', { name: /退一步/ }).click();
    await expect(page.locator('#status')).toContainText('退回上一步');
    await expect(page.getByRole('button', { name: /^羊在故事岸/ })).toBeVisible();

    await page.locator('[data-view="map"]').click();
    await expect(page.locator('#mapInsight')).toContainText('10 种安全局面');
    expect((await state(page)).view).toBe('map');
    await page.locator('[data-view="play"]').click();
    expect((await state(page)).view).toBe('play');

    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'false');
        await page.locator('#soundBtn').click();
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'true');

    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#langBtn').click();
    await openPanel(page, isMobile);
    await expect(page.locator('#levelTitle')).toHaveText('The Wolf, Goat & Cabbage');
    await expect(page.locator('#sailBtn')).toHaveText('Sail to festival bank');
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-label', 'Turn sound on');
  });

  test('runs the 5-step guided demo and restores the previous state', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile';
    await sailWith(page, '羊', isMobile);
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await expect(page.locator('#demoWhat')).not.toHaveText('');
    await expect(page.locator('#demoHow')).not.toHaveText('');
    for (const n of ['2 / 5', '3 / 5', '4 / 5']) {
      await page.locator('#demoNextBtn').click();
      await expect(page.locator('#demoBadge')).toHaveText(n);
    }
    await expect(page.locator('#status')).toContainText('羊和白菜被单独留下了');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
    expect((await state(page)).view).toBe('map');
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    const s = await state(page);
    expect(s.trips).toBe(1);
    expect(s.view).toBe('play');
    expect(s.demo).toBe(false);
  });

  test('keeps the scene inside the viewport without horizontal overflow', async ({ page }) => {
    const layout = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    }));
    expect(layout.width).toBeLessThanOrEqual(layout.viewportWidth + 1);
    expect(layout.height).toBeLessThanOrEqual(layout.viewportHeight + 1);
  });
});
