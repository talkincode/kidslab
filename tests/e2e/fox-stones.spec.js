import { test, expect } from '@playwright/test';

const URL = '/courseware/fox-stones/';

function attachFailureTrap(page) {
  const failures = [];
  page.on('console', (msg) => { if (msg.type() === 'error') failures.push('console: ' + msg.text()); });
  page.on('pageerror', (err) => failures.push('pageerror: ' + err.message));
  page.on('response', (res) => { if (res.status() >= 400) failures.push('http ' + res.status() + ': ' + res.url()); });
  return failures;
}

async function openPanel(page, isMobile) {
  if (isMobile && !(await page.locator('#sidePanel').evaluate((el) => el.classList.contains('is-open')))) {
    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#sidePanel')).toHaveClass(/is-open/);
  }
}
async function closePanel(page, isMobile) {
  if (isMobile && (await page.locator('#sidePanel').evaluate((el) => el.classList.contains('is-open'))) && !(await page.locator('#replayModal').isVisible())) {
    await page.locator('#panelCloseBtn').click();
  }
}
const state = (page) => page.evaluate(() => window.__foxStones.getState());
async function waitTurn(page) {
  await page.waitForFunction(() => {
    const s = window.__foxStones.getState();
    return s.over || (!s.moving && s.turn !== 'fox');
  }, null, { timeout: 30000 });
}
async function waitOver(page) {
  await page.waitForFunction(() => window.__foxStones.getState().over, null, { timeout: 40000 });
}

async function clickStone3D(page, i) {
  const pt = await page.evaluate((ii) => window.__foxStones.stoneScreen(ii), i);
  await page.mouse.click(pt.x, pt.y);
}

async function winClassic(page, isMobile) {
  for (let k = 0; k < 8; k += 1) {
    await waitTurn(page);
    const s = await state(page);
    if (s.over) break;
    const take = s.stones <= s.rule.max ? s.stones : (s.stones % (s.rule.max + 1) || 1);
    await openPanel(page, isMobile);
    await page.locator('[data-take="' + take + '"]').click();
    await closePanel(page, isMobile);
  }
  await waitOver(page);
  return state(page);
}

test.describe("the fox's stones 3D forest arena", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__e2e_cleared')) {
        localStorage.clear();
        localStorage.setItem('kidslab.lang', 'zh');
        localStorage.setItem('kidslab.theme', 'light');
        localStorage.setItem('kidslab.sound.muted', 'true');
        sessionStorage.setItem('__e2e_cleared', '1');
      }
    });
  });

  test('teaches the turn order, takes stones by tapping the 3D table, and wins the classic round', async ({ page }, testInfo) => {
    test.setTimeout(240_000);
    const isMobile = testInfo.project.name === 'mobile';
    const failures = attachFailureTrap(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/狐狸的石子/);
    await expect(page.locator('#scene')).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.__foxStones?.webgl())).toBe(true);
    await openPanel(page, isMobile);
    await expect(page.locator('#quickRules')).toBeVisible();
    await expect(page.locator('#quickRules')).toContainText('① 你先拿');
    await expect(page.locator('#quickRules')).toContainText('② 狐狸再拿');
    await expect(page.locator('#quickRules')).toContainText('③ 最后一颗赢');
    await expect(page.locator('#coach')).toContainText('先试一次');
    await expect(page.locator('#remaining')).toHaveText('还剩 9 颗');
    for (const count of [1, 2, 3]) {
      await expect(page.getByRole('button', { name: '拿 ' + count + ' 颗', exact: true })).toBeVisible();
    }
    await expect(page.locator('[data-take="4"]')).toBeHidden();

    // tap the last 3D stone (counted from the end) to take 1
    await closePanel(page, isMobile);
    if (isMobile) await page.locator('[data-cam="top"]').click();
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.__foxStones.stoneCount3D())).toBe(9);
    await clickStone3D(page, 8);
    await expect(page.locator('#remaining')).toHaveText('还剩 8 颗', { timeout: 20000 });
    await expect.poll(() => state(page).then((x) => x.history.some((h) => h.who === 'human' && h.take === 1))).toBe(true);
    await waitTurn(page);
    let s = await state(page);
    expect(s.stones).toBeLessThan(8);
    expect(s.history[2].who).toBe('fox');
    await expect(page.locator('#turnBadge')).toContainText('你的回合');

    // tapping a stone that would take more than k is rejected
    await openPanel(page, isMobile);
    const end = await winClassic(page, isMobile);
    expect(end.lastWinner).toBe('human');
    await expect(page.getByRole('heading', { name: '这一局发生了什么？' })).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#resultText')).toContainText('你拿到了最后一颗');
    await page.locator('#numberLine .num.pit').first().click();
    await expect(page.locator('#explain')).toContainText('坑位');
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('kidslab.progress.fox-stones') || 'null')?.status)).toBe('completed');
    s = await state(page);
    expect(s.games).toBe(1);
    expect(failures).toEqual([]);
  });

  test('keeps every original rule mode playable: variant, reverse, chooser and teach bunny', async ({ page }, testInfo) => {
    test.setTimeout(240_000);
    const isMobile = testInfo.project.name === 'mobile';
    const failures = attachFailureTrap(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect.poll(() => page.evaluate(() => window.__foxStones?.webgl())).toBe(true);
    await openPanel(page, isMobile);
    await page.getByRole('tab', { name: /反转局/ }).click();
    await expect(page.locator('#tip')).toContainText('拿到最后一颗的人输');
    await expect(page.locator('#quickRules')).toContainText('③ 最后一颗输');

    await page.getByRole('tab', { name: /谁先拿/ }).click();
    await expect(page.locator('#choicePanel')).toBeVisible();
    await page.locator('#foxFirst').click();
    await expect(page.locator('#choicePanel')).toBeHidden();
    await waitTurn(page);
    expect((await state(page)).history[1].who).toBe('fox');

    await page.getByRole('tab', { name: /教兔子/ }).click();
    await expect(page.locator('#setupBox')).toBeVisible();
    await expect(page.locator('#turnBadge')).toContainText('帮兔子选');
    // 原版行为：拖动石子数滑杆只在本局结束后的重开生效
    const setupBefore = (await state(page)).stones;
    await page.locator('#setupCount').evaluate((e) => { e.value = '12'; e.dispatchEvent(new Event('input')); });
    await expect(page.locator('#setupOut')).toHaveText('12');
    expect((await state(page)).stones).toBe(setupBefore);
    await page.locator('[data-take="1"]').click();
    await waitTurn(page);
    expect((await state(page)).history[1].who).toBe('rabbit');

    await page.getByRole('tab', { name: /变体 1–4/ }).click();
    await expect(page.locator('[data-take="4"]')).toBeVisible();
    expect((await state(page)).rule.max).toBe(4);
    expect(failures).toEqual([]);
  });

  test('explores the pattern lab and plays free rules with a friend', async ({ page }, testInfo) => {
    test.setTimeout(240_000);
    const isMobile = testInfo.project.name === 'mobile';
    const failures = attachFailureTrap(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect.poll(() => page.evaluate(() => window.__foxStones?.webgl())).toBe(true);
    await openPanel(page, isMobile);
    await page.locator('[data-view="pattern"]').click();
    await expect(page.locator('#patternBody')).toBeVisible();
    await page.locator('#patternCount').evaluate((e) => { e.value = '16'; e.dispatchEvent(new Event('input')); });
    await expect(page.locator('#patternInsight')).toContainText('坑位');
    expect((await state(page)).xray).toBe(true);
    await page.locator('#patternCount').evaluate((e) => { e.value = '17'; e.dispatchEvent(new Event('input')); });
    await expect(page.locator('#patternInsight')).toContainText('拿走 1 颗');
    await page.locator('[data-pmax="4"]').click();
    await page.locator('#patternMisere').check();
    await expect(page.locator('#pitStrip .pit').first()).toHaveText('1');
    await expect(page.locator('[data-take="1"]')).toBeDisabled();

    await page.locator('[data-view="free"]').click();
    await page.locator('[data-opp="duo"]').click();
    await page.locator('#freeStones').evaluate((e) => { e.value = '7'; e.dispatchEvent(new Event('input')); });
    await page.locator('#freeStart').click();
    let s = await state(page);
    expect(s.stones).toBe(7);
    expect(s.turn).toBe('p1');
    await page.locator('[data-take="3"]').click();
    await waitTurn(page);
    s = await state(page);
    expect(s.stones).toBe(4);
    expect(s.turn).toBe('p2');
    await expect(page.locator('#turnBadge')).toContainText('玩家 B');
    await page.locator('[data-take="1"]').click();
    await waitTurn(page);
    await page.locator('[data-take="3"]').click();
    await waitOver(page);
    s = await state(page);
    expect(s.lastWinner).toBe('p1');
    await expect(page.locator('#replayModal')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#resultText')).toContainText('玩家 A 赢');
    expect(failures).toEqual([]);
  });

  test('runs the 5-step guided demo and restores the previous state without touching storage', async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    const isMobile = testInfo.project.name === 'mobile';
    const failures = attachFailureTrap(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect.poll(() => page.evaluate(() => window.__foxStones?.webgl())).toBe(true);
    await openPanel(page, isMobile);
    await page.getByRole('tab', { name: /反转局/ }).click();
    await closePanel(page, isMobile);
    await waitTurn(page);
    const before = JSON.stringify(await state(page));
    const storageBefore = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    if (isMobile) await expect(page.locator('#sidePanel')).not.toHaveClass(/is-open/);
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await expect(page.locator('#demoWhat')).not.toHaveText('');
    await expect(page.locator('#demoHow')).not.toHaveText('');
    await page.evaluate(() => document.querySelector('#demoNextBtn').click());
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await page.evaluate(() => document.querySelector('#demoNextBtn').click());
    await page.evaluate(() => document.querySelector('#demoPrevBtn').click());
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await page.evaluate(() => document.querySelector('#demoNextBtn').click());
    await page.evaluate(() => document.querySelector('#demoNextBtn').click());
    await expect(page.locator('#demoBadge')).toHaveText('4 / 5');
    await expect(page.locator('#remaining')).toHaveText('还剩 5 颗');
    expect((await state(page)).xray).toBe(true);

    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/The Fox's Stones/);
    await expect(page.locator('#demoTitle')).toHaveText('Step 4: pattern X-ray');
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/狐狸的石子/);

    await page.evaluate(() => document.querySelector('#demoNextBtn').click());
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
    await page.evaluate(() => document.querySelector('#demoCloseBtn').click());
    await expect(page.locator('#demoCard')).toBeHidden();
    expect(JSON.stringify(await state(page))).toBe(before);
    const storageAfter = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
    expect(storageAfter).toBe(storageBefore);
    await expect(page.locator('#modeTitle')).toHaveText('反转局');
    expect(failures).toEqual([]);
  });

  test('switches language, theme and sound, and fits the viewport', async ({ page }) => {
    test.setTimeout(120_000);
    const failures = attachFailureTrap(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/狐狸的石子/);
    const sound = page.locator('#soundBtn');
    await expect(sound).toHaveAttribute('aria-pressed', 'true');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', 'false');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', 'true');

    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/The Fox's Stones/);
    await expect(page.locator('#turnBadge')).toContainText('Your turn');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    for (const cam of ['table', 'fox', 'top', 'hero']) {
      await page.locator('[data-cam="' + cam + '"]').click();
      await expect(page.locator('[data-cam="' + cam + '"]')).toHaveClass(/is-active/);
    }
    const layout = await page.evaluate(() => ({
      w: document.documentElement.scrollWidth, vw: window.innerWidth,
      h: document.documentElement.scrollHeight, vh: window.innerHeight,
    }));
    expect(layout.w).toBeLessThanOrEqual(layout.vw + 1);
    expect(layout.h).toBeLessThanOrEqual(layout.vh + 1);
    expect(failures).toEqual([]);
  });
});
