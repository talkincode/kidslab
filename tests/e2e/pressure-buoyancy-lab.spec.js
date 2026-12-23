import { test, expect } from '@playwright/test';

const URL = '/courseware/pressure-buoyancy-lab/';
const KEY = 'kidslab.pressure-buoyancy-lab.';
const readings = (page) => page.evaluate(() => window.__buoy.readings());
const state = (page) => page.evaluate(() => window.__buoy.state());

async function openPanel(page) {
  if (await page.locator('#panelHandle').getAttribute('aria-expanded') === 'true') return;
  await page.locator('#panelHandle').click();
  await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'true');
}
async function setRange(page, sel, value) {
  await page.locator(sel).evaluate((el, v) => { el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }, value);
}

test.describe('Pressure & buoyancy lab (Three.js)', () => {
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
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.setItem(key + 'music', '0');
      localStorage.setItem(key + 'sfx', '0');
    }, KEY);
    await page.goto(URL);
    await expect.poll(() => page.evaluate(() => Boolean(window.__buoy))).toBe(true);
  });
  test.afterEach(() => {
    expect(errors, 'no console or page errors').toEqual([]);
  });

  test('full-screen stage; lowering the block shows F_b = G - F_pull = G_displaced', async ({ page, isMobile }) => {
    const box = await page.locator('#scene').boundingBox();
    const vp = page.viewportSize();
    expect(Math.round(box.width)).toBe(vp.width);
    expect(Math.round(box.height)).toBe(vp.height);
    await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', isMobile ? 'false' : 'true');
    await openPanel(page);
    await setRange(page, '#immRange', 3);
    let r = await readings(page);
    expect(r.buoyancy).toBeGreaterThan(0);
    expect(Math.abs(r.apparentLoss - r.overflow)).toBeLessThan(1e-9);
    await setRange(page, '#immRange', 12);
    r = await readings(page);
    expect(r.displacedVolume).toBeCloseTo(100, 6);
    await expect(page.locator('#springVal')).toHaveText('1.67 N');
    await expect(page.locator('#buoyVal')).toHaveText('0.98 N');
  });

  test('materials, liquids, free float, probe, language and theme', async ({ page }) => {
    await openPanel(page);
    await page.locator('[data-mode="free"]').click();
    await page.locator('[data-mat="iron"]').click();
    await page.locator('[data-liq="mercury"]').click();
    await page.locator('#releaseBtn').click();
    await expect.poll(async () => (await state(page)).depth, { timeout: 20000 }).toBeGreaterThan(2);
    await page.waitForTimeout(6000);
    let r = await readings(page);
    expect(r.outcome).toBe('float');
    expect(Math.abs(r.buoyancy - r.weight)).toBeLessThan(0.01);
    await page.locator('#liftBtn').click();
    expect((await state(page)).released).toBe(false);
    await page.locator('[data-mat="ice"]').click();
    await page.locator('[data-liq="oil"]').click();
    await page.locator('#releaseBtn').click();
    await expect.poll(async () => (await state(page)).bottom, { timeout: 20000 }).toBe(true);
    await setRange(page, '#probeRange', 10);
    r = await readings(page);
    expect(r.pressure).toBeCloseTo(0.8 * 980, 6);
    await page.locator('#langBtn').click();
    await expect(page.locator('[data-mode="free"]')).toContainText('Free float');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('guided demo walks through immersion, float/sink and pressure probe', async ({ page }) => {
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');
    await expect(page.locator('#demoWhatText')).not.toBeEmpty();
    await expect(page.locator('#demoPlayText')).not.toBeEmpty();

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('2 / 5');
    await expect.poll(async () => (await state(page)).immersion, { timeout: 6000 }).toBeGreaterThan(0.5);

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('3 / 5');
    expect((await state(page)).material).toBe('iron');
    expect((await state(page)).liquid).toBe('mercury');
    expect((await state(page)).released).toBe(true);

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('4 / 5');
    expect((await state(page)).material).toBe('ice');
    expect((await state(page)).liquid).toBe('oil');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('5 / 5');
    await expect.poll(async () => (await state(page)).probe, { timeout: 6000 }).toBeGreaterThan(2);

    await page.locator('#langBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('Step 5 / 5');

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
  });
});
