import { test, expect } from '@playwright/test';

async function expectFitsViewport(page) {
  const layout = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    height: document.documentElement.scrollHeight,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    controls: [...document.querySelectorAll('button:not([hidden]), a:not([hidden])')]
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          text: element.textContent.trim(),
          width: rect.width,
          height: rect.height,
          font: Number.parseFloat(getComputedStyle(element).fontSize),
        };
      })
      .filter(({ width, height }) => width > 0 && height > 0),
    statusFont: Number.parseFloat(getComputedStyle(document.querySelector('#status')).fontSize),
    canvasHeight: document.querySelector('#tailorScene').getBoundingClientRect().height,
  }));

  expect(layout.width).toBeLessThanOrEqual(layout.viewportWidth + 1);
  if (layout.viewportWidth >= 900) {
    expect(layout.height).toBeLessThanOrEqual(layout.viewportHeight + 1);
  }
  expect(layout.controls.filter(({ width, height }) => width < 44 || height < 44)).toEqual([]);
  expect(layout.controls.filter(({ font, text }) => font < 14 && text)).toEqual([]);
  expect(layout.statusFont).toBeGreaterThanOrEqual(16);
  expect(layout.canvasHeight).toBeGreaterThanOrEqual(105);
}


async function visiblePageText(page) {
  return page.evaluate(() => {
    const texts = [document.title];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const element = node.parentElement;
      if (!element || element.closest('script, style, noscript')) continue;
      const value = node.textContent.trim();
      if (!value) continue;
      if (element.checkVisibility && !element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rect = range.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      texts.push(value);
    }
    return texts.join('\n');
  });
}

async function expectNoAreaAnswer(page, mission) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const text = await visiblePageText(page);
  const banned = mission === 0 ? [/40\s*cm/, /8\s*cm\s*[×x]\s*5\s*cm\s*=\s*40/]
    : mission === 1 ? [/24\s*cm/, /=\s*48/, /8\s*cm\s*[×x]\s*6\s*cm\s*=\s*48/]
    : [/32\s*cm/, /平均底[^\n]*=\s*8/];
  for (const re of banned) expect(text).not.toMatch(re);
  await expect(page.locator('#areaReadout')).toHaveText('?');
}

async function setGuess(page, value) {
  await expect(page.locator('#quoteCard')).toBeVisible();
  const current = Number(await page.locator('#guessValue').textContent());
  const delta = value - current;
  if (delta === 0) return;
  const button = delta > 0 ? page.locator('#plusBtn') : page.locator('#minusBtn');
  for (let i = 0; i < Math.abs(delta); i += 1) {
    await button.click({ force: true });
  }
  await expect(page.locator('#guessValue')).toHaveText(String(value));
}

async function clearOrder(page, answer) {
  await expect(page.locator('#cutBtn')).toBeVisible();
  await page.locator('#cutBtn').click({ force: true });
  await expect(page.locator('#sidePanel')).toHaveAttribute('data-phase', 'cut', { timeout: 10000 });
  await expect(page.locator('#slideBtn')).toBeVisible({ timeout: 10000 });
  await page.locator('#slideBtn').click({ force: true });
  await expect(page.locator('#sidePanel')).toHaveAttribute('data-phase', /snapped|quote/, { timeout: 10000 });
  await expect(page.locator('#quoteBtn')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('#status')).toContainText(/长方形|rectangle|拼|join|平均|average/i);
  await setGuess(page, answer);
  await page.locator('#quoteBtn').click({ force: true });
  await expect(page.locator('#nextBtn')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('#status')).toContainText(String(answer));
  await page.locator('#nextBtn').click({ force: true });
}

test.describe('shape tailor', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(90000);
    await page.goto('/courseware/shape-tailor/');
    await page.evaluate(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.removeItem('kidslab.shape-tailor');
      localStorage.removeItem('kidslab.progress.shape-tailor');
    });
    await page.reload();
  });

  test('desktop and touch complete three cut-and-quote orders with retry', async ({ page }, testInfo) => {
    await expect(page.getByRole('heading', { name: '只会给长方形报价' })).toBeVisible();
    await expectFitsViewport(page);

    // wrong quote then correct on parallelogram
    await expect(page.locator('#cutBtn')).toBeVisible();
    await page.locator('#cutBtn').click({ force: true });
    await expect(page.locator('#sidePanel')).toHaveAttribute('data-phase', 'cut');
    await page.locator('#slideBtn').click({ force: true });
    await expect(page.locator('#quoteBtn')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#formulaText')).toContainText('8 cm × 5 cm');
    await setGuess(page, 30);
    await page.locator('#quoteBtn').click({ force: true });
    await expect(page.locator('#status')).toContainText('30');
    await expect(page.locator('#sidePanel')).toHaveAttribute('data-result', 'wrong');
    await setGuess(page, 40);
    await page.locator('#quoteBtn').click({ force: true });
    await expect(page.locator('#status')).toContainText('8 cm × 5 cm = 40 cm²');
    await page.locator('#nextBtn').click({ force: true });

    await expect(page.getByRole('heading', { name: '两块一样的才能拼' })).toBeVisible();
    await clearOrder(page, 24);

    await expect(page.getByRole('heading', { name: '上下底一加就好算' })).toBeVisible();
    await expect(page.locator('#cutBtn')).toBeVisible();
    await page.locator('#cutBtn').click({ force: true });
    await expect(page.locator('#sidePanel')).toHaveAttribute('data-phase', 'cut');
    await page.locator('#slideBtn').click({ force: true });
    await expect(page.locator('#quoteBtn')).toBeVisible({ timeout: 10000 });
    await setGuess(page, 32);
    await page.locator('#quoteBtn').click({ force: true });
    await expect(page.locator('#status')).toContainText('32');
    await page.locator('#nextBtn').click({ force: true });

    await expect(page.getByRole('heading', { name: '你剪出了面积公式墙！' })).toBeVisible();
    await expect(page.locator('#playAgainBtn')).toBeFocused();
    await expect(page.locator('#course')).toHaveJSProperty('inert', true);
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('kidslab.progress.shape-tailor') || 'null')?.status)).toBe('completed');

    // touch path is same controls; assert project name for mobile project
    if (testInfo.project.name.includes('mobile') || testInfo.project.name.includes('phone')) {
      await expectFitsViewport(page);
    }
  });

  test('persists progress and supports language, theme, sound, and target viewports', async ({ page }) => {
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#soundBtn').click();
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.locator('#cutBtn').click({ force: true });
    await expect(page.locator('#sidePanel')).toHaveAttribute('data-phase', 'cut');
    await page.locator('#slideBtn').click({ force: true });
    await expect(page.locator('#quoteBtn')).toBeVisible({ timeout: 10000 });
    await setGuess(page, 40);
    await page.locator('#quoteBtn').click({ force: true });
    await page.locator('#langBtn').click();
    await expect(page.getByRole('heading', { name: 'We only price rectangles' })).toBeVisible();
    await expect(page.locator('#status')).toContainText('40');
    await expectFitsViewport(page);

    await page.reload();
    await expect(page.locator('#nextBtn')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#guessValue')).toHaveText('40');
    await expectFitsViewport(page);
  });

  test('restores completion and can reopen the shop', async ({ page }) => {
    await clearOrder(page, 40);
    await clearOrder(page, 24);
    await clearOrder(page, 32);
    await expect(page.locator('#finale')).toBeVisible();

    await page.reload();
    await expect(page.locator('#finale')).toBeVisible();
    await expect(page.getByRole('heading', { name: '你剪出了面积公式墙！' })).toBeVisible();

    await page.locator('#playAgainBtn').click();
    await expect(page.locator('#finale')).toBeHidden();
    await expect(page.getByRole('heading', { name: '只会给长方形报价' })).toBeVisible();
    await expect(page.locator('#cutBtn')).toBeVisible();
    await expect.poll(() => page.evaluate(() =>
      localStorage.getItem('kidslab.progress.shape-tailor'))).toBeNull();
  });

  test('hides computed areas before a correct quote, including the guided demo', async ({ page }) => {
    test.setTimeout(90000);
    for (let mission = 0; mission < 3; mission++) {
      await page.evaluate((missionIndex) => {
        localStorage.setItem('kidslab.shape-tailor', JSON.stringify({
          mission: missionIndex, phase: 'ready', guess: missionIndex === 1 ? 48 : missionIndex === 2 ? 40 : 30,
          solved: false, completed: false, feedback: 'start',
        }));
      }, mission);
      await page.reload();
      await expectNoAreaAnswer(page, mission);
      await page.locator('#cutBtn').click();
      await expectNoAreaAnswer(page, mission);
      await page.locator('#slideBtn').click();
      await expect(page.locator('#quoteBtn')).toBeVisible({ timeout: 10000 });
      await expectNoAreaAnswer(page, mission);
      await page.locator('#quoteBtn').click();
      await expect(page.locator('#sidePanel')).toHaveAttribute('data-result', 'wrong');
      await expectNoAreaAnswer(page, mission);
    }
    await page.evaluate(() => localStorage.removeItem('kidslab.shape-tailor'));
    await page.reload();
    await page.locator('#demoBtn').click();
    for (let step = 0; step < 5; step++) {
      await expect(page.locator('#demoBadge')).toHaveText((step + 1) + ' / 5');
      await expect(page.locator('#demoCard')).toContainText('这是什么');
      await expect(page.locator('#demoCard')).toContainText('怎么玩');
      const demoText = await page.locator('#demoCard').innerText();
      expect(demoText).not.toMatch(/40\s*cm²|24\s*cm²|32\s*cm²/);
      await page.locator('#demoNextBtn').click();
    }
    await expect(page.locator('#demoCard')).toBeHidden();
  });

  test('keeps scene labels separated and the 390px top bar inside the viewport', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const bar = await page.evaluate(() => {
      const top = document.querySelector('#topbar');
      const rect = top.getBoundingClientRect();
      return { left: rect.left, right: rect.right, scroll: top.scrollWidth, client: top.clientWidth, vw: innerWidth };
    });
    expect(bar.left).toBeGreaterThanOrEqual(-1);
    expect(bar.right).toBeLessThanOrEqual(bar.vw + 1);
    expect(bar.scroll).toBeLessThanOrEqual(bar.client + 1);
    const labels = await page.evaluate(() => [...document.querySelectorAll('.scene-label')]
      .filter((el) => getComputedStyle(el).visibility !== 'hidden')
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { text: el.textContent, left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      }));
    const overlaps = [];
    for (let i = 0; i < labels.length; i++) {
      for (let j = i + 1; j < labels.length; j++) {
        const a = labels[i], b = labels[j];
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) overlaps.push([a.text, b.text]);
      }
    }
    expect(overlaps).toEqual([]);
  });

});
