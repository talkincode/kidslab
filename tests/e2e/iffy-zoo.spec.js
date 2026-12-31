import { test, expect } from '@playwright/test';

test.describe('iffy zoo', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/courseware/iffy-zoo/');
    await page.evaluate(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.removeItem('kidslab.iffy-zoo');
    });
    await page.reload();
  });

  test('does not reveal the correct rule before success, including the guided demo', async ({ page }) => {
    const text = await page.locator('body').innerText();
    expect(text).not.toContain('否则 投 肉');
    expect(text).not.toMatch(/正确答案/);
    await page.locator('#demoBtn').click();
    for (let i = 0; i < 5; i++) {
      const demo = await page.locator('#demoCard').innerText();
      expect(demo).toContain('这是什么');
      expect(demo).toContain('怎么玩');
      expect(demo).not.toContain('否则改成投肉');
      expect(demo).not.toMatch(/正确答案/);
      if (i < 4) await page.locator('#demoNextBtn').click();
    }
    await expect(page.locator('#demoNextBtn')).toContainText('开始玩');
  });

  test('highlights the executed branch and walks the animal to that gate', async ({ page }) => {
    test.setTimeout(90000);
    await page.locator('#runBtn').click();
    await expect(page.locator('#status')).toContainText('执行如果 1', { timeout: 4000 });
    await expect(page.locator('#rules .is-current')).toHaveCount(1);
    await expect(page.locator('#branchNow')).toContainText('如果 1');
    await expect(page.locator('#status')).toContainText('不是它该吃的', { timeout: 20000 });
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
