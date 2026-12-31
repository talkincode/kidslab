import { test, expect } from '@playwright/test';

test.describe('cipher club', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.removeItem('kidslab.cipher-club');
      localStorage.removeItem('kidslab.progress.cipher-club');
    });
    await page.goto('/courseware/cipher-club/');
  });

  test('recovers from wrong keys and cracks all three secret notes', async ({ page }) => {
    await expect(page.locator('#missionTitle')).toHaveText('把转盘调到钥匙 3，封好第一张纸条');
    await page.locator('#sealBtn').click();
    await expect(page.locator('#status')).toContainText('钥匙还没对上');
    await page.locator('#keyUpBtn').click();
    await page.locator('#keyUpBtn').click();
    await page.locator('#keyUpBtn').click();
    await expect(page.locator('#keyValue')).toHaveText('钥匙 3');
    await page.locator('#sealBtn').click();
    await expect(page.locator('#status')).toContainText('PHHW DW WUHH');
    await page.locator('#nextBtn').click();

    const answers = await page.locator('[data-answer]').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-answer')));
    expect(answers[0]).not.toBe('CLUB ROOM');
    await page.locator('[data-answer="CODE ROOM"]').click();
    await expect(page.locator('#status')).toContainText('没有还原');
    await page.locator('[data-answer="CLUB ROOM"]').click();
    await expect(page.locator('#status')).toContainText('CLUB ROOM');
    await page.locator('#nextBtn').click();

    const letters = await page.locator('[data-letter]').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-letter')));
    expect(letters[0]).not.toBe('H');
    await page.locator('[data-letter="K"]').click();
    await expect(page.locator('#status')).toContainText('不是这段密文里出现最多的字母');
    await page.locator('[data-letter="H"]').click();
    const maps = await page.locator('[data-map]').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-map')));
    expect(maps[0]).not.toBe('H→E');
    await page.locator('[data-map="H→T"]').click();
    await expect(page.locator('#status')).toContainText('对不上');
    await page.locator('[data-map="H→E"]').click();
    await page.locator('#crackBtn').click();
    await expect(page.locator('#finale')).toBeVisible();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('kidslab.progress.cipher-club') || 'null')?.status)).toBe('completed');
  });

  test('five-step demo and 390px top bar', async ({ page }) => {
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    for (let i = 0; i < 4; i++) await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
    await page.locator('#demoCloseBtn').click();
    await page.setViewportSize({ width: 390, height: 844 });
    const box = await page.locator('#topbar').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(391);
  });
});
