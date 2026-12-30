import { test, expect } from '@playwright/test';

async function openPanel(page, isMobile) {
  if (isMobile && !(await page.locator('#sidePanel').evaluate((el) => el.classList.contains('is-open')))) {
    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#sidePanel')).toHaveClass(/is-open/);
  }
}

const state = (page) => page.evaluate(() => window.__orchard.getState());

async function setSize(page, rows, cols) {
  for (let i = 0; i < rows; i += 1) await page.locator('[data-step="rows"][data-d="1"]').click();
  for (let i = 0; i < cols - 1; i += 1) await page.locator('[data-step="cols"][data-d="1"]').click();
}

test.describe('orchard orders 3D array orchard', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(90000);
    await page.addInitScript(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'dark');
      localStorage.removeItem('kidslab.orchard-orders');
      localStorage.removeItem('kidslab.progress.orchard-orders');
      sessionStorage.setItem('kidslab.demo.seen.orchard-orders', '1');
    });
    await page.goto('/courseware/orchard-orders/');
    await page.waitForFunction(() => Boolean(window.__orchard));
  });

  test('plants a matching rectangle and rejects a wrong count', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile';
    expect(await page.evaluate(() => window.__orchard.webgl())).toBe(true);
    await openPanel(page, isMobile);
    await expect(page.locator('#orderText')).toContainText('12');

    await setSize(page, 2, 5);
    await expect(page.locator('#rowsOut')).toHaveText('2');
    await expect(page.locator('#colsOut')).toHaveText('5');
    await page.locator('#plantBtn').click();
    await expect(page.locator('#status')).toContainText('10');
    expect((await state(page)).stage).toBe('draw');

    await page.locator('[data-step="cols"][data-d="1"]').click();
    await expect(page.locator('#colsOut')).toHaveText('6');
    await page.locator('#plantBtn').click();
    expect((await state(page)).planted[0].total).toBe(12);
    await page.locator('#waterBtn').click();
    await expect.poll(async () => (await state(page)).stage).toBe('done');
    await expect(page.locator('#status')).toContainText('2×6=12');
    await page.locator('#rotateBtn').click();
    expect((await state(page)).rotated).toBe(true);
  });

  test('runs the 5-step guided demo and restores the previous state', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile';
    await openPanel(page, isMobile);
    await setSize(page, 3, 4);
    await page.locator('#plantBtn').click();
    const before = await state(page);
    expect(before.planted[0].total).toBe(12);

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await expect(page.locator('#demoWhat')).not.toHaveText('');
    await expect(page.locator('#demoHow')).not.toHaveText('');
    for (const n of ['2 / 5', '3 / 5', '4 / 5', '5 / 5']) {
      await page.locator('#demoNextBtn').click();
      await expect(page.locator('#demoBadge')).toHaveText(n);
    }
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    const after = await state(page);
    expect(after.demo).toBe(false);
    expect(after.order.n).toBe(before.order.n);
    expect(after.planted[0].total).toBe(12);
    expect(after.stage).toBe(before.stage);
  });

  test('switches language without leftover Chinese labels', async ({ page }) => {
    await page.locator('#langBtn').click();
    await expect(page.locator('#orderText')).toContainText('12 apples');
    const leftovers = await page.evaluate(() => (document.body.innerText.match(/[\u4e00-\u9fff]+/g) || []).filter((s) => s !== '中'));
    expect(leftovers).toEqual([]);
  });

  test('keeps the scene inside the viewport without horizontal overflow', async ({ page }) => {
    const layout = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    }));
    expect(layout.width).toBeLessThanOrEqual(layout.viewportWidth + 1);
    expect(layout.height).toBeLessThanOrEqual(layout.viewportHeight + 1);
  });
});
