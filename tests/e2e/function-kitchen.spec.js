import { test, expect } from '@playwright/test';

test.describe('function kitchen', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/courseware/function-kitchen/');
    await page.evaluate(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.removeItem('kidslab.function-kitchen');
      localStorage.removeItem('kidslab.progress.function-kitchen');
    });
    await page.reload();
  });

  test('does not reveal the correct steps before success, including the guided demo', async ({ page }) => {
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/正确答案/);
    expect(text).not.toContain('正确顺序是');
    expect(text).not.toContain('按打发、拌口味、烘烤');
    const pool = await page.locator('#choiceList [data-step]').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-step')));
    expect(pool).toEqual(['bake', 'frost', 'whisk', 'flavor']);
    const answer = ['whisk', 'flavor', 'bake'];
    const positions = answer.map((step) => pool.indexOf(step));
    expect(positions.every((pos, i) => i === 0 || pos > positions[i - 1])).toBe(false);
    await page.locator('#demoBtn').click();
    for (let i = 0; i < 5; i++) {
      const demo = await page.locator('#demoCard').innerText();
      expect(demo).toContain('这是什么');
      expect(demo).toContain('怎么玩');
      expect(demo).not.toContain('正确顺序是');
      if (i < 4) await page.locator('#demoNextBtn').click();
    }
    await expect(page.locator('#demoNextBtn')).toContainText('开始玩');
  });

  test('recovers from wrong order and wrong parameters, then serves the rush', async ({ page }) => {
    test.setTimeout(90000);
    await page.locator('[data-step="flavor"]').click();
    await page.locator('[data-step="whisk"]').click();
    await page.locator('[data-step="bake"]').click();
    await page.locator('#runBtn').click();
    await expect(page.locator('#status')).toContainText('顺序乱啦');
    await page.locator('#resetBtn').click();
    await page.locator('[data-step="whisk"]').click();
    await page.locator('[data-step="flavor"]').click();
    await page.locator('[data-step="bake"]').click();
    await page.locator('#runBtn').click();
    await expect(page.locator('#status')).toContainText('第一份甜点出炉', { timeout: 8000 });
    await page.locator('#nextBtn').click();

    await page.locator('[data-strategy="manual"]').click();
    await page.locator('#runBtn').click();
    await expect(page.locator('#status')).toContainText('爆单啦');
    await page.locator('[data-strategy="recipe"]').click();
    await page.locator('#runBtn').click();
    await expect(page.locator('#status')).toContainText('配方卡封装成功', { timeout: 8000 });
    await page.locator('#nextBtn').click();

    await page.locator('[data-flavor="chocolate"]').click();
    await page.locator('[data-size="tall"]').click();
    await page.locator('#runBtn').click();
    await expect(page.locator('#status')).toContainText('参数传错');

    const orders = [
      ['strawberry', 'mini'],
      ['chocolate', 'tall'],
      ['vanilla', 'mini'],
      ['strawberry', 'tall'],
    ];
    for (const [flavor, size] of orders) {
      await page.locator('[data-flavor="' + flavor + '"]').click();
      await page.locator('[data-size="' + size + '"]').click();
      await page.locator('#runBtn').click();
      await expect(page.locator('#status')).toContainText(/已出餐|午高峰全部出餐/, { timeout: 8000 });
    }
    await expect(page.locator('#status')).toContainText('午高峰全部出餐', { timeout: 8000 });
    await expect(page.locator('#outputNow')).toContainText('草莓');
  });

  test('keeps the 390px top bar inside the viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const box = await page.locator('#topbar').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(391);
  });
});
