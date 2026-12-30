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
    lessonFont: Number.parseFloat(getComputedStyle(document.querySelector('#lessonText')).fontSize),
    canvasHeight: document.querySelector('#mapCanvas').getBoundingClientRect().height,
  }));

  expect(layout.width).toBeLessThanOrEqual(layout.viewportWidth + 1);
  expect(layout.height).toBeLessThanOrEqual(layout.viewportHeight + 1);
  expect(layout.controls.filter(({ width, height }) => width < 44 || height < 44)).toEqual([]);
  expect(layout.controls.filter(({ font, text }) => font < 14 && text)).toEqual([]);
  expect(layout.statusFont).toBeGreaterThanOrEqual(16);
  expect(layout.lessonFont).toBeGreaterThanOrEqual(16);
  expect(layout.canvasHeight).toBeGreaterThanOrEqual(98);
}

async function setCoordinate(page, x, y) {
  await page.locator('[data-axis="x"][data-delta="1"]').click({ clickCount: x });
  await page.locator('[data-axis="y"][data-delta="1"]').click({ clickCount: y });
}

async function solveFirstMission(page) {
  await expectNoAnswerBeforeLaunch(page, 0);
  await setCoordinate(page, 4, 7);
  await page.locator('#dispatchBtn').click();
  await expect(page.locator('#status')).toContainText('(4, 7)');
  await page.locator('#nextBtn').click();
}

async function solveSecondMission(page) {
  await expectNoAnswerBeforeLaunch(page, 1);
  await setCoordinate(page, 5, 5);
  await page.locator('#dispatchBtn').click();
  await expect(page.locator('#status')).toContainText('(5, 5) + (+1, −2) = (6, 3)');
  await page.locator('#nextBtn').click();
}

async function solveThirdMission(page) {
  await page.locator('[data-route="0"]').click();
  await expectNoAnswerBeforeLaunch(page, 2);
  await page.locator('#dispatchBtn').click();
  for (let waypoint = 0; waypoint < 6; waypoint += 1) {
    await page.locator(`[data-waypoint="${waypoint}"]`).click();
  }
  await page.locator('#dispatchBtn').click();
  await expect(page.locator('#status')).toContainText('横街或纵街');
  await page.locator('#nextBtn').click();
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

async function expectNoAnswerBeforeLaunch(page, mission) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const text = await visiblePageText(page);
  const pair = (x, y) => new RegExp('[（(]\\s*' + x + '\\s*[,，]\\s*' + y + '\\s*[）)]');
  if (mission === 0) {
    expect(text).not.toMatch(pair(4, 7));
  } else if (mission === 1) {
    expect(text).not.toMatch(pair(5, 5));
  } else {
    for (const [x, y] of [[3, 0], [3, 4], [6, 4], [6, 7], [9, 7], [9, 9], [6, 0], [9, 4], [3, 7]]) {
      expect(text).not.toMatch(pair(x, y));
    }
    expect(text).not.toMatch(/(?:3000|2400|4000)\s*(?:m|米)/);
  }
}

test.describe('drone post office', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(90000);
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.removeItem('kidslab.drone-post');
      localStorage.removeItem('kidslab.progress.drone-post');
      localStorage.removeItem('kidslab.sound.muted');
      sessionStorage.setItem('kidslab.starmap', JSON.stringify({ open: true }));
    });
    await page.goto('/courseware/drone-post/');
  });

  test('recovers from navigation mistakes and completes three urgent deliveries', async ({ page }) => {
    test.setTimeout(90000);
    await expect(page.getByRole('heading', { name: '把图书送到图书馆' })).toBeVisible();
    await setCoordinate(page, 7, 4);
    await page.locator('#dispatchBtn').click();
    await expect(page.locator('#status')).toContainText('横坐标在前');
    await page.locator('#resetBtn').click();
    await solveFirstMission(page);

    await expect(page.getByRole('heading', { name: '风会把无人机吹偏 (+1, −2)' })).toBeVisible();
    await setCoordinate(page, 6, 3);
    await page.locator('#dispatchBtn').click();
    await expect(page.locator('#status')).toContainText('(7, 1)');
    await page.locator('#resetBtn').click();
    await solveSecondMission(page);

    await expect(page.getByRole('heading', { name: '选出 3 km 的跨城航线' })).toBeVisible();
    await page.locator('#dispatchBtn').click();
    await expect(page.locator('#status')).toContainText('先选择一条航线');
    await page.locator('[data-route="1"]').click();
    await page.locator('#dispatchBtn').click();
    await expect(page.locator('#status')).toContainText('不是 3 km');
    await page.locator('[data-route="0"]').click();
    await page.locator('#dispatchBtn').click();
    await expect(page.locator('#status')).toContainText('依次选 6 个航点');
    await page.locator('[data-waypoint="2"]').click();
    await expect(page.locator('#status')).toContainText('斜穿楼群');
    for (let waypoint = 0; waypoint < 6; waypoint += 1) {
      await page.locator(`[data-waypoint="${waypoint}"]`).click();
    }
    await page.locator('#dispatchBtn').click();
    await expect(page.locator('#status')).toContainText('六段航线都沿横街或纵街飞行');
    await page.locator('#nextBtn').click();

    await expect(page.getByRole('heading', { name: '你成为了“星光领航员”！' })).toBeVisible();
    await expect(page.locator('#playAgainBtn')).toBeFocused();
    await expect(page.locator('#course')).toHaveJSProperty('inert', true);
    await expect(page.locator('#topbar')).toHaveJSProperty('inert', true);
    await expect(page.locator('.kidslab-starmap-back')).toBeHidden();
    await page.keyboard.press('Tab');
    await expect(page.locator('#playAgainBtn')).toBeFocused();
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('kidslab.progress.drone-post') || 'null')?.status)).toBe('completed');
  });

  test('persists progress and supports language, theme, sound, and target viewports', async ({ page }) => {
    test.setTimeout(90000);
    await page.locator('#soundBtn').click();
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await solveFirstMission(page);
    await setCoordinate(page, 5, 5);
    await page.locator('#langBtn').click();
    await expect(page.getByRole('heading', { name: 'Wind will shift the drone by (+1, −2)' })).toBeVisible();
    await expect(page.locator('#status')).toContainText('Command (5, 5) entered');
    await expect(page.locator('#missionNav')).toHaveAttribute('aria-label', 'Flight progress');
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-label', 'Turn sound on');
    await expect(page.locator('[data-axis="x"][data-delta="-1"]')).toHaveAttribute('aria-label', 'Decrease x by 1');
    await expectFitsViewport(page);

    await page.reload();
    await expect(page.locator('#xValue')).toHaveText('5');
    await expect(page.locator('#yValue')).toHaveText('5');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'true');
    await expectFitsViewport(page);
    await page.locator('#dispatchBtn').click();
    await page.locator('#nextBtn').click();
    await page.locator('[data-route="0"]').click();
    await page.locator('#dispatchBtn').click();
    await expect(page.locator('[data-waypoint="0"]')).toBeVisible();
    await expectFitsViewport(page);
  });

  test('restores completion and starts a fresh night shift', async ({ page }) => {
    test.setTimeout(90000);
    await solveFirstMission(page);
    await solveSecondMission(page);
    await solveThirdMission(page);
    await page.reload();

    await expect(page.getByRole('heading', { name: '你成为了“星光领航员”！' })).toBeVisible();
    await expect(page.locator('.kidslab-starmap-back')).toBeHidden();
    await page.locator('#playAgainBtn').click();
    await expect(page.getByRole('heading', { name: '把图书送到图书馆' })).toBeVisible();
    await expect(page.locator('#xValue')).toHaveText('0');
    await expect(page.locator('#yValue')).toHaveText('0');
  });

  test('does not reveal answer coordinates before launch in any mission or demo', async ({ page }) => {
    test.setTimeout(90000);
    const headings = [
      ['把图书送到图书馆', 'Deliver the book to the library'],
      ['风会把无人机吹偏 (+1, −2)', 'Wind will shift the drone by (+1, −2)'],
      ['选出 3 km 的跨城航线', 'Choose the route that is exactly 3 km'],
    ];
    for (let mission = 0; mission < 3; mission++) {
      await page.evaluate((missionIndex) => {
        localStorage.setItem('kidslab.drone-post', JSON.stringify({ missionIndex, x: 0, y: 0 }));
      }, mission);
      await page.reload();
      for (let language = 0; language < 2; language++) {
        if (language === 1) await page.locator('#langBtn').click();
        await expect(page.getByRole('heading', { name: headings[mission][language], exact: true })).toBeVisible();
        await expectNoAnswerBeforeLaunch(page, mission);
        if (mission === 1) await expect(page.locator('#missionPrompt')).toContainText('(6, 3)');

        if (mission === 0) {
          await page.locator('#demoBtn').click();
          for (let step = 0; step < 5; step++) {
            await expect(page.locator('#demoBadge')).toHaveText((step + 1) + ' / 5');
            await expectNoAnswerBeforeLaunch(page, 0);
            const demoText = await page.locator('#demoCard').innerText();
            expect(demoText).not.toMatch(/[（(]\s*(?:4\s*[,，]\s*7|5\s*[,，]\s*5|9\s*[,，]\s*9)\s*[）)]/);
            await page.locator('#demoNextBtn').click();
          }
        }
      }
      await page.locator('#langBtn').click();

      if (mission === 2) {
        await page.locator('[data-route="0"]').click();
        await expectNoAnswerBeforeLaunch(page, 2);
      }
    }
  });

  test('keeps a single origin label and separates scene labels', async ({ page }, testInfo) => {
    if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 390, height: 844 });

    async function checkLabels() {
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const data = await page.evaluate(() => {
        const all = [...document.querySelectorAll('.scene-label')];
        const labels = all.map((el) => {
          const r = el.getBoundingClientRect();
          return {
            text: el.textContent,
            tick: el.classList.contains('tick'),
            visible: getComputedStyle(el).visibility === 'visible',
            left: r.left, right: r.right, top: r.top, bottom: r.bottom,
          };
        });
        return labels;
      });
      expect(data.filter((label) => label.tick && label.text === '0')).toHaveLength(1);
      expect(data.filter((label) => label.tick && label.visible)).toHaveLength(19);
      const visible = data.filter((label) => label.visible);
      expect(visible).toHaveLength(data.length - (await page.evaluate(() =>
        JSON.parse(localStorage.getItem('kidslab.drone-post') || '{}').missionIndex === 2 &&
        !JSON.parse(localStorage.getItem('kidslab.drone-post') || '{}').routeReady ? 1 : 0)));
      const overlaps = [];
      for (let i = 0; i < visible.length; i++) {
        for (let j = i + 1; j < visible.length; j++) {
          const a = visible[i], b = visible[j];
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) overlaps.push([a.text, b.text]);
        }
      }
      expect(overlaps).toEqual([]);
    }

    await checkLabels();
    await solveFirstMission(page);
    await checkLabels();
    await solveSecondMission(page);
    await checkLabels();
    await page.locator('[data-route="0"]').click();
    await page.locator('#dispatchBtn').click();
    await checkLabels();
  });
});
