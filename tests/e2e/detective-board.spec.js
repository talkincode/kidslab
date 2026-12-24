import { test, expect } from '@playwright/test';
import * as M from '../../src/detective-board/model.mjs';

const URL = '/courseware/detective-board/';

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
  if (isMobile && (await page.locator('#sidePanel').evaluate((el) => el.classList.contains('is-open')))) {
    await page.locator('#panelCloseBtn').click();
  }
}
const state = (page) => page.evaluate(() => window.__detectiveBoard.getState());

async function clickCell3D(page, k) {
  const pt = await page.evaluate((kk) => window.__detectiveBoard.cellScreen(kk), k);
  await page.mouse.click(pt.x, pt.y);
}

async function solveCase(page, ci, isMobile, use3D = false) {
  const c = M.CASES[ci];
  for (let k = 0; k < 60; k += 1) {
    const st = await state(page);
    if (st.won) break;
    await openPanel(page, isMobile);
    const can = !(await page.locator('[data-mark-mode="yes"]').isDisabled());
    if (!can) {
      if (await page.locator('.falseBtn:not([hidden])').count()) {
        await page.locator('[data-false="' + c.falseClue + '"]').click();
        continue;
      }
      let picked = false;
      for (let i = 0; i < c.clues.length; i += 1) {
        await page.locator('[data-select-clue="' + i + '"]').click();
        if (!(await page.locator('[data-mark-mode="yes"]').isDisabled())) { picked = true; break; }
      }
      if (!picked) throw new Error('stuck at case ' + ci);
      continue;
    }
    const s = await state(page);
    const t = M.pendingDirectTargets(s, c.clues[s.hintClue])[0];
    await page.locator('[data-mark-mode="' + t.mark + '"]').click();
    if (use3D) {
      await closePanel(page, isMobile);
      if (isMobile) await page.locator('[data-cam="board"]').click();
      await page.waitForTimeout(300);
      await clickCell3D(page, M.key(t.person, t.dimId, t.val));
    } else {
      await closePanel(page, isMobile);
      if (isMobile) await page.locator('[data-cam="board"]').click();
      await page.waitForTimeout(300);
      await clickCell3D(page, M.key(t.person, t.dimId, t.val));
    }
    await page.waitForTimeout(120);
  }
  return (await state(page)).won;
}

test.describe('detective clue board 3D deduction study', () => {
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

  test('rejects wrong pins, solves cases by tapping the 3D board, and names the lying witness', async ({ page }, testInfo) => {
    test.setTimeout(300_000);
    const isMobile = testInfo.project.name === 'mobile';
    const failures = attachFailureTrap(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/侦探线索板/);
    await expect(page.locator('#scene')).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.__detectiveBoard?.webgl())).toBe(true);
    await expect(page.locator('#hudProgress')).toHaveText('0/3');

    // wrong cell on the 3D board
    if (isMobile) await page.locator('[data-cam="board"]').click();
    await page.waitForTimeout(400);
    await clickCell3D(page, 'nina|drink|tea');
    await expect(page.locator('#tip')).toContainText('这条线索对应的是');
    expect(Object.keys((await state(page)).marks)).toHaveLength(0);

    expect(await solveCase(page, 0, isMobile, true)).toBe(true);
    await expect(page.locator('#winModal')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#winStars')).toHaveText('★★★');
    await page.locator('#nextBtn').click();
    await expect(page.locator('#winModal')).toBeHidden();
    expect((await state(page)).caseIndex).toBe(1);

    // case 4 (index 3) was unsolvable in the old version
    await openPanel(page, isMobile);
    await page.locator('[data-case="3"]').click();
    expect(await solveCase(page, 3, isMobile)).toBe(true);
    await expect(page.locator('#winModal')).toBeVisible({ timeout: 15000 });
    await page.keyboard.press('Escape');

    await openPanel(page, isMobile);
    await page.locator('[data-case="5"]').click();
    expect(await solveCase(page, 5, isMobile)).toBe(true);
    expect((await state(page)).falsePick).toBe(2);
    await expect(page.locator('#winModal')).toBeVisible({ timeout: 15000 });
    expect(failures).toEqual([]);
  });

  test('replays the deduction chain and builds a custom case with a unique solution', async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    const isMobile = testInfo.project.name === 'mobile';
    const failures = attachFailureTrap(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect.poll(() => page.evaluate(() => window.__detectiveBoard?.webgl())).toBe(true);
    await openPanel(page, isMobile);
    await page.locator('[data-case="1"]').click();
    await page.locator('[data-mode="replay"]').click();
    await expect(page.locator('#replayBody')).toBeVisible();
    await expect(page.locator('#replayText')).toContainText('空白线索板');
    const steps = await page.locator('.replay-step').count();
    expect(steps).toBe(5);
    for (let i = 1; i < steps; i += 1) await page.locator('#replayNextBtn').click();
    await expect(page.locator('#replayNextBtn')).toBeDisabled();
    await expect(page.locator('#hudProgress')).toHaveText('4/4');
    await page.locator('#replayPrevBtn').click();
    expect((await state(page)).replayStep).toBe(3);

    await page.locator('[data-mode="maker"]').click();
    await expect(page.locator('#makerBody')).toBeVisible();
    await expect(page.locator('#makerVerdict')).toContainText('还没有线索');
    await expect(page.locator('#makerPlayBtn')).toBeDisabled();
    await page.locator('[data-maker-clue="0:milk:is"]').click();
    await expect(page.locator('#makerVerdict')).toContainText('再加一条线索');
    await page.locator('[data-maker-clue="1:juice:is"]').click();
    await expect(page.locator('#makerVerdict')).toContainText('唯一解');
    await page.locator('#makerPlayBtn').click();
    expect((await state(page)).makerPlaying).toBe(true);
    await expect(page.locator('#caseTitle')).toContainText('自制饮料案');
    await openPanel(page, isMobile);
    await page.locator('[data-mode="case"]').click();
    for (let k = 0; k < 20 && !(await state(page)).won; k += 1) {
      await openPanel(page, isMobile);
      const can = !(await page.locator('[data-mark-mode="yes"]').isDisabled());
      if (!can) {
        for (let i = 0; i < 2; i += 1) {
          await page.locator('[data-select-clue="' + i + '"]').click();
          if (!(await page.locator('[data-mark-mode="yes"]').isDisabled())) break;
        }
        continue;
      }
      const s = await state(page);
      const pool = M.makerCluePool();
      const ids = ['0:milk:is', '1:juice:is'];
      const label = ids[s.hintClue];
      const cl = pool.find((x) => x.id === label);
      const person = M.MAKER_PEOPLE[cl.person].id;
      await page.locator('[data-mark-mode="' + (cl.kind === 'is' ? 'yes' : 'no') + '"]').click();
      await closePanel(page, isMobile);
      if (isMobile) await page.locator('[data-cam="board"]').click();
      await page.waitForTimeout(300);
      await clickCell3D(page, M.key(person, 'drink', cl.val));
      await page.waitForTimeout(150);
    }
    expect((await state(page)).won).toBe(true);
    expect(failures).toEqual([]);
  });

  test('runs the 5-step guided demo and restores the previous state without touching storage', async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    const isMobile = testInfo.project.name === 'mobile';
    const failures = attachFailureTrap(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect.poll(() => page.evaluate(() => window.__detectiveBoard?.webgl())).toBe(true);
    await openPanel(page, isMobile);
    await page.locator('[data-case="2"]').click();
    await page.locator('[data-select-clue="0"]').click();
    await closePanel(page, isMobile);
    const before = JSON.stringify(await state(page));
    const storageBefore = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    if (isMobile) await expect(page.locator('#sidePanel')).not.toHaveClass(/is-open/);
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await expect(page.locator('#demoWhat')).not.toHaveText('');
    await expect(page.locator('#demoHow')).not.toHaveText('');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await page.locator('#demoNextBtn').click();
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await page.locator('#demoNextBtn').click();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('4 / 5');
    await expect(page.locator('#hudProgress')).toHaveText('3/3');

    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Detective Clue Board/);
    await expect(page.locator('#demoTitle')).toHaveText('Step 3: watch elimination cascade');
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/侦探线索板/);

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    expect(JSON.stringify(await state(page))).toBe(before);
    const storageAfter = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
    expect(storageAfter).toBe(storageBefore);
    await expect(page.locator('#hudCase')).toContainText('图书馆幽灵案');
    expect(failures).toEqual([]);
  });

  test('switches language, theme and sound, and fits the viewport', async ({ page }) => {
    test.setTimeout(120_000);
    const failures = attachFailureTrap(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/侦探线索板/);
    const sound = page.locator('#soundBtn');
    await expect(sound).toHaveAttribute('aria-pressed', 'true');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', 'false');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', 'true');

    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Detective Clue Board/);
    await expect(page.locator('#hudCase')).toContainText('Cake Crumb Mystery');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    for (const cam of ['board', 'desk', 'top', 'hero']) {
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
