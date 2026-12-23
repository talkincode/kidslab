import { test, expect } from '@playwright/test';

const URL = '/courseware/cpu-lab/';
const KEY = 'kidslab.cpu-lab.';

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
async function setSpeed(page, value) {
  await ensurePanelOpen(page);
  await page.locator('#speedRange').fill(String(value));
  await expect(page.locator('#speedOut')).toHaveText(String(value));
}
async function micro(page) {
  await page.locator('#microBtn').click();
  await expect(page.locator('#microBtn')).toHaveAttribute('aria-busy', 'false', { timeout: 45000 });
}
async function runToHalt(page) {
  await page.locator('#autoBtn').click();
  await expect(page.locator('#phaseVal')).toHaveAttribute('data-phase', 'halted', { timeout: 150000 });
  await expect(page.locator('#autoBtn')).toHaveAttribute('aria-pressed', 'false');
}
async function clickPart(page, part) {
  const p = await page.evaluate((name) => window.__cpuScene?.partScreen(name), part);
  expect(p).toBeTruthy();
  await page.mouse.click(p.x, p.y);
}

test.describe('CPU lab 3D motherboard', () => {
  // software WebGL on a busy runner is slow; same budget as the other heavy Three.js labs
  test.describe.configure({ timeout: 360000 });

  let errors;
  test.beforeEach(async ({ page }) => {
    errors = [];
    page.on('pageerror', (error) => errors.push('pageerror: ' + error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push('console: ' + message.text());
    });
    await page.addInitScript((key) => {
      const flag = 'kidslab.e2e.cpu-lab.initialized';
      if (sessionStorage.getItem(flag)) return;
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.setItem(key + 'music', '0');
      localStorage.setItem(key + 'sfx', '0');
      for (const k of ['records', 'setup', 'speed', 'inputs.adder', 'inputs.countdown', 'inputs.multiply']) localStorage.removeItem(key + k);
      localStorage.removeItem('kidslab.progress.cpu-lab');
      sessionStorage.setItem(flag, 'true');
    }, KEY);
    await page.goto(URL);
    await expect(page.locator('#pcVal')).toHaveText('0');
  });

  test('boots a full-screen 3D board with zero errors, no scrollbars and a folded mobile drawer', async ({ page }) => {
    await expect(page.locator('#nogl')).toBeHidden();
    const canvas = page.locator('#scene');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    const vp = page.viewportSize();
    expect(box.width).toBeGreaterThanOrEqual(vp.width - 1);
    expect(box.height).toBeGreaterThanOrEqual(vp.height - 1);
    const size = await canvas.evaluate((el) => ({ w: el.width, h: el.height }));
    expect(size.w).toBeGreaterThan(200);
    expect(size.h).toBeGreaterThan(200);
    await expect.poll(() => page.evaluate(() => window.__cpuScene?.renders ?? 0)).toBeGreaterThan(2);
    await expect(page.locator('#phaseVal')).toHaveAttribute('data-phase', 'fetch');
    await expect(page.locator('#cycleVal')).toHaveText('0');
    await expect(page.locator('#coach')).toContainText(/微步|火箭倒计时/);
    await expect(page.locator('button[data-program="adder"]')).toHaveAttribute('aria-pressed', 'true');
    const expanded = await page.locator('#panelHandle').getAttribute('aria-expanded');
    expect(expanded).toBe(vp.width <= 760 ? 'false' : 'true');
    const overflow = await page.evaluate(() => ({
      x: document.documentElement.scrollWidth - innerWidth,
      y: document.documentElement.scrollHeight - innerHeight,
    }));
    expect(overflow.x).toBeLessThanOrEqual(0);
    expect(overflow.y).toBeLessThanOrEqual(0);
    for (const view of ['oblique', 'top', 'front']) {
      await page.locator('[data-view="' + view + '"]').click();
      await expect.poll(() => page.evaluate(() => window.__cpuScene.view)).toBe(view);
    }
    // the main controls stay reachable without opening the drawer
    for (const id of ['#microBtn', '#instrBtn', '#autoBtn', '#resetBtn']) await expect(page.locator(id)).toBeInViewport();
    await page.waitForTimeout(800);
    expect(errors).toEqual([]);
  });

  test('micro-steps walk fetch → decode → execute, then an instruction and auto-run finish the adder', async ({ page }) => {
    await setSpeed(page, 4);
    await ensurePanelClosed(page);
    await micro(page);
    await expect(page.locator('#phaseVal')).toHaveAttribute('data-phase', 'decode');
    await expect(page.locator('#coach')).toContainText('取指');
    await expect(page.locator('#pcVal')).toHaveText('1');
    await expect(page.locator('#cycleVal')).toHaveText('0');
    await micro(page);
    await expect(page.locator('#phaseVal')).toHaveAttribute('data-phase', 'execute');
    await expect(page.locator('#coach')).toContainText('译码');
    await micro(page);
    await expect(page.locator('#phaseVal')).toHaveAttribute('data-phase', 'fetch');
    await expect(page.locator('#cycleVal')).toHaveText('1');
    await expect(page.locator('#coach')).toContainText('ACC');

    // one whole instruction = three ticks
    await page.locator('#instrBtn').click();
    await expect(page.locator('#cycleVal')).toHaveText('2', { timeout: 60000 });
    await expect(page.locator('#phaseVal')).toHaveAttribute('data-phase', 'fetch');
    await expect(page.locator('#coach')).toContainText('5 + 3 = 8');

    await runToHalt(page);
    await expect(page.locator('#cycleVal')).toHaveText('5');
    await expect(page.locator('#coach')).toContainText('停机');
    await expect(page.locator('#microBtn')).toBeDisabled();
    await expect(page.locator('#instrBtn')).toBeDisabled();
    await ensurePanelOpen(page);
    await expect(page.locator('#memList li[data-addr="15"] .mem__txt')).toHaveText('8');
    await expect(page.locator('#logList li')).toHaveCount(1);
    await expect(page.locator('#logList li').first()).toContainText('5 + 3 → 8');
    await expect(page.locator('#logList li').first()).toContainText('5 个周期');

    // failure path: the same data again is not double-counted; reset brings the CPU back
    await page.locator('#resetBtn').click();
    await expect(page.locator('#microBtn')).toBeEnabled();
    await expect(page.locator('#cycleVal')).toHaveText('0');
    await expect(page.locator('#memList li[data-addr="15"] .mem__txt')).toHaveText('0');
    await runToHalt(page);
    await expect(page.locator('#coach')).toContainText('停机');
    await expect(page.locator('#logList li')).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('switching programs and editing memory data changes output, cycles and fills the notebook', async ({ page }) => {
    await setSpeed(page, 5);
    await page.locator('button[data-program="countdown"]').click();
    await expect(page.locator('button[data-program="countdown"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#coach')).toContainText('火箭倒计时');
    await ensurePanelOpen(page);
    await expect(page.locator('#memList li[data-addr="2"] .mem__txt')).toHaveText('JZ 7');
    // countdown from 1: 5·1 + 4 = 9 cycles
    for (let i = 0; i < 2; i += 1) await page.locator('.input[data-key="n"] [data-delta="-1"]').click();
    await expect(page.locator('#in-n')).toHaveText('1');
    await expect(page.locator('#memList li[data-addr="15"] .mem__txt')).toHaveText('1');
    await expect(page.locator('#coach')).toContainText('15 号格');
    await runToHalt(page);
    await expect(page.locator('#cycleVal')).toHaveText('9');
    await ensurePanelOpen(page);
    await expect(page.locator('#logList li').first()).toContainText('1 0');

    // mid-run edit resets the machine (failure → recovery), the program is untouched
    await page.locator('button[data-program="adder"]').click();
    await ensurePanelOpen(page);
    await page.locator('.input[data-key="a"] input[type="range"]').fill('40');
    await expect(page.locator('#in-a')).toHaveText('40');
    await micro(page);
    await page.locator('.input[data-key="b"] [data-delta="1"]').click();
    await expect(page.locator('#in-b')).toHaveText('4');
    await expect(page.locator('#cycleVal')).toHaveText('0');
    await expect(page.locator('#pcVal')).toHaveText('0');
    await expect(page.locator('#memList li[data-addr="0"] .mem__txt')).toHaveText('LOAD 13');
    await runToHalt(page);
    await ensurePanelOpen(page);
    await expect(page.locator('#logList li').first()).toContainText('40 + 4 → 44');
    await expect(page.locator('#lessonWrap')).toBeHidden();

    // Repeat-Add 3 × 1: 8·1 + 5 = 13 cycles
    await page.locator('button[data-program="multiply"]').click();
    await ensurePanelOpen(page);
    for (let i = 0; i < 3; i += 1) await page.locator('.input[data-key="b"] [data-delta="-1"]').click();
    await expect(page.locator('#in-b')).toHaveText('1');
    await runToHalt(page);
    await expect(page.locator('#cycleVal')).toHaveText('13');
    await ensurePanelOpen(page);
    await expect(page.locator('#logList li')).toHaveCount(3);
    await expect(page.locator('#lessonWrap')).toBeVisible();
    await expect(page.locator('#coach')).toContainText('观测小问题');
    await expect(page.locator('#lessonBody')).toBeVisible();
    await expect(page.locator('#lesson2')).toContainText('3 × 5');
    const progress = await page.evaluate(() => JSON.parse(localStorage.getItem('kidslab.progress.cpu-lab') || 'null'));
    expect(progress?.status).toBe('completed');

    // notebook and setup survive a reload; a corrupted notebook is repaired
    await page.reload();
    await ensurePanelOpen(page);
    await expect(page.locator('button[data-program="multiply"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#logList li')).toHaveCount(3);
    await page.evaluate((key) => localStorage.setItem(key + 'records', '[{"program":"hack"},42,"x"'), KEY);
    await page.reload();
    await ensurePanelOpen(page);
    await expect(page.locator('#logList')).toBeHidden();
    await expect(page.locator('#logEmpty')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('tapping 3D chips explains each part with live values', async ({ page }) => {
    await setSpeed(page, 5);
    await ensurePanelClosed(page);
    await page.locator('#instrBtn').click();
    await expect(page.locator('#cycleVal')).toHaveText('1', { timeout: 60000 });
    await page.waitForTimeout(400);
    await clickPart(page, 'cu');
    await expect(page.locator('#partWrap')).toBeVisible();
    await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#partTitle')).toContainText('CU');
    await expect(page.locator('#partLive')).toContainText('PC = 1');
    await expect(page.locator('#partLive')).toContainText('LOAD 13');
    await ensurePanelClosed(page);
    await clickPart(page, 'reg');
    await expect(page.locator('#partTitle')).toContainText('ACC');
    await expect(page.locator('#partLive')).toContainText('ACC = 5');
    await expect(page.locator('#partLive')).toContainText('0000 0101');
    await ensurePanelClosed(page);
    await clickPart(page, 'ram');
    await expect(page.locator('#partTitle')).toContainText('RAM');
    await page.locator('#partClose').click();
    await expect(page.locator('#partWrap')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('language and theme switch instantly and persist', async ({ page }) => {
    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#coach')).toContainText('Micro-step');
    await expect(page.locator('#microBtn')).toContainText('Micro-step');
    await expect(page.locator('#phaseVal')).toHaveText('① Fetch');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.waitForTimeout(400);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('button[data-program="countdown"]')).toContainText('Countdown');
    await micro(page);
    await expect(page.locator('#coach')).toContainText('Fetch');
    await page.locator('#langBtn').click();
    await expect(page.locator('#coach')).toContainText('取指');
    expect(errors).toEqual([]);
  });

  test('guided demo walks six labelled steps that drive the real CPU, switches language and hands over', async ({ page }) => {
    await setSpeed(page, 5);
    await expect(page.locator('#demoCard')).toBeHidden();
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    // flip back by hand straight away: manual stepping switches the gentle auto-advance off
    await page.locator('#demoNextBtn').click();
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 6');
    await expect(page.locator('#demoSteps li')).toHaveCount(6);
    await expect(page.locator('#demoCard .demo-card__tag').first()).toHaveText('这是什么');
    await expect(page.locator('#demoCard .demo-card__tag--play')).toHaveText('怎么玩');
    await expect(page.locator('#demoWhatText')).toContainText('RAM');
    await expect(page.locator('#demoPlayText')).not.toBeEmpty();
    await expect(page.locator('#demoPrevBtn')).toBeDisabled();
    await expect(page.locator('button[data-program="adder"]')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => window.__cpuScene.view)).toBe('oblique');

    // the card sits above the view buttons and below the HUD, without covering either
    const rect = (sel) => page.locator(sel).evaluate((el) => { const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; });
    if ((page.viewportSize()?.width ?? 1280) > 760) {
      const card = await rect('#demoCard');
      const views = await rect('.views');
      const hud = await rect('.hud');
      const panel = await rect('#panel');
      expect(card.b).toBeLessThanOrEqual(views.t);
      expect(card.t).toBeGreaterThanOrEqual(hud.b);
      expect(card.r).toBeLessThanOrEqual(panel.l);
    }

    // ② memory holds code and data
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 6');
    await expect(page.locator('#demoTitle')).toContainText('内存');
    await ensurePanelOpen(page);
    await expect(page.locator('#memList li[data-addr="0"] .mem__txt')).toHaveText('LOAD 13');
    await expect(page.locator('#memList li[data-addr="13"] .mem__txt')).toHaveText('5');
    await expect(page.locator('#memList li[data-addr="14"] .mem__txt')).toHaveText('3');

    // ③ fetch: one real micro-step, PC moves to 1
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 6');
    await expect(page.locator('#pcVal')).toHaveText('1', { timeout: 60000 });
    await expect(page.locator('#phaseVal')).toHaveAttribute('data-phase', 'decode');
    await expect(page.locator('#coach')).toContainText('LOAD 13');

    // ④ decode + execute LOAD 13: ACC = 5
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 4 / 6');
    await expect(page.locator('#cycleVal')).toHaveText('1', { timeout: 90000 });
    await expect(page.locator('#coach')).toContainText('ACC');

    // going back rewinds to the exact snapshot of that step
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 6');
    await expect(page.locator('#cycleVal')).toHaveText('0');
    await expect(page.locator('#phaseVal')).toHaveAttribute('data-phase', 'decode');

    // ⑤ ADD 14: ACC = 8
    await page.locator('#demoNextBtn').click();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 5 / 6');
    await expect(page.locator('#cycleVal')).toHaveText('2', { timeout: 120000 });
    await expect(page.locator('#coach')).toContainText('5 + 3 = 8');

    // language switch updates the card live
    await page.locator('#langBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('Step 5 / 6');
    await expect(page.locator('#demoCard .demo-card__tag').first()).toHaveText('What it is');
    await expect(page.locator('#demoCard .demo-card__tag--play')).toHaveText('How to play');
    await expect(page.locator('#demoBtn')).toContainText('Exit Demo');
    await page.locator('#langBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 5 / 6');

    // ⑥ store, output, halt — the demo itself never writes the notebook
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 6 / 6');
    await expect(page.locator('#phaseVal')).toHaveAttribute('data-phase', 'halted', { timeout: 150000 });
    await expect(page.locator('#cycleVal')).toHaveText('5');
    await ensurePanelOpen(page);
    await expect(page.locator('#memList li[data-addr="15"] .mem__txt')).toHaveText('8');
    await expect(page.locator('#demoPlayText')).toContainText('轮到你');
    await expect(page.locator('#demoNextBtn')).toHaveText('轮到我来玩');
    await expect(page.locator('#logList')).toBeHidden();

    // finishing returns the board to a fresh start, ready for the child
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#demoBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#cycleVal')).toHaveText('0');
    await expect(page.locator('#phaseVal')).toHaveAttribute('data-phase', 'fetch');

    // close button exits too
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    // manual takeover: pressing micro-step leaves the demo where it is and continues
    await page.locator('#demoBtn').click();
    await page.locator('#demoNextBtn').click();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 6');
    await expect(page.locator('#phaseVal')).toHaveAttribute('data-phase', 'decode', { timeout: 60000 });
    await micro(page);
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#phaseVal')).toHaveAttribute('data-phase', 'execute');
    await page.waitForTimeout(1500);
    await expect(page.locator('#demoCard')).toBeHidden();
    expect(errors).toEqual([]);
  });
});
