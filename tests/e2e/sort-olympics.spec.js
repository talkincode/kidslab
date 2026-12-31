import { test, expect } from '@playwright/test';

test.describe('sort olympics', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/courseware/sort-olympics/');
    await page.evaluate(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.removeItem('kidslab.sort-olympics');
    });
    await page.reload();
  });

  test('does not reveal swap or keep before the player decides', async ({ page }) => {
    const text = await page.locator('#status').innerText() + await page.locator('#pairHint').innerText();
    expect(text).not.toMatch(/应该交换|应该不交换|请点交换|请点不交换/);
    await page.locator('#demoBtn').click();
    for (let i = 0; i < 5; i++) {
      const demo = await page.locator('#demoCard').innerText();
      expect(demo).toContain('这是什么');
      expect(demo).toContain('怎么玩');
      expect(demo).not.toMatch(/第一对应该交换|请点「交换」/);
      if (i < 4) await page.locator('#demoNextBtn').click();
    }
    await expect(page.locator('#demoNextBtn')).toContainText('开始玩');
  });

  test('counts a correct swap and rejects a wrong keep', async ({ page }) => {
    test.setTimeout(90000);
    await page.locator('#keepBtn').click();
    await expect(page.locator('#status')).toContainText('不一致');
    await expect(page.locator('#compareNow')).toHaveText('1');
    await expect(page.locator('#swapNow')).toHaveText('0');
    await page.locator('#swapBtn').click();
    await expect(page.locator('#status')).toContainText('交换这一对', { timeout: 2000 });
    await expect(page.locator('#swapNow')).toHaveText('1');
    await expect(page.locator('#status')).toContainText('下一步比较', { timeout: 8000 });
    await expect(page.locator('#pairHint')).toContainText('5 号和 8 号');
  });

  test('keeps the 390px top bar inside the viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const box = await page.locator('#topbar').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(391);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
