import { test, expect } from '@playwright/test';

test.describe('binary lighthouse', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/courseware/binary-lighthouse/');
    await page.evaluate(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.removeItem('kidslab.binary-lighthouse');
      localStorage.removeItem('kidslab.progress.binary-lighthouse');
    });
    await page.reload();
  });

  test('decode options do not reveal the answer by position, including the demo', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem('kidslab.binary-lighthouse', JSON.stringify({ level: 1, unlocked: 1, completed: [] }));
    });
    await page.reload();
    const rounds = [
      { value: 22 },
      { value: 7 },
      { value: 25 },
    ];
    for (let i = 0; i < rounds.length; i++) {
      const options = await page.locator('[data-answer]').evaluateAll((nodes) => nodes.map((n) => Number(n.getAttribute('data-answer'))));
      expect(options[1]).not.toBe(rounds[i].value);
      const sorted = [...options].sort((a, b) => a - b);
      expect(options).not.toEqual(sorted);
      if (i < rounds.length - 1) await page.locator('[data-answer="' + rounds[i].value + '"]').click();
    }
    await page.locator('#demoBtn').click();
    for (let i = 0; i < 5; i++) {
      const demo = await page.locator('#demoCard').innerText();
      expect(demo).toContain('这是什么');
      expect(demo).toContain('怎么玩');
      expect(demo).not.toContain('16+2+1');
      if (i < 4) await page.locator('#demoNextBtn').click();
    }
  });

  test('recovers from wrong signals, decodes ships, and sends SOS', async ({ page }) => {
    test.setTimeout(90000);
    await page.locator('[data-bit="16"]').click();
    await page.locator('#actionBtn').click();
    await expect(page.locator('#status')).toContainText('现在是 16');
    await expect(page.locator('#readB')).toHaveText('16');

    await page.locator('[data-bit="2"]').click();
    await page.locator('[data-bit="1"]').click();
    await expect(page.locator('#readB')).toHaveText('19');
    await page.locator('#actionBtn').click();
    await expect(page.locator('#status')).toContainText('货船收到 19');
    await page.locator('#nextBtn').click();

    await page.locator('[data-answer="18"]').click();
    await expect(page.locator('#status')).toContainText('18 还不是');
    await page.locator('[data-answer="22"]').click();
    await page.locator('[data-answer="7"]').click();
    await page.locator('[data-answer="25"]').click();
    await expect(page.locator('#status')).toContainText('来船全部识别');
    await page.locator('#nextBtn').click();

    await page.locator('[data-bit="16"]').click();
    await page.locator('[data-bit="2"]').click();
    await page.locator('[data-bit="1"]').click();
    await page.locator('#actionBtn').click();
    await page.locator('[data-bit="8"]').click();
    await page.locator('[data-bit="4"]').click();
    await page.locator('[data-bit="2"]').click();
    await page.locator('[data-bit="1"]').click();
    await page.locator('#actionBtn').click();
    await page.locator('[data-bit="16"]').click();
    await page.locator('[data-bit="2"]').click();
    await page.locator('[data-bit="1"]').click();
    await page.locator('#actionBtn').click();
    await expect(page.locator('#status')).toContainText('秘密信穿过暴风雨');
    await expect(page.locator('#finale')).toBeVisible();
  });

  test('keeps the 390px top bar inside the viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const box = await page.locator('#topbar').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(391);
  });
});
