import { test, expect } from '@playwright/test';

test.describe('robot breakfast', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/courseware/robot-breakfast/');
    await page.evaluate(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.removeItem('kidslab.robot-breakfast');
    });
    await page.reload();
  });

  test('hides the solution order before success, including the guided demo', async ({ page }) => {
    const text = await page.locator('body').innerText();
    expect(text).not.toContain('拿面包 → 放进烤箱');
    expect(text).not.toMatch(/先拿面包/);
    await page.locator('#demoBtn').click();
    for (let i = 0; i < 5; i++) {
      const demo = await page.locator('#demoCard').innerText();
      expect(demo).not.toContain('拿面包 →');
      expect(demo).not.toMatch(/拿面包、放进烤箱、端上桌/);
      if (i < 4) await page.locator('#demoNextBtn').click();
    }
    await expect(page.locator('#demoNextBtn')).toContainText('开始玩');
  });

  test('runs a correct program step by step and stops a wrong jam order', async ({ page }) => {
    test.setTimeout(90000);
    await page.locator('[data-card="bread"]').click();
    await page.locator('[data-slot="0"]').click();
    await expect(page.locator('#status')).toContainText('放进程序');
    await page.locator('[data-card="toast"]').click();
    await page.locator('[data-slot="1"]').click();
    await page.locator('[data-card="serve"]').click();
    await page.locator('[data-slot="2"]').click();
    await page.locator('#runBtn').click();
    await expect(page.locator('#status')).toContainText('第 1 / 3 步', { timeout: 2000 });
    await expect(page.locator('#slots .is-current')).toHaveCount(1);
    await expect(page.locator('#status')).toContainText('早餐上桌', { timeout: 5000 });
    await expect(page.locator('#stepNow')).toContainText('3 / 3');
    await page.locator('#nextBtn').click();
    await page.locator('[data-card="bread"]').click();
    await page.locator('[data-slot="0"]').click();
    await page.locator('[data-card="toast"]').click();
    await page.locator('[data-slot="1"]').click();
    await page.locator('[data-card="jam"]').click();
    await page.locator('[data-slot="2"]').click();
    await page.locator('#runBtn').click();
    await expect(page.locator('#status')).toContainText('停在第 3 步', { timeout: 6000 });
    await expect(page.locator('#status')).toContainText('瓶盖');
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
