import { test, expect } from '@playwright/test';

const URL = '/courseware/solar-explorer/';
const KEY = 'kidslab.solar-explorer.';

async function ensurePanelOpen(page) {
  if (await page.locator('#panelHandle').getAttribute('aria-expanded') === 'true') return;
  await page.locator('#panelHandle').click();
  await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'true');
}
async function ensurePanelClosed(page) {
  if (await page.locator('#panelHandle').getAttribute('aria-expanded') === 'false') return;
  await page.locator('#panelHandle').click();
  await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'false');
}
const chip = (page, id) => page.locator('.pchip[data-planet="' + id + '"]');
const stats = (page) => page.evaluate(() => window.__solar.stats());

test.describe('Solar System orrery (Three.js)', () => {
  test.describe.configure({ timeout: 240000 });

  let errors;
  test.beforeEach(async ({ page }) => {
    errors = [];
    page.on('pageerror', (error) => errors.push('pageerror: ' + error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push('console: ' + message.text());
    });
    await page.addInitScript((key) => {
      const flag = 'kidslab.e2e.solar.initialized';
      if (sessionStorage.getItem(flag)) return;
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'dark');
      localStorage.setItem(key + 'music', '0');
      localStorage.setItem(key + 'sfx', '0');
      localStorage.removeItem(key + 'notebook');
      localStorage.removeItem(key + 'settings');
      localStorage.removeItem('kidslab.progress.solar-explorer');
      sessionStorage.setItem(flag, 'true');
    }, KEY);
    await page.goto(URL);
    await expect(page.locator('#loading')).toBeHidden();
    await expect.poll(() => page.evaluate(() => Boolean(window.__solar))).toBe(true);
  });
  test.afterEach(() => {
    expect(errors, 'no console or page errors').toEqual([]);
  });

  test('full-screen 3D stage, labels and default layout', async ({ page, isMobile }) => {
    const box = await page.locator('#scene').boundingBox();
    const vp = page.viewportSize();
    expect(Math.round(box.width)).toBe(vp.width);
    expect(Math.round(box.height)).toBe(vp.height);
    await expect(page.locator('.plabel')).toHaveCount(9);
    await expect(page.locator('#focusVal')).toHaveText('全景');
    await expect(page.locator('#speedOut')).toHaveText('每秒 20 天');
    await expect(page.locator('.pchip')).toHaveCount(8);
    await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', isMobile ? 'false' : 'true');
    await expect(page.locator('[data-view="overview"]')).toHaveAttribute('aria-pressed', 'true');
    // the clock runs on real deltaTime
    const d0 = (await stats(page)).days;
    await expect.poll(async () => (await stats(page)).days).toBeGreaterThan(d0 + 1);
    await expect(page.locator('#dateVal')).toHaveText(/\d{4}年\d{1,2}月\d{1,2}日/);
  });

  test('focus a planet from chips and from the 3D scene, then return to a view preset', async ({ page, isMobile }) => {
    await chip(page, 'saturn').click();
    await expect(chip(page, 'saturn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#focusVal')).toHaveText('土星');
    await expect(page.locator('#coach')).toContainText('记录本 +1（1/3）');
    await expect(page.locator('[data-view="overview"]')).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(async () => (await stats(page)).goal, { timeout: 30000 }).toBe(false);
    if (isMobile) {
      await expect(page.locator('#mini')).toBeVisible();
      await expect(page.locator('#miniName')).toHaveText('土星');
      await page.locator('#miniOpen').click();
      await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'true');
    }
    await ensurePanelOpen(page);
    await expect(page.locator('#archName')).toHaveText('土星');
    await expect(page.locator('#archStats')).toContainText('9.54 AU');
    await expect(page.locator('#archStats')).toContainText('274 颗');
    await expect(page.locator('#archStats')).toContainText('开普勒算出 29.5 年');

    // pause so the target stays put, go back to the top view, then click Jupiter in 3D
    await page.locator('#speedRange').fill('0');
    await page.locator('[data-view="top"]').click();
    await expect(page.locator('[data-view="top"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#focusVal')).toHaveText('全景');
    await expect.poll(async () => (await stats(page)).goal, { timeout: 30000 }).toBe(false);
    if (isMobile) await ensurePanelClosed(page);
    const p = await page.evaluate(() => window.__solar.planetScreen('jupiter'));
    expect(p).toBeTruthy();
    await page.mouse.click(p.x, p.y);
    await expect(page.locator('#focusVal')).toHaveText('木星');
    await expect(page.locator('#nbProgress')).toHaveText('2/3');
  });

  test('time speed slider pauses, idles the renderer and speeds up', async ({ page }) => {
    await ensurePanelOpen(page);
    await page.locator('#speedRange').fill('0');
    await expect(page.locator('#speedOut')).toHaveText('时间暂停');
    await expect(page.locator('#speedHud')).toHaveText('暂停');
    await expect(page.locator('#coach')).toContainText('时间停住了');
    // paused + camera still → the render loop stops redrawing
    await expect.poll(async () => (await stats(page)).idleFor, { timeout: 20000 }).toBeGreaterThan(800);
    const a = await stats(page);
    await page.waitForTimeout(1200);
    const b = await stats(page);
    expect(b.renders).toBe(a.renders);
    expect(b.days).toBe(a.days);
    expect(b.frames).toBeGreaterThan(a.frames);

    await page.locator('#speedRange').fill('3');
    await expect(page.locator('#speedOut')).toHaveText('每秒 100 天');
    await expect.poll(async () => (await stats(page)).days, { timeout: 20000 }).toBeGreaterThan(b.days + 5);
    await expect.poll(async () => (await stats(page)).renders).toBeGreaterThan(b.renders);

    await page.locator('#speedRange').fill('1');
    await expect(page.locator('#speedOut')).toHaveText('每秒 4 天');
    await page.reload();
    await expect(page.locator('#speedHud')).toHaveText('4 天/秒');
  });

  test('true-size scale shows Jupiter about 11 times wider than Earth and persists', async ({ page }) => {
    await ensurePanelOpen(page);
    const ratio = () => page.evaluate(() => window.__solar.radiusOf('jupiter') / window.__solar.radiusOf('earth'));
    expect(await ratio()).toBeLessThan(5);
    await page.locator('[data-scale="true"]').click();
    await expect(page.locator('[data-scale="true"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#scaleNote')).toContainText('109 倍');
    await expect.poll(ratio, { timeout: 20000 }).toBeGreaterThan(11.1);
    expect(await ratio()).toBeLessThan(11.3);
    await page.reload();
    await expect(page.locator('[data-scale="true"]')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(ratio, { timeout: 20000 }).toBeGreaterThan(11.1);
    await ensurePanelOpen(page);
    await page.locator('[data-scale="view"]').click();
    await expect.poll(ratio, { timeout: 20000 }).toBeLessThan(5);
  });

  test('orbit and label toggles', async ({ page }) => {
    await ensurePanelOpen(page);
    await page.locator('#labelsBtn').click();
    await expect(page.locator('#labelsBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#labels')).toBeHidden();
    await page.locator('#orbitsBtn').click();
    await expect(page.locator('#orbitsBtn')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#labelsBtn').click();
    await expect(page.locator('#labels')).toBeVisible();
    await page.locator('#todayBtn').click();
    await expect(page.locator('#coach')).toContainText('回到今天');
  });

  test('bilingual UI and deep-space / star-chart themes', async ({ page }) => {
    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('.bar__title span')).toHaveText('Solar System Tour');
    await expect(chip(page, 'jupiter')).toContainText('Jupiter');
    await expect(page.locator('.plabel[data-body="neptune"]')).toHaveText('Neptune');
    await chip(page, 'venus').click();
    await ensurePanelOpen(page);
    await expect(page.locator('#archFact')).toContainText('spins backwards');
    await expect(page.locator('#archStats')).toContainText('(backwards)');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect.poll(() => page.evaluate(() => localStorage.getItem('kidslab.theme'))).toBe('light');
    await page.locator('#langBtn').click();
    await expect(page.locator('#archName')).toHaveText('金星');
    await expect(page.locator('#archFact')).toContainText('倒着自转');
  });

  test('explorer notebook: dedupe, unlock prompts, persist, clear and recover from bad data', async ({ page }) => {
    for (const id of ['earth', 'earth', 'mars']) await chip(page, id).click();
    await ensurePanelOpen(page);
    await expect(page.locator('#nbProgress')).toHaveText('2/3');
    await expect(page.locator('#lessonWrap')).toBeHidden();
    await expect(page.locator('#nbHint')).toContainText('再去 1 颗');
    await chip(page, 'uranus').click();
    await expect(page.locator('#nbProgress')).toHaveText('3/3');
    await expect(page.locator('#coach')).toContainText('已经探索 3 颗行星');
    await expect(page.locator('#lessonWrap')).toBeVisible();
    await expect(page.locator('#lessonBody [data-prompt]')).toHaveCount(3);
    await expect(page.locator('#lessonBody [data-prompt="tilt"]')).toContainText('天王星');
    await expect(page.locator('.nb__item.is-seen')).toHaveCount(3);
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('kidslab.progress.solar-explorer') || '{}').status)).toBe('completed');

    await page.reload();
    await ensurePanelOpen(page);
    await expect(page.locator('#nbProgress')).toHaveText('3/3');
    await expect(page.locator('#lessonWrap')).toBeVisible();

    await page.locator('#nbClear').click();
    await expect(page.locator('#nbProgress')).toHaveText('0/3');
    await expect(page.locator('#lessonWrap')).toBeHidden();
    await expect(page.locator('#nbClear')).toBeHidden();

    // corrupted storage must not break the lab
    await page.evaluate((key) => {
      localStorage.setItem(key + 'notebook', '{not json');
      localStorage.setItem(key + 'settings', '"oops"');
    }, KEY);
    await page.reload();
    await ensurePanelOpen(page);
    await expect(page.locator('#nbProgress')).toHaveText('0/3');
    await expect(page.locator('#speedOut')).toHaveText('每秒 20 天');
    await chip(page, 'neptune').click();
    await expect(page.locator('#nbProgress')).toHaveText('1/3');
  });
});
