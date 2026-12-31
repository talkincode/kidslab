import { test, expect } from '@playwright/test';

async function connect(page, trigger, action) {
  await page.locator('[data-trigger="' + trigger + '"]').click();
  await page.locator('[data-action="' + action + '"]').click();
}

function paired(triggers, actions, expected) {
  return triggers.every((trigger, i) => actions[i] === expected[trigger]);
}

test.describe('surprise haunted house', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/courseware/haunted-events/');
    await page.evaluate(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.removeItem('kidslab.haunted-events');
      localStorage.removeItem('kidslab.progress.haunted-events');
    });
    await page.reload();
  });

  test('does not reveal wiring answers, and action order is not the solution', async ({ page }) => {
    const levels = [
      { triggers: ['door', 'tile', 'portrait'], expected: { door: 'bats', tile: 'skeleton', portrait: 'confetti' } },
      { triggers: ['window', 'closet', 'clock'], expected: { window: 'owl', closet: 'ghost', clock: 'pumpkin' } },
      { triggers: ['door', 'batsDone', 'bellRang', 'ghostBumped'], expected: { door: 'bats', batsDone: 'bell', bellRang: 'ghost', ghostBumped: 'pumpkin' } },
    ];
    for (let i = 0; i < levels.length; i++) {
      if (i > 0) {
        await page.evaluate((level) => {
          localStorage.setItem('kidslab.haunted-events', JSON.stringify({ level, unlocked: level, completed: [] }));
        }, i);
        await page.reload();
      }
      const text = await page.locator('body').innerText();
      expect(text).not.toContain('应该');
      expect(text).not.toContain('正确答案');
      const actions = await page.locator('[data-action]').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-action')));
      expect(paired(levels[i].triggers, actions, levels[i].expected)).toBe(false);
    }
    await page.locator('#demoBtn').click();
    for (let i = 0; i < 5; i++) {
      const demo = await page.locator('#demoCard').innerText();
      expect(demo).toContain('这是什么');
      expect(demo).toContain('怎么玩');
      expect(demo).not.toContain('蝙蝠起飞');
      if (i < 4) await page.locator('#demoNextBtn').click();
    }
  });

  test('recovers from a wrong handler and completes the three event shows', async ({ page }) => {
    test.setTimeout(90000);
    await connect(page, 'door', 'confetti');
    await connect(page, 'tile', 'skeleton');
    await connect(page, 'portrait', 'bats');
    await page.locator('#openBtn').click();
    await expect(page.locator('#status')).toContainText('机关接错了');
    await expect(page.locator('#status')).not.toContainText('应该');

    await page.locator('#resetBtn').click();
    await connect(page, 'door', 'bats');
    await connect(page, 'tile', 'skeleton');
    await connect(page, 'portrait', 'confetti');
    await page.locator('#openBtn').click();
    await expect(page.locator('#status')).toContainText('三个事件各自叫醒', { timeout: 15000 });
    await page.locator('#nextBtn').click();

    await connect(page, 'window', 'owl');
    await connect(page, 'closet', 'ghost');
    await connect(page, 'clock', 'pumpkin');
    await page.locator('#openBtn').click();
    await expect(page.locator('#status')).toContainText('谁先发生就响应谁', { timeout: 15000 });
    await page.locator('#nextBtn').click();

    await connect(page, 'door', 'bats');
    await connect(page, 'batsDone', 'bell');
    await connect(page, 'bellRang', 'ghost');
    await connect(page, 'ghostBumped', 'pumpkin');
    await page.locator('#openBtn').click();
    await expect(page.locator('#status')).toContainText('整条链跑完了', { timeout: 20000 });
    await expect(page.locator('#finale')).toBeVisible();
  });

  test('keeps the 390px top bar inside the viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const box = await page.locator('#topbar').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(391);
  });
});
