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
    canvasHeight: document.querySelector('#fairScene').getBoundingClientRect().height,
  }));

  expect(layout.width).toBeLessThanOrEqual(layout.viewportWidth + 1);
  expect(layout.height).toBeLessThanOrEqual(layout.viewportHeight + 1);
  expect(layout.controls.filter(({ width, height }) => width < 44 || height < 44)).toEqual([]);
  expect(layout.controls.filter(({ font, text }) => font < 14 && text)).toEqual([]);
  expect(layout.statusFont).toBeGreaterThanOrEqual(16);
  expect(layout.canvasHeight).toBeGreaterThanOrEqual(98);
}

async function runTrial(page) {
  await page.locator('#trialBtn').click();
  await expect(page.locator('#experimentReadout')).not.toHaveText('—', { timeout: 5000 });
  await expect(page.locator('#status')).toContainText(/试验频率|experimental frequency/, { timeout: 5000 });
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

async function expectNoAnswer(page, caseIndex) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const text = await visiblePageText(page);
  if (caseIndex === 0) {
    expect(text).not.toMatch(/1\s*\/\s*12/);
    expect(text).not.toMatch(/8\.3\s*%/);
  } else if (caseIndex === 1) {
    expect(text).not.toMatch(/2\s*\/\s*10/);
    expect(text).not.toMatch(/20\s*%/);
  } else {
    expect(text).not.toMatch(/1\s*\/\s*6/);
    expect(text).not.toMatch(/16\.7\s*%/);
    expect(text).not.toMatch(/2\s*\/\s*12/);
  }
  await expect(page.locator('#theoryReadout')).toHaveText('?');
}

async function solveFirstCase(page) {
  await expectNoAnswer(page, 0);
  await runTrial(page);
  await page.locator('[data-verdict="dishonest"]').click();
  await page.locator('#checkBtn').click();
  await expect(page.locator('#status')).toContainText('理论概率是 1/12');
  await page.locator('#nextBtn').click();
}

async function solveSecondCase(page) {
  await expectNoAnswer(page, 1);
  await runTrial(page);
  await page.locator('[data-verdict="honest"]').click();
  await page.locator('#checkBtn').click();
  await expect(page.locator('#status')).toContainText('2/10 = 1/5');
  await page.locator('#nextBtn').click();
}

async function solveThirdCase(page) {
  await expectNoAnswer(page, 2);
  await page.locator('#minusBtn').click({ clickCount: 2 });
  await runTrial(page);
  await page.locator('#checkBtn').click();
  await expect(page.locator('#status')).toContainText('2/12 = 1/6');
  await page.locator('#nextBtn').click();
}

test.describe('carnival truth', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(90000);
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.removeItem('kidslab.carnival-truth');
      localStorage.removeItem('kidslab.progress.carnival-truth');
      localStorage.removeItem('kidslab.sound.muted');
      sessionStorage.setItem('kidslab.starmap', JSON.stringify({ open: true }));
    });
    await page.goto('/courseware/carnival-truth/');
  });

  test('recovers from unsupported verdicts and completes all three probability cases', async ({ page }) => {
    test.setTimeout(90000);
    await expect(page.getByRole('heading', { name: '“一半的人都能中大奖！”是真的吗？' })).toBeVisible();
    await page.locator('#checkBtn').click();
    await expect(page.locator('#status')).toContainText('先启动 1000 次试验');
    await runTrial(page);
    await page.locator('[data-verdict="honest"]').click();
    await page.locator('#checkBtn').click();
    await expect(page.locator('#status')).toContainText('摊主承诺 1/2');
    await expectNoAnswer(page, 0);
    await page.locator('[data-verdict="dishonest"]').click();
    await page.locator('#checkBtn').click();
    await page.locator('#nextBtn').click();

    await expect(page.getByRole('heading', { name: '“每 5 次大约中 1 次”可信吗？' })).toBeVisible();
    await runTrial(page);
    await page.locator('[data-verdict="dishonest"]').click();
    await page.locator('#checkBtn').click();
    await expect(page.locator('#status')).toContainText('把金球数除以总球数');
    await expectNoAnswer(page, 1);
    await page.locator('[data-verdict="honest"]').click();
    await page.locator('#checkBtn').click();
    await page.locator('#nextBtn').click();

    await expect(page.getByRole('heading', { name: '设计一个“诱人但不容易中”的转盘' })).toBeVisible();
    await runTrial(page);
    await page.locator('#checkBtn').click();
    await expect(page.locator('#status')).toContainText('还没达到设计任务');
    await expectNoAnswer(page, 2);
    await page.locator('#minusBtn').click({ clickCount: 2 });
    await page.locator('#checkBtn').click();
    await expect(page.locator('#status')).toContainText('旧数据不能证明新转盘');
    await runTrial(page);
    await page.locator('#checkBtn').click();
    await page.locator('#nextBtn').click();

    await expect(page.getByRole('heading', { name: '你成为了“游园会真相官”！' })).toBeVisible();
    await expect(page.locator('#playAgainBtn')).toBeFocused();
    await expect(page.locator('#course')).toHaveJSProperty('inert', true);
    await expect(page.locator('#topbar')).toHaveJSProperty('inert', true);
    await expect(page.locator('.kidslab-starmap-back')).toBeHidden();
    await page.keyboard.press('Tab');
    await expect(page.locator('#playAgainBtn')).toBeFocused();
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('kidslab.progress.carnival-truth') || 'null')?.status)).toBe('completed');
  });

  test('persists progress and supports language, theme, sound, and target viewports', async ({ page }) => {
    test.setTimeout(90000);
    await page.locator('#soundBtn').click();
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await runTrial(page);
    await page.locator('[data-verdict="dishonest"]').click();
    await page.locator('#langBtn').click();
    await expect(page.getByRole('heading', { name: 'Can “half of all players win big” be true?' })).toBeVisible();
    await expect(page.locator('#status')).toContainText('Verdict chosen');
    await expect(page.locator('#caseNav')).toHaveAttribute('aria-label', 'Case progress');
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-label', 'Turn sound on');
    await expect(page.locator('#minusBtn')).toHaveAttribute('aria-label', 'Remove a prize sector');
    await expectFitsViewport(page);

    await page.reload();
    await expect(page.locator('[data-verdict="dishonest"]')).toHaveClass(/is-selected/);
    await expect(page.locator('#experimentReadout')).not.toHaveText('—');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'true');
    await expectFitsViewport(page);
  });

  test('restores completion and starts a fresh investigation', async ({ page }) => {
    test.setTimeout(90000);
    await solveFirstCase(page);
    await solveSecondCase(page);
    await solveThirdCase(page);
    await page.reload();

    await expect(page.getByRole('heading', { name: '你成为了“游园会真相官”！' })).toBeVisible();
    await page.locator('#playAgainBtn').click();
    await expect(page.getByRole('heading', { name: '“一半的人都能中大奖！”是真的吗？' })).toBeVisible();
    await expect(page.locator('#experimentReadout')).toHaveText('—');
  });

  test('hides theoretical answers before a correct verdict, including the guided demo', async ({ page }) => {
    test.setTimeout(90000);
    for (let index = 0; index < 3; index++) {
      await page.evaluate((caseIndex) => {
        localStorage.setItem('kidslab.carnival-truth', JSON.stringify({
          caseIndex, selectedVerdict: null, prizeSlots: 4, trialWins: null, trialSlots: null,
          solved: false, completed: false, feedback: 'start',
        }));
      }, index);
      await page.reload();
      await expectNoAnswer(page, index);
      await page.locator('#langBtn').click();
      await expectNoAnswer(page, index);
      await page.locator('#langBtn').click();
    }

    await page.evaluate(() => localStorage.removeItem('kidslab.carnival-truth'));
    await page.reload();
    await page.locator('#demoBtn').click();
    for (let step = 0; step < 5; step++) {
      await expect(page.locator('#demoBadge')).toHaveText((step + 1) + ' / 5');
      await expect(page.locator('#demoCard')).toContainText('这是什么');
      await expect(page.locator('#demoCard')).toContainText('怎么玩');
      const demoText = await page.locator('#demoCard').innerText();
      expect(demoText).not.toMatch(/1\s*\/\s*12|2\s*\/\s*10|1\s*\/\s*6|2\s*\/\s*12/);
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
    const nav = await page.locator('#caseNav span').first().evaluate((el) => {
      const style = getComputedStyle(el);
      return { display: style.display, align: style.alignItems, justify: style.justifyContent };
    });
    expect(nav.align).toBe('center');
    expect(nav.justify).toBe('center');
  });
});
