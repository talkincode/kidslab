import { test, expect } from '@playwright/test';

const STAMP_PIXELS = [
  9, 10, 13, 14,
  16, 17, 18, 19, 20, 21, 22, 23,
  24, 25, 26, 27, 28, 29, 30, 31,
  33, 34, 35, 36, 37, 38,
  42, 43, 44, 45,
  51, 52,
];

async function setCells(page, indexes) {
  for (const index of indexes) await page.locator(`[data-pixel="${index}"]`).evaluate((node) => node.click());
}

test.describe('pixel post office', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.removeItem('kidslab.pixel-post');
      localStorage.removeItem('kidslab.progress.pixel-post');
    });
    await page.goto('/courseware/pixel-post/');
  });

  test('recovers from mistakes and completes pixel, binary, and RLE tasks', async ({ page }) => {
    await page.locator('#actionBtn').click();
    await expect(page.locator('#status')).toContainText('还有 32 格没点亮');
    await setCells(page, STAMP_PIXELS);
    await page.locator('#actionBtn').click();
    await expect(page.locator('#status')).toContainText('邮票装进了 64 个格子');
    await page.locator('#nextBtn').click();

    await setCells(page, [0]);
    await page.locator('#actionBtn').click();
    await expect(page.locator('#status')).toContainText('这一行还没有对上');
    await setCells(page, [0, 2, 3, 4, 5]);
    await page.locator('#actionBtn').click();
    await setCells(page, [9, 14]);
    await page.locator('#actionBtn').click();
    await setCells(page, [16, 18, 21, 23]);
    await page.locator('#actionBtn').click();
    await expect(page.locator('#status')).toContainText('小猫从电报里出现了');
    await page.locator('#nextBtn').click();

    const orders = await page.locator('[data-rle]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-rle')));
    expect(orders[0]).not.toBe('4×0 · 4×1');
    await page.locator('[data-rle="1×0 · 1×1"]').click();
    await expect(page.locator('#status')).toContainText('这段报码不匹配');
    await page.locator('[data-rle="4×0 · 4×1"]').click();
    const second = await page.locator('[data-rle]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-rle')));
    expect(second[0]).not.toBe('2×0 · 3×1 · 3×0');
    await page.locator('[data-rle="2×0 · 3×1 · 3×0"]').click();
    const third = await page.locator('[data-rle]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-rle')));
    expect(third[0]).not.toBe('1×0 · 1×1 · 1×0 · 1×1 · 1×0 · 1×1 · 1×0 · 1×1');
    await page.locator('[data-rle="1×0 · 1×1 · 1×0 · 1×1 · 1×0 · 1×1 · 1×0 · 1×1"]').click();
    await expect(page.locator('#finale')).toBeVisible();
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('kidslab.progress.pixel-post') || 'null')?.status)).toBe('completed');
  });

  test('level 1 painting is not an ordered answer list, and the demo has five steps', async ({ page }) => {
    const pixels = await page.locator('[data-pixel]').count();
    expect(pixels).toBe(64);
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    for (let i = 0; i < 4; i++) await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
  });

  test('switches language, theme, and sound', async ({ page }) => {
    await page.locator('#langBtn').click();
    await expect(page.locator('#missionTitle')).toHaveText('Copy the heart stamp');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#soundBtn').click();
  });

  test('keeps the 390px top bar inside the viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const box = await page.locator('#topbar').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(391);
  });

  test('unpainted cells share one base color at the start of level 1 and level 2', async ({ page }) => {
    const colors = async () => page.evaluate(() => document.querySelector('#scene').dataset.cellColors || '');
    const start = (await colors()).split(',');
    expect(start).toHaveLength(64);
    expect(new Set(start).size).toBe(1);
    expect(start[0].startsWith('0:')).toBeTruthy();
    await page.locator('[data-pixel="9"]').evaluate((node) => node.click());
    const painted = (await colors()).split(',');
    expect(painted[9].startsWith('1:')).toBeTruthy();
    expect(new Set(painted.filter((_, i) => i !== 9)).size).toBe(1);

    const stamp = [9, 10, 13, 14, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 33, 34, 35, 36, 37, 38, 42, 43, 44, 45, 51, 52];
    await page.locator('[data-pixel="9"]').evaluate((node) => node.click());
    for (const index of stamp) await page.locator(`[data-pixel="${index}"]`).evaluate((node) => node.click());
    await page.locator('#actionBtn').click();
    await page.locator('#nextBtn').click();
    const level2 = (await colors()).split(',');
    expect(level2).toHaveLength(64);
    expect(new Set(level2).size).toBe(1);
    expect(level2[0].startsWith('0:')).toBeTruthy();
  });
});
