import { test, expect } from '@playwright/test';

async function openPanel(page, isMobile) {
  if (isMobile && (await page.locator('#panelToggleBtn').isVisible()) && !(await page.locator('#sidePanel').evaluate((el) => el.classList.contains('is-open')))) {
    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#sidePanel')).toHaveClass(/is-open/);
  }
}
async function closePanel(page, isMobile) {
  if (isMobile && (await page.locator('#completeModal').isHidden()) && (await page.locator('#sidePanel').evaluate((el) => el.classList.contains('is-open')))) {
    await page.locator('#panelCloseBtn').click();
  }
}
const state = (page) => page.evaluate(() => window.__ferryTales.getState());
async function idle(page) {
  await page.waitForFunction(() => !window.__ferryTales.getState().busy, null, { timeout: 20000 });
}

async function sailWith(page, passenger, isMobile) {
  await idle(page);
  await openPanel(page, isMobile);
  if (passenger) await page.getByRole('button', { name: new RegExp('^' + passenger + '在') }).click();
  await page.locator('#sailBtn').click();
    await idle(page);
}

test.describe('ferry tales 3D river crossing', () => {
  test.describe.configure({ timeout: 240000 });
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.removeItem('kidslab.ferry-tales');
      localStorage.removeItem('kidslab.progress.ferry-tales');
      localStorage.removeItem('kidslab.sound.muted');
    });
    await page.goto('/courseware/ferry-tales/');
    await page.waitForFunction(() => Boolean(window.__ferryTales));
  });

  test('rewinds an unsafe crossing and completes all three chapters', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile';
    await openPanel(page, isMobile);
    await expect(page.locator('#levelTitle')).toHaveText('狼、羊和白菜');
    await expect(page.locator('#ruleList')).toContainText('狼 会欺负 羊');
    await expect(page.locator('#ruleList')).toContainText('羊 会欺负 白菜');
        expect(await page.evaluate(() => window.__ferryTales.webgl())).toBe(true);

    await sailWith(page, '狼', isMobile);
    await openPanel(page, isMobile);
    await expect(page.locator('#status')).toContainText('时光倒流');
    await expect(page.getByRole('button', { name: /^狼在故事岸/ })).toBeVisible();
        expect((await state(page)).trips).toBe(0);

    for (const passenger of ['羊', null, '狼', '羊', '白菜', null, '羊']) await sailWith(page, passenger, isMobile);
    await expect(page.getByRole('heading', { name: '所有乘客都安全抵达！' })).toBeVisible();
    await expect(page.locator('#completeStat')).toContainText('7 趟');
    await page.getByRole('button', { name: '翻到下一章' }).click();

    await openPanel(page, isMobile);
    await expect(page.locator('#levelTitle')).toHaveText('鹦鹉停战日');
        for (const passenger of ['红鹦鹉', null, '大狗', null, '蓝鹦鹉']) await sailWith(page, passenger, isMobile);
    await page.getByRole('button', { name: '翻到下一章' }).click();

    await openPanel(page, isMobile);
    await expect(page.locator('#levelTitle')).toHaveText('森林庆典队');
        for (const passenger of ['猫', null, '种子', null, '大狗', null, '小鸟']) await sailWith(page, passenger, isMobile);

    await expect(page.getByRole('heading', { name: '金色摆渡人' })).toBeVisible();
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('kidslab.progress.ferry-tales') || 'null')?.status)).toBe('completed');
  });

  test('offers state-aware hints, undo, state map, sound, language, and theme controls', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile';
    await openPanel(page, isMobile);
    await page.getByRole('button', { name: /轻提示/ }).click();
    await expect(page.locator('#status')).toContainText('无人照看的那一岸还安全吗');
    
    await sailWith(page, '羊', isMobile);
    await openPanel(page, isMobile);
    await page.getByRole('button', { name: /撤销一步/ }).click();
    await expect(page.locator('#status')).toContainText('退回上一步');
    await expect(page.getByRole('button', { name: /^羊在故事岸/ })).toBeVisible();

    const mapPill = page.locator('.mode-pill[data-view="map"]');
    if (await mapPill.isVisible()) await mapPill.click();
    else await page.locator('.cam-btn[data-cam="map"]').click();
    await expect(page.locator('#mapInsight')).toContainText('10 种安全局面');
    expect((await state(page)).view).toBe('map');
    const playPill = page.locator('.mode-pill[data-view="play"]');
    if (await playPill.isVisible()) await playPill.click();
    else await page.locator('.cam-btn[data-cam="hero"]').click();
    expect((await state(page)).view).toBe('play');

    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'false');
        await page.locator('#soundBtn').click();
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'true');

    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#langBtn').click();
    await openPanel(page, isMobile);
    await expect(page.locator('#levelTitle')).toHaveText('The Wolf, Goat & Cabbage');
    await expect(page.locator('#sailBtn')).toHaveText('Sail to festival bank');
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-label', 'Turn sound on');
  });

  test('runs the 5-step guided demo and restores the previous state', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile';
    await sailWith(page, '羊', isMobile);
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await expect(page.locator('#demoWhat')).not.toHaveText('');
    await expect(page.locator('#demoHow')).not.toHaveText('');
    for (const n of ['2 / 5', '3 / 5', '4 / 5']) {
      await page.locator('#demoNextBtn').click();
      await expect(page.locator('#demoBadge')).toHaveText(n);
    }
    await expect(page.locator('#status')).toContainText('羊和白菜被单独留下了');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
    expect((await state(page)).view).toBe('map');
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    const s = await state(page);
    expect(s.trips).toBe(1);
    expect(s.view).toBe('play');
    expect(s.demo).toBe(false);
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

const SPOILERS = [/先带羊/, /带羊过河/, /把羊带回来/, /羊带回来/, /再回来接羊/, /带上羊/, /带上白菜/, /带上狼/, /空船返回/, /空船回来/, /7 趟就能/, /第一步.*羊/];
async function visibleText(page) {
  return page.evaluate(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const out = [];
    while (walker.nextNode()) {
      const n = walker.currentNode;
      const el = n.parentElement;
      if (!el || el.closest('[hidden]') || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      if (!el.getClientRects().length) continue;
      out.push(n.textContent.trim());
    }
    return out.join('\n');
  });
}

test.describe('ferry tales anti-spoiler', () => {
  test('no solution steps are visible before the chapter is solved', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile';
    await page.addInitScript(() => { localStorage.setItem('kidslab.lang', 'zh'); localStorage.removeItem('kidslab.ferry-tales'); });
    await page.goto('/courseware/ferry-tales/');
    await page.waitForFunction(() => Boolean(window.__ferryTales));
    await openPanel(page, isMobile);
    const check = async (label) => {
      const text = await visibleText(page);
      for (const re of SPOILERS) expect(text, label + ' leaks ' + re).not.toMatch(re);
    };
    await check('start');
    await page.getByRole('button', { name: /轻提示/ }).click();
    await check('hint');
    await expect(page.locator('#mapSolution')).toBeDisabled();
    await expect(page.locator('#mapSolution')).not.toBeChecked();
    await page.locator('#demoBtn').click();
    for (let i = 0; i < 5; i += 1) {
      await expect(page.locator('#demoBadge')).toHaveText((i + 1) + ' / 5');
      await page.waitForTimeout(400);
      await check('demo ' + (i + 1));
      if (i < 4) await page.locator('#demoNextBtn').click();
    }
    await page.locator('#demoCloseBtn').click();
    await sailWith(page, '羊', isMobile);
    await check('after first trip');
  });

  test('clicking a passenger gives feedback quickly and shows boat load', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile';
    await page.addInitScript(() => { localStorage.setItem('kidslab.lang', 'zh'); });
    await page.goto('/courseware/ferry-tales/');
    await page.waitForFunction(() => Boolean(window.__ferryTales));
    await page.waitForTimeout(1500);
    await openPanel(page, isMobile);
    await expect(page.locator('#boatLoad')).toContainText('空船');
    const t0 = Date.now();
    await page.getByRole('button', { name: /^羊在/ }).click();
    await expect(page.locator('#boatLoad')).toContainText('羊');
    expect(Date.now() - t0).toBeLessThan(6000); // 含 Playwright 可点击性等待；页面内反馈延迟另测
    await expect(page.locator('#aboardText')).toContainText('羊');
    await expect(page.locator('#aboardText')).toHaveText('羊');
    // 航行中羊在船上，状态栏和面板都要显示羊，而不是空船。
    // 软件渲染下航行动画很短，所以在点击前装好观察器，记录航行期间每一次状态栏和面板的文字。
    await page.evaluate(() => {
      window.__sailSamples = [];
      const snap = () => {
        if (!window.__ferryTales.getState().busy) return;
        window.__sailSamples.push({
          aboard: document.querySelector('#aboardText').textContent.trim(),
          load: document.querySelector('#boatLoad').textContent,
          seat: document.querySelector('#boatLoad .seat')?.textContent.trim() || '',
        });
      };
      const ob = new MutationObserver(snap);
      ob.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
      document.querySelector('#sailBtn').addEventListener('click', () => queueMicrotask(snap), { once: true });
      window.__sailObs = ob;
    });
    await page.locator('#sailBtn').click();
    await idle(page);
    const samples = await page.evaluate(() => { window.__sailObs.disconnect(); return window.__sailSamples; });
    expect(samples.length, 'captured sailing frames').toBeGreaterThan(0);
    for (const s of samples) {
      expect(s.aboard).toBe('羊');
      expect(s.load).toContain('船上：羊');
      expect(s.seat).toContain('羊');
    }
    await idle(page);
    await expect(page.locator('#aboardText')).toHaveText('空船');
    await expect(page.locator('#boatLoad')).toContainText('空船');
    await page.getByRole('button', { name: /重来/ }).click();
    await expect(page.locator('#boatLoad')).toContainText('空船');
  });
});
