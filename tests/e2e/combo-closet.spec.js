import { test, expect } from '@playwright/test';

const URL = '/courseware/combo-closet/';

function attachFailureTrap(page) {
  const failures = [];
  page.on('console', (msg) => { if (msg.type() === 'error') failures.push('console: ' + msg.text()); });
  page.on('pageerror', (err) => failures.push('pageerror: ' + err.message));
  page.on('response', (res) => { if (res.status() >= 400) failures.push('http ' + res.status() + ': ' + res.url()); });
  return failures;
}

async function openPanel(page, isMobile) {
  if (isMobile && !(await page.locator('#sidePanel').evaluate((el) => el.classList.contains('is-open')))) {
    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#sidePanel')).toHaveClass(/is-open/);
  }
}

const tapItem = (page, name) => page.getByRole('button', { name, exact: true }).click();

test.describe('combo closet 3D styling studio', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__e2e_cleared')) {
        localStorage.clear();
        localStorage.setItem('kidslab.lang', 'zh');
        localStorage.setItem('kidslab.sound.muted', 'true');
        sessionStorage.setItem('__e2e_cleared', '1');
      }
    });
  });

  test('collects outfits, recovers from duplicates, stamps stock orders and explores the free closet', async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    const isMobile = testInfo.project.name === 'mobile';
    const failures = attachFailureTrap(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/搭配衣橱/);
    await expect(page.locator('#scene')).toBeVisible();
    await expect(page.locator('#orderStamp')).toHaveText('0 / 4');
    await openPanel(page, isMobile);

    // 试衣间 2×2
    await tapItem(page, '草帽');
    await expect(page.locator('#feedback')).toContainText('再来一件上衣');
    await tapItem(page, '星星上衣');
    await expect(page.locator('#orderStamp')).toHaveText('1 / 4');
    await tapItem(page, '贝雷帽');
    await expect(page.locator('#orderStamp')).toHaveText('2 / 4');
    await tapItem(page, '草帽');
    await expect(page.locator('#feedback')).toContainText('已经上墙');
    await expect(page.locator('#orderStamp')).toHaveText('2 / 4');
    await tapItem(page, '彩虹上衣');
    await tapItem(page, '贝雷帽');
    await expect(page.getByRole('heading', { name: '四套造型全部上墙！' })).toBeVisible();
    await expect(page.locator('#comboTree .leaf.is-found')).toHaveCount(4);

    // 花园秀 3×2
    await page.getByRole('button', { name: '下一张造型单' }).click();
    await expect(page.locator('#hudLevel')).toHaveText('花园秀');
    await tapItem(page, '派对帽');
    await tapItem(page, '花朵上衣');
    await tapItem(page, '波点上衣');
    await tapItem(page, '小礼帽');
    await tapItem(page, '花朵上衣');
    await tapItem(page, '云朵帽');
    await tapItem(page, '波点上衣');
    await expect(page.getByRole('heading', { name: '六套造型全部上墙！' })).toBeVisible();

    // 大订单
    await page.getByRole('button', { name: '下一张造型单' }).click();
    await expect(page.locator('#hudLevel')).toHaveText('大订单');
    await page.getByRole('button', { name: '📦 提交进货单', exact: true }).click();
    await expect(page.locator('#feedback')).toContainText('还差 8 套');
    await tapItem(page, '3 顶帽子');
    await tapItem(page, '4 件上衣');
    await expect(page.locator('#formula')).toHaveText('3 × 4 = 12 套');
    await page.getByRole('button', { name: '📦 提交进货单', exact: true }).click();
    await expect(page.locator('#feedback')).toContainText('第一张进货单盖章');
    await page.getByRole('button', { name: '📦 提交进货单', exact: true }).click();
    await expect(page.locator('#feedback')).toContainText('已经盖过章');
    await tapItem(page, '4 顶帽子');
    await tapItem(page, '3 件上衣');
    await page.getByRole('button', { name: '📦 提交进货单', exact: true }).click();
    await expect(page.getByRole('heading', { name: '两张进货单都盖章啦！' })).toBeVisible();
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('kidslab.progress.combo-closet') || 'null')?.status)).toBe('completed');
    await page.locator('#modal .btn').click();

    // 自由衣橱
    await page.locator('#levelStrip [data-level="3"]').click();
    await expect(page.locator('#hudLevel')).toHaveText('自由衣橱');
    await page.locator('[data-free-hat="4"]').click();
    await page.locator('[data-free-top="3"]').click();
    await expect(page.locator('#formula')).toHaveText('4 顶帽子 × 3 件上衣 = 12 套');
    await expect(page.locator('#comboTree .leaf')).toHaveCount(12);
    await tapItem(page, '小礼帽');
    await tapItem(page, '花朵上衣');
    await expect(page.locator('#orderStamp')).toHaveText('1 / 12');
    expect(failures).toEqual([]);
  });

  test('guided demo walks five bilingual steps and restores the previous state', async ({ page }, testInfo) => {
    test.setTimeout(90_000);
    const isMobile = testInfo.project.name === 'mobile';
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/搭配衣橱/);
    await openPanel(page, isMobile);
    await tapItem(page, '草帽');
    await tapItem(page, '星星上衣');
    const before = await page.evaluate(() => JSON.stringify(window.__comboCloset.getState()));
    const storageBefore = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#sidePanel')).not.toHaveClass(/is-open/);
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await expect(page.locator('#demoWhat')).not.toBeEmpty();
    await expect(page.locator('#demoHow')).not.toBeEmpty();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await expect(page.locator('#orderStamp')).toHaveText('2 / 4');
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await page.locator('#demoNextBtn').click();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#hudLevel')).toHaveText('花园秀');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#hudLevel')).toHaveText('大订单');
    await expect(page.locator('#orderStamp')).toHaveText('2 / 2');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
    await expect(page.locator('#hudLevel')).toHaveText('自由衣橱');

    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Combo Closet/);
    await expect(page.locator('#demoTitle')).toHaveText('Free Closet: explore yourself');
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/搭配衣橱/);

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    const after = await page.evaluate(() => JSON.stringify(window.__comboCloset.getState()));
    expect(after).toBe(before);
    const storageAfter = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
    expect(storageAfter).toBe(storageBefore);
    await expect(page.locator('#orderStamp')).toHaveText('1 / 4');
  });

  test('switches language, theme and sound, and fits the viewport', async ({ page }) => {
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/搭配衣橱/);
    const sound = page.locator('#soundBtn');
    await expect(sound).toHaveAttribute('aria-pressed', 'true');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', 'false');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', 'true');

    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Combo Closet/);
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    for (const cam of ['stage', 'wall', 'top', 'hero']) {
      await page.locator('[data-cam="' + cam + '"]').click();
      await expect(page.locator('[data-cam="' + cam + '"]')).toHaveClass(/is-active/);
    }
    const layout = await page.evaluate(() => ({
      w: document.documentElement.scrollWidth, vw: window.innerWidth,
      h: document.documentElement.scrollHeight, vh: window.innerHeight,
    }));
    expect(layout.w).toBeLessThanOrEqual(layout.vw + 1);
    expect(layout.h).toBeLessThanOrEqual(layout.vh + 1);
  });
});
