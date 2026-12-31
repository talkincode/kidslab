import { test, expect } from '@playwright/test';

async function assignPacket(page, packet, route) {
  await page.locator('[data-packet="' + packet + '"]').click();
  await page.locator('[data-route="' + route + '"]').click();
}

test.describe('packet knights', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/courseware/packet-knights/');
    await page.evaluate(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.removeItem('kidslab.packet-knights');
      localStorage.removeItem('kidslab.progress.packet-knights');
    });
    await page.reload();
  });

  test('does not reveal the correct route before success, including the guided demo', async ({ page }) => {
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/正确答案/);
    expect(text).not.toContain('风车驿道最短');
    await page.locator('#demoBtn').click();
    for (let i = 0; i < 5; i++) {
      const demo = await page.locator('#demoCard').innerText();
      expect(demo).toContain('这是什么');
      expect(demo).toContain('怎么玩');
      expect(demo).not.toContain('风车驿道最短');
      expect(demo).not.toContain('改走松林');
      if (i < 4) await page.locator('#demoNextBtn').click();
    }
    await expect(page.locator('#demoNextBtn')).toContainText('开始玩');
  });

  test('splits, routes, reassembles, and retransmits missing packets', async ({ page }) => {
    test.setTimeout(90000);
    await expect(page.locator('#missionTitle')).toContainText('把长信拆成 4 个编号包');
    await page.locator('#wholeLetterBtn').click();
    await expect(page.locator('#status')).toContainText('窄城门');
    await page.locator('#splitBtn').click();
    for (let packet = 0; packet < 4; packet++) await assignPacket(page, packet, 0);
    await page.locator('#dispatchBtn').click();
    await expect(page.locator('#status')).toContainText('同一条路');
    await assignPacket(page, 1, 1);
    await assignPacket(page, 3, 1);
    await page.locator('#dispatchBtn').click();
    await expect(page.locator('#deliveryCount')).toHaveText('4 / 4', { timeout: 15000 });
    await expect(page.locator('#assembledNow')).toHaveText('守护星光');
    await page.locator('#nextBtn').click();

    await expect(page.locator('#missionTitle')).toContainText('最短');
    await page.locator('[data-route="0"]').click();
    await page.locator('#dispatchBtn').click();
    await expect(page.locator('#status')).toContainText('不是最快');
    await page.locator('[data-route="1"]').click();
    await page.locator('#dispatchBtn').click();
    await expect(page.locator('#status')).toContainText('3 + 4 = 7', { timeout: 15000 });
    await page.locator('#nextBtn').click();

    await page.locator('[data-route="0"]').click();
    await page.locator('#dispatchBtn').click();
    await expect(page.locator('#status')).toContainText('主桥坍塌', { timeout: 15000 });
    await expect(page.locator('#deliveryCount')).toHaveText('2 / 4');
    await page.locator('#retransmitBtn').click();
    await page.locator('[data-route="2"]').click();
    await page.locator('#dispatchBtn').click();
    await expect(page.locator('#status')).toContainText('改道成功', { timeout: 15000 });
    await expect(page.locator('#assembledNow')).toHaveText('守护星光');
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
