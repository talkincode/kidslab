import { test, expect } from '@playwright/test';

test.describe('number fireflies', () => {
  test.describe.configure({ timeout: 90000 });
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
    });
    await page.goto('/courseware/number-fireflies/');
    await expect.poll(() => page.evaluate(() => !!window.__FIREFLIES__)).toBe(true);
  });

  test('lasso success, miss feedback, guided demo restore, and English', async ({ page }) => {
    await expect(page.locator('#demoBtn')).toBeVisible();
    const miss = await page.evaluate(() => window.__FIREFLIES__.catchNumbers([1, 2]));
    expect(miss.message).toContain('再试试');
    expect(miss.flies.filter((f) => f.miss).length).toBeGreaterThan(0);

    const before = await page.evaluate(() => window.__FIREFLIES__.getState());
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    for (let i = 0; i < 4; i += 1) await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    const after = await page.evaluate(() => window.__FIREFLIES__.getState());
    expect(after.level).toBe(before.level);
    expect(after.demo).toBe(false);

    await page.locator('#langBtn').click();
    await expect(page.locator('#langBtn')).toHaveText('中');
    const leftover = await page.evaluate(() => {
      const text = document.body.innerText;
      return /[\u4e00-\u9fff]/.test(text.replaceAll('中', ''));
    });
    expect(leftover).toBe(false);
  });
});
