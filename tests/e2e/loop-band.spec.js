import { test, expect } from '@playwright/test';

test.describe('loop band', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/courseware/loop-band/');
    await page.evaluate(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.removeItem('kidslab.loop-band');
    });
    await page.reload();
  });

  test('hides the loop answer before success, including the guided demo', async ({ page }) => {
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/重复\s*4\s*次/);
    expect(text).not.toContain('循环 4 次');
    await page.locator('#demoBtn').click();
    for (let i = 0; i < 5; i++) {
      const demo = await page.locator('#demoCard').innerText();
      expect(demo).not.toMatch(/重复\s*4\s*次/);
      expect(demo).not.toContain('循环 4 次');
      if (i < 4) await page.locator('#demoNextBtn').click();
    }
    await expect(page.locator('#demoNextBtn')).toContainText('开始玩');
  });

  test('plays a loop and checks the expanded beats', async ({ page }) => {
    test.setTimeout(90000);
    await page.locator('[data-kind="loop"]').click();
    await expect(page.locator('#status')).toContainText('循环');
    await page.locator('.loop-pick').click();
    await page.locator('[data-kind="boom"]').click();
    await expect(page.locator('#status')).toContainText('循环里面');
    await page.locator('.loop-top button', { hasText: '+' }).click();
    await page.locator('.loop-top button', { hasText: '+' }).click();
    await expect(page.locator('.loop-pick')).toContainText('4');
    await expect(page.locator('#playedNow')).toHaveText('4');
    await page.locator('#playBtn').click();
    await expect(page.locator('#status')).toContainText('第 1 / 4 拍', { timeout: 2000 });
    await expect(page.locator('#status')).toContainText('播完了', { timeout: 5000 });
    await page.locator('#checkBtn').click();
    await expect(page.locator('#status')).toContainText('和样带一样');
    await expect(page.locator('#loopNow')).toContainText('/');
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
