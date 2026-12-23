import { test, expect } from '@playwright/test';

const URL = '/courseware/function-grapher/';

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

function overlaps(a, b) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

test.describe('function grapher 3D observatory', () => {
  // software WebGL on a busy runner is slow; same budget as the other heavy Three.js labs
  test.describe.configure({ timeout: 240000 });

  let errors;
  test.beforeEach(async ({ page }) => {
    errors = [];
    page.on('pageerror', (error) => errors.push('pageerror: ' + error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push('console: ' + message.text());
    });
    await page.addInitScript(() => {
      const key = 'kidslab.e2e.function-grapher.initialized';
      if (sessionStorage.getItem(key)) return;
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.setItem('kidslab.function-grapher.music', '0');
      localStorage.setItem('kidslab.function-grapher.sfx', '0');
      for (const k of ['records', 'params', 'family']) localStorage.removeItem('kidslab.function-grapher.' + k);
      localStorage.removeItem('kidslab.progress.function-grapher');
      sessionStorage.setItem(key, 'true');
    });
    await page.goto(URL);
    await expect(page.locator('#eqText')).toHaveText('y = 0.5x + 1');
  });

  test('boots a full-screen 3D stage with zero errors and no scrollbars', async ({ page }) => {
    await expect(page.locator('#nogl')).toBeHidden();
    const canvas = page.locator('#scene');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    const vp = page.viewportSize();
    expect(box.width).toBeGreaterThanOrEqual(vp.width - 1);
    expect(box.height).toBeGreaterThanOrEqual(vp.height - 1);
    const size = await canvas.evaluate((el) => ({ w: el.width, h: el.height, gl: Boolean(el.getContext('webgl2') || el.getContext('webgl')) }));
    expect(size.w).toBeGreaterThan(200);
    expect(size.h).toBeGreaterThan(200);
    expect(size.gl).toBe(true);
    await expect(page.locator('#coach')).toContainText('旋钮');
    await expect(page.locator('[data-family="linear"]')).toHaveAttribute('aria-pressed', 'true');
    const overflow = await page.evaluate(() => ({
      x: document.documentElement.scrollWidth - innerWidth,
      y: document.documentElement.scrollHeight - innerHeight,
    }));
    expect(overflow.x).toBeLessThanOrEqual(0);
    expect(overflow.y).toBeLessThanOrEqual(0);
    for (const view of ['front', 'top', 'oblique']) await page.locator('[data-view="' + view + '"]').click();
    await page.waitForTimeout(1200);
    expect(errors).toEqual([]);
  });

  test('switching families and turning knobs reshapes the track, including degenerate cases', async ({ page }) => {
    await ensurePanelOpen(page);
    await page.locator('#param-k').fill('-2');
    await expect(page.locator('#eqText')).toHaveText('y = −2x + 1');
    await expect(page.locator('#keyList')).toContainText('x = 0.5');
    await page.locator('#param-k').fill('0');
    await expect(page.locator('#note')).toContainText('常函数');

    await page.locator('[data-family="quadratic"]').click();
    await expect(page.locator('[data-family="quadratic"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#coach')).toContainText('喷泉');
    await expect(page.locator('#eqText')).toHaveText('y = −0.5x² + 3');
    await expect(page.locator('#keyList')).toContainText('(0, 3)');
    await page.locator('#param-h').fill('2');
    await expect(page.locator('#keyList')).toContainText('(2, 3)');
    await page.locator('#formBtn').click();
    await expect(page.locator('#eqText')).toHaveText('y = −0.5x² + 2x + 1');
    await page.locator('#param-a').fill('0');
    await expect(page.locator('#note')).toContainText('a = 0 时不再是二次函数');

    await page.locator('[data-family="sine"]').click();
    await expect(page.locator('#formBtn')).toBeHidden();
    await expect(page.locator('#eqText')).toHaveText('y = 2sin(x)');
    // φ runs in π/12 notches: 3 notches = π/4
    await page.locator('#param-phi').fill('3');
    await expect(page.locator('#val-phi')).toHaveText('π/4');
    await page.locator('#param-A').fill('0');
    await expect(page.locator('#note')).toContainText('没有最小正周期');

    // knob values survive a reload, and the family remembers its own settings
    await page.reload();
    await expect(page.locator('#eqText')).toHaveText('y = 0');
    await ensurePanelOpen(page);
    await page.locator('[data-family="linear"]').click();
    await expect(page.locator('#eqText')).toHaveText('y = 1');
    expect(errors).toEqual([]);
  });

  test('ghost track compares, notebook records and closes the loop', async ({ page }) => {
    await ensurePanelOpen(page);
    await page.locator('[data-family="quadratic"]').click();
    await page.locator('#ghostBtn').click();
    await expect(page.locator('#ghostBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#coach')).toContainText('幽灵轨锁好了');
    await expect(page.locator('#ghostInfo')).toContainText('完全重合');
    await page.locator('#param-h').fill('1.5');
    await expect(page.locator('#ghostInfo')).toContainText('h 0 → 1.5');
    await expect(page.locator('#ghostInfo')).toContainText('右移 1.5');
    await expect(page.locator('.param__ghost')).toContainText('0');

    await page.locator('#recordBtn').click();
    await expect(page.locator('#logBody tr')).toHaveCount(1);
    await expect(page.locator('#logBody')).toContainText('开口朝下');
    await expect(page.locator('#logBody')).toContainText('顶点 (1.5, 3)');
    // the same settings twice are refused, not duplicated
    await page.locator('#recordBtn').click();
    await expect(page.locator('#coach')).toContainText('已经记过');
    await expect(page.locator('#logBody tr')).toHaveCount(1);

    await page.locator('#param-a').fill('1');
    await page.locator('#recordBtn').click();
    await expect(page.locator('#lessonWrap')).toBeVisible();
    await page.locator('#param-k').fill('-2');
    await page.locator('#recordBtn').click();
    await expect(page.locator('#logBody tr')).toHaveCount(3);
    await expect(page.locator('#coach')).toContainText('3 组');
    await expect(page.locator('#lessonBody')).toBeVisible();
    const progress = await page.evaluate(() => JSON.parse(localStorage.getItem('kidslab.progress.function-grapher')));
    expect(progress.status).toBe('completed');

    // ghost release
    await page.locator('#ghostBtn').click();
    await expect(page.locator('#ghostBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#ghostInfo')).toBeHidden();

    // notebook survives reload and can be cleared
    await page.reload();
    await ensurePanelOpen(page);
    await expect(page.locator('#logBody tr')).toHaveCount(3);
    await page.locator('#clearBtn').click();
    await expect(page.locator('#logEmpty')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('probe bead reads coordinates and slope, and glides along the track', async ({ page }) => {
    await ensurePanelOpen(page);
    await page.locator('[data-family="quadratic"]').click();
    await page.locator('#probeRange').fill('0');
    await expect(page.locator('#xVal')).toHaveText('0');
    await expect(page.locator('#yVal')).toHaveText('3');
    await expect(page.locator('#slopeVal')).toHaveText('0');
    await page.locator('#probeRange').fill('2');
    await expect(page.locator('#yVal')).toHaveText('1');
    await expect(page.locator('#slopeVal')).toHaveText('-2');

    await page.locator('#glideBtn').click();
    await expect(page.locator('#glideBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(async () => page.locator('#xVal').textContent(), { timeout: 10000 }).not.toBe('2');
    await page.locator('#glideBtn').click();
    await expect(page.locator('#glideBtn')).toHaveAttribute('aria-pressed', 'false');
    const x = Number(await page.locator('#xVal').textContent());
    expect(x).toBeGreaterThanOrEqual(-6);
    expect(x).toBeLessThanOrEqual(6);
    expect(errors).toEqual([]);
  });

  test('language and theme switch instantly without breaking the stage', async ({ page }) => {
    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('[data-family="quadratic"]')).toContainText('Fountain arc');
    await expect(page.locator('#coach')).toContainText('knob');
    await expect(page.locator('#recordBtn')).toContainText('Jot it down');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#eqText')).toHaveText('y = 0.5x + 1');
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#soundBtn').click();
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => localStorage.getItem('kidslab.function-grapher.sfx'))).toBe('1');
    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(page.locator('[data-family="quadratic"]')).toContainText('喷泉抛物线');
    await page.waitForTimeout(600);
    expect(errors).toEqual([]);
  });

  test('panel collapses without covering the HUD or coach', async ({ page }) => {
    const vp = page.viewportSize();
    const mobile = vp.width < 761;
    await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', mobile ? 'false' : 'true');
    await ensurePanelClosed(page);
    await expect(page.locator('#panelBody')).toBeHidden();
    const panel = await page.locator('#panel').boundingBox();
    for (const sel of ['.hud', '#coach', '.bar']) {
      const other = await page.locator(sel).boundingBox();
      expect(overlaps(panel, other), sel).toBe(false);
    }
    expect(panel.y + panel.height).toBeLessThanOrEqual(vp.height);
    if (mobile) expect(panel.height).toBeLessThan(vp.height * 0.36);
    await ensurePanelOpen(page);
    await expect(page.locator('#panelBody')).toBeVisible();
    const open = await page.locator('#panel').boundingBox();
    expect(open.y + open.height).toBeLessThanOrEqual(vp.height + 1);
    if (!mobile) {
      for (const sel of ['.hud', '#coach']) {
        expect(overlaps(open, await page.locator(sel).boundingBox()), sel).toBe(false);
      }
    }
    expect(errors).toEqual([]);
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

    // pre-demo state: sine family
    await ensurePanelOpen(page);
    await page.locator('[data-family="sine"]').click();
    await expect(page.locator('[data-family="sine"]')).toHaveAttribute('aria-pressed', 'true');
    const eqBefore = await page.locator('#eqText').textContent();
    const stored = () => page.evaluate(() => JSON.stringify(['params', 'family', 'records'].map((k) => localStorage.getItem('kidslab.function-grapher.' + k)).concat([localStorage.getItem('kidslab.progress.function-grapher')])));
    const before = await stored();
    if (isMobile) await ensurePanelClosed(page);

    await expect(page.locator('#demoBtn')).toContainText('完整演示');
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBtn')).toContainText('退出演示');
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');
    await expect(page.locator('#eqText')).toHaveText('y = 0.5x + 1');
    if (isMobile) await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'false');
    await page.waitForTimeout(1800);
    await noOverlap();

    // pause auto-advance (tap the demo card) so slow software rendering cannot race the manual steps
    await page.locator('#demoTitle').click();
    await expect(page.locator('#demoHint')).toContainText('已暂停');
    await page.locator('#langBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('Step 1 / 5');
    await expect(page.locator('#demoBtn')).toContainText('Exit Demo');
    await expect(page.locator('#demoWhat')).toContainText('observatory');
    await page.locator('#langBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
    await expect(page.locator('#eqText')).toHaveText('y = 2x + 1');
    await expect(page.locator('#demoHint')).toContainText('已暂停');
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');
    await expect(page.locator('#eqText')).toHaveText('y = 0.5x + 1');
    await page.locator('#demoNextBtn').click();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 5');
    await expect(page.locator('#eqText')).toHaveText('y = 2x − 2');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 4 / 5');
    await expect(page.locator('[data-family="quadratic"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 5 / 5');
    await expect(page.locator('[data-family="sine"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#demoNextBtn')).toContainText('开始探索');
    await page.waitForTimeout(8500);
    await expect(page.locator('#demoBadge')).toHaveText('步骤 5 / 5');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#demoBtn')).toContainText('完整演示');
    await expect(page.locator('[data-family="sine"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#eqText')).toHaveText(eqBefore ?? '');
    expect(await stored()).toBe(before);

    // auto-advance
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5', { timeout: 12000 });

    // handover: switching family pauses but keeps the card and the user's choice
    if (isMobile) {
      // on phones the open bottom drawer sits under the demo card; use a view preset as the handover action
      await page.locator('[data-view="top"]').click();
    } else {
      await ensurePanelOpen(page);
      await page.locator('[data-family="quadratic"]').click();
      await expect(page.locator('[data-family="quadratic"]')).toHaveAttribute('aria-pressed', 'true');
    }
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoHint')).toContainText('已暂停');
    await page.waitForTimeout(8500);
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
    if (!isMobile) await expect(page.locator('[data-family="quadratic"]')).toHaveAttribute('aria-pressed', 'true');

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('[data-family="sine"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#eqText')).toHaveText(eqBefore ?? '');
    expect(await stored()).toBe(before);
    expect(errors).toEqual([]);
  });
});
