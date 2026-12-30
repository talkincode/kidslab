import { test, expect } from '@playwright/test';

test.describe('hamster fence', () => {
  test.describe.configure({ timeout: 90000 });
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
    });
    await page.goto('/courseware/hamster-fence/');
    await expect.poll(() => page.evaluate(() => !!window.__HAMSTER__)).toBe(true);
  });

  test('short fence fails, guided demo restores, and English has no Chinese', async ({ page }) => {
    await page.evaluate(() => window.__HAMSTER__.setShape({ w: 1, h: 4 }));
    await page.evaluate(() => window.__HAMSTER__.open());
    const bad = await page.evaluate(() => window.__HAMSTER__.getState());
    expect(bad.bad).toBe(true);
    expect(bad.message).toContain('还剩栅栏');

    await page.evaluate(() => window.__HAMSTER__.setShape({ w: 2, h: 5 }));
    const before = await page.evaluate(() => window.__HAMSTER__.getState());
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    for (let i = 0; i < 4; i += 1) await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
    await page.locator('#demoCloseBtn').click();
    const after = await page.evaluate(() => window.__HAMSTER__.getState());
    expect(after.level).toBe(before.level);
    expect(after.shape).toEqual(before.shape);
    expect(after.demo).toBe(false);

    await page.locator('#langBtn').click();
    const leftover = await page.evaluate(() => /[\u4e00-\u9fff]/.test(document.body.innerText.replaceAll('中', '')));
    expect(leftover).toBe(false);
  });
});
