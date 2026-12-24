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


  test('5-step bilingual guided demo: stepping, pause, mobile drawer, handover and clean restore', async ({ page, isMobile }) => {
    const overlaps = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
    const rects = () => page.evaluate(() => {
      const r = (sel) => { const el = document.querySelector(sel); if (!el || el.hidden || getComputedStyle(el).display === 'none') return null; const b = el.getBoundingClientRect(); return { left: b.left, top: b.top, right: b.right, bottom: b.bottom }; };
      return { card: r('#demoCard'), hud: r('.hud'), coach: r('.coach'), views: r('.views'), panel: r('#panel'), bar: r('.bar') };
    });
    const noOverlap = async () => {
      const b = await rects();
      for (const k of ['hud', 'coach', 'views', 'panel', 'bar']) {
        if (b[k]) expect(overlaps(b.card, b[k]), 'demoCard overlaps ' + k).toBe(false);
      }
      expect(b.card.left).toBeGreaterThanOrEqual(0);
      expect(b.card.right).toBeLessThanOrEqual(page.viewportSize().width);
    };

    // pre-demo state: focus Mars, fast time, true sizes, orbits off
    await chip(page, 'mars').click();
    await ensurePanelOpen(page);
    await page.locator('#speedRange').fill('3');
    await page.locator('[data-scale="true"]').click();
    await page.locator('#orbitsBtn').click();
    await expect(page.locator('#nbProgress')).toHaveText('1/3');
    const stored = () => page.evaluate((key) => JSON.stringify([localStorage.getItem(key + 'settings'), localStorage.getItem(key + 'notebook'), localStorage.getItem('kidslab.progress.solar-explorer')]), KEY);
    const before = await stored();
    if (isMobile) await ensurePanelClosed(page);

    await expect(page.locator('#demoBtn')).toContainText('完整演示');
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBtn')).toContainText('退出演示');
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');
    await expect(page.locator('#focusVal')).toHaveText('全景');
    await expect(page.locator('[data-scale="view"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#orbitsBtn')).toHaveAttribute('aria-pressed', 'true');
    if (isMobile) await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'false');
    await page.waitForTimeout(1800);
    await noOverlap();

    // pause auto-advance (tap the demo card) so slow software rendering cannot race the manual steps
    await page.locator('#demoTitle').click();
    await expect(page.locator('#demoHint')).toContainText('已暂停');

    // bilingual switch updates badge and card
    await page.locator('#langBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('Step 1 / 5');
    await expect(page.locator('#demoBtn')).toContainText('Exit Demo');
    await expect(page.locator('#demoWhat')).toContainText('orrery');
    await page.locator('#langBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');

    // manual next pauses auto-advance
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
    await expect(page.locator('#focusVal')).toHaveText('地球');
    await expect(page.locator('#demoHint')).toContainText('已暂停');
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');
    await page.locator('#demoNextBtn').click();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 5');
    await expect(page.locator('[data-view="side"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-tilt="3"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#eclipticBtn')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 4 / 5');
    await expect(page.locator('[data-view="sun"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#baryBtn')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 5 / 5');
    await expect(page.locator('.mode[data-frame="galaxy"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-view="helix"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#demoNextBtn')).toContainText('开始探索');
    await expect(page.locator('#focusVal')).toHaveText('全景');
    // demo visits never touch the notebook
    await expect(page.locator('#nbProgress')).toHaveText('1/3');
    await page.waitForTimeout(8500);
    await expect(page.locator('#demoBadge')).toHaveText('步骤 5 / 5');

    // finish restores the pre-demo state without polluting storage
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#demoBtn')).toContainText('完整演示');
    await expect(page.locator('#focusVal')).toHaveText('火星');
    await expect(page.locator('#speedOut')).toHaveText('每秒 100 天');
    await expect(page.locator('[data-scale="true"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#orbitsBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#nbProgress')).toHaveText('1/3');
    await expect(page.locator('.mode[data-frame="helio"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-tilt="1"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#eclipticBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#baryBtn')).toHaveAttribute('aria-pressed', 'false');
    expect(await stored()).toBe(before);

    // auto-advance after the painted frames
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5', { timeout: 12000 });

    // user interaction takes over: pauses auto-advance but keeps the card
    await ensurePanelOpen(page);
    await chip(page, 'jupiter').click();
    await expect(page.locator('#focusVal')).toHaveText('木星');
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoHint')).toContainText('已暂停');
    await page.waitForTimeout(8500);
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
    await expect(page.locator('#focusVal')).toHaveText('木星');

    // exit restores again
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#focusVal')).toHaveText('火星');
    await expect(page.locator('#speedOut')).toHaveText('每秒 100 天');
    await expect(page.locator('#nbProgress')).toHaveText('1/3');
    expect(await stored()).toBe(before);
  });

  test('orbital inclination: side view, 1×/3× tilt scale, ecliptic plane toggle and archive values', async ({ page, isMobile }) => {
    await ensurePanelOpen(page);
    await expect(page.locator('#inclVal')).toContainText('7°');
    await expect(page.locator('[data-tilt="1"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#eclipticBtn')).toHaveAttribute('aria-pressed', 'false');
    if (isMobile) await ensurePanelClosed(page);
    await page.locator('[data-view="side"]').click();
    await ensurePanelOpen(page);
    await expect(page.locator('[data-view="side"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#coach')).toContainText('并不在同一个平面');
    await page.locator('[data-tilt="3"]').click();
    await expect(page.locator('[data-tilt="3"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#coach')).toContainText('3 倍');
    await expect.poll(() => page.evaluate(() => window.__solar.tiltScale)).toBe(3);
    await page.locator('#eclipticBtn').click();
    await expect(page.locator('#eclipticBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => window.__solar.ecliptic)).toBe(true);
    await chip(page, 'mercury').click();
    await ensurePanelOpen(page);
    await expect(page.locator('#archStats')).toContainText('轨道倾角（相对黄道）');
    await expect(page.locator('#archStats')).toContainText('7°');
    await expect(page.locator('#inclVal')).toContainText('7°');
    await chip(page, 'venus').click();
    await expect(page.locator('#archStats')).toContainText('3.39°');
    await page.reload();
    await expect.poll(() => page.evaluate(() => window.__solar?.tiltScale)).toBe(3);
    await expect(page.locator('#eclipticBtn')).toHaveAttribute('aria-pressed', 'true');
    await ensurePanelOpen(page);
    await page.locator('[data-tilt="1"]').click();
    await expect.poll(() => page.evaluate(() => window.__solar.tiltScale)).toBe(1);
    await page.locator('#eclipticBtn').click();
    await expect(page.locator('#eclipticBtn')).toHaveAttribute('aria-pressed', 'false');
  });

  test('Sun close-up and Solar-System barycenter marker', async ({ page }) => {
    await page.locator('[data-view="sun"]').click();
    await expect(page.locator('[data-view="sun"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#coach')).toContainText('太阳近景');
    await ensurePanelOpen(page);
    await page.locator('#baryBtn').click();
    await expect(page.locator('#baryBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => window.__solar.barycenter)).toBe(true);
    await expect(page.locator('#coach')).toContainText('质心');
    const d = await page.evaluate(() => window.__solar.sunBaryDistance());
    expect(d).toBeGreaterThan(0);
    expect(d).toBeLessThan(2.3);
    await expect(page.locator('.notelabel[data-body="bary"]')).toHaveText('太阳系质心');
    await page.locator('#baryBtn').click();
    await expect(page.locator('#baryBtn')).toHaveAttribute('aria-pressed', 'false');
  });

  test('heliocentric ↔ galactic travel frame: helix view, camera presets and persistence', async ({ page }) => {
    await expect(page.locator('.mode[data-frame="helio"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.mode[data-frame="galaxy"]').click();
    await expect(page.locator('.mode[data-frame="galaxy"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.mode[data-frame="helio"]')).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => page.evaluate(() => window.__solar.frame)).toBe('galaxy');
    await expect(page.locator('#coach')).toContainText('银河前进');
    await expect(page.locator('[data-view="helix"]')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => window.__solar.frameBlend), { timeout: 20000 }).toBe(1);
    const x0 = await page.evaluate(() => window.__solar.sunWorldX());
    await expect.poll(() => page.evaluate(() => window.__solar.sunWorldX()), { timeout: 20000 }).toBeGreaterThan(x0 + 1);
    for (const v of ['side', 'top', 'overview', 'helix']) {
      await page.locator('[data-view="' + v + '"]').click();
      await expect(page.locator('[data-view="' + v + '"]')).toHaveAttribute('aria-pressed', 'true');
    }
    await page.reload();
    await expect(page.locator('.mode[data-frame="galaxy"]')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => window.__solar?.frame)).toBe('galaxy');
    await page.locator('.mode[data-frame="helio"]').click();
    await expect.poll(() => page.evaluate(() => window.__solar.frame)).toBe('helio');
    await expect.poll(() => page.evaluate(() => window.__solar.frameBlend), { timeout: 20000 }).toBe(0);
    await page.locator('[data-view="helix"]').click();
    await expect(page.locator('.mode[data-frame="galaxy"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.mode[data-frame="helio"]').click();
    await chip(page, 'mars').click();
    await expect(page.locator('#focusVal')).toHaveText('火星');
  });
});
