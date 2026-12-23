import { test, expect } from '@playwright/test';

const URL = '/courseware/induction-lab/';
const KEY = 'kidslab.induction-lab.';
const state = (page) => page.evaluate(() => window.__induction.state());

async function openPanel(page) {
  if (await page.locator('#panelHandle').getAttribute('aria-expanded') === 'true') return;
  await page.locator('#panelHandle').click();
  await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'true');
}

test.describe('Electromagnetic induction lab (Three.js)', () => {
  test.describe.configure({ timeout: 120000 });
  let errors;
  test.beforeEach(async ({ page }) => {
    errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    await page.addInitScript((key) => {
      if (sessionStorage.getItem('kidslab.e2e.init')) return;
      sessionStorage.setItem('kidslab.e2e.init', '1');
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'dark');
      localStorage.setItem(key + 'music', '0');
      localStorage.setItem(key + 'sfx', '0');
    }, KEY);
    await page.goto(URL);
    await expect.poll(() => page.evaluate(() => Boolean(window.__induction))).toBe(true);
  });
  test.afterEach(() => {
    expect(errors, 'no console or page errors').toEqual([]);
  });

  test('full-screen stage, HUD and quick insert / pull-out give opposite deflections', async ({ page, isMobile }) => {
    const box = await page.locator('#scene').boundingBox();
    const vp = page.viewportSize();
    expect(Math.round(box.width)).toBe(vp.width);
    expect(Math.round(box.height)).toBe(vp.height);
    await expect(page.locator('#fluxVal')).toContainText('mWb');
    await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', isMobile ? 'false' : 'true');
    await openPanel(page);
    const peak = async (btn) => {
      await page.locator(btn).click();
      let best = 0;
      for (let i = 0; i < 40; i += 1) {
        const s = await state(page);
        if (Math.abs(s.emf) > Math.abs(best)) best = s.emf;
        if (!s.pulse && i > 2) break;
        await page.waitForTimeout(25);
      }
      await page.waitForTimeout(700);
      return best;
    };
    const a = await peak('#insertBtn');
    const b = await peak('#extractBtn');
    expect(Math.abs(a)).toBeGreaterThan(0.01);
    expect(a * b).toBeLessThan(0);
    await expect.poll(async () => Math.abs((await state(page)).emf)).toBeLessThan(1e-4);
  });

  test('turns, area, flip, modes, records, language and theme', async ({ page }) => {
    await openPanel(page);
    await page.locator('[data-turns="400"]').click();
    expect((await state(page)).turns).toBe(400);
    await expect(page.locator('#turnsVal')).toHaveText('400');
    await page.locator('[data-area="large"]').click();
    expect((await state(page)).area).toBe('large');
    await page.locator('#flipBtn').click();
    expect((await state(page)).polarity).toBe(-1);
    await expect(page.locator('#poleVal')).toHaveText('N 朝右');
    await page.locator('[data-mode="oscillate"]').click();
    await expect(page.locator('#motionGroup')).toBeVisible();
    await expect.poll(async () => Math.abs((await state(page)).emf)).toBeGreaterThan(0.005);
    await page.locator('#runBtn').click();
    await expect(page.locator('#runBtn')).toHaveText('继续');
    await page.locator('[data-mode="generator"]').click();
    expect((await state(page)).mode).toBe('generator');
    await page.locator('#recordBtn').click();
    await expect(page.locator('#logList li')).toHaveCount(1);
    await page.locator('#langBtn').click();
    await expect(page.locator('[data-mode="generator"]')).toContainText('AC generator');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('dragging the 3D magnet changes its position', async ({ page, isMobile }) => {
    test.skip(isMobile, 'mouse drag checked on desktop');
    const p = await page.evaluate(() => window.__induction.magnetScreen());
    const x0 = (await state(page)).x;
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    for (let i = 1; i <= 12; i += 1) await page.mouse.move(p.x - i * 6, p.y, { steps: 1 });
    await page.mouse.up();
    expect((await state(page)).x).toBeLessThan(x0);
  });

  test('guided demo steps through apparatus, polarity, turns and AC generator', async ({ page }) => {
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');
    await expect(page.locator('#demoWhatText')).not.toBeEmpty();
    await expect(page.locator('#demoPlayText')).not.toBeEmpty();

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('2 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('3 / 5');
    expect((await state(page)).polarity).toBe(-1);

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('4 / 5');
    expect((await state(page)).turns).toBe(400);

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('5 / 5');
    expect((await state(page)).mode).toBe('generator');

    await page.locator('#langBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('Step 5 / 5');

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
  });
});
