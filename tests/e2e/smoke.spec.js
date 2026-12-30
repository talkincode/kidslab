import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const manifest = JSON.parse(
  readFileSync(new URL('../../courseware/index.json', import.meta.url), 'utf8'),
);

// 依赖 three.js/WebGL 的重课件，CI 软件渲染下需要更长超时
const HEAVY_WEBGL_COURSES = new Set([
  'plant-lab',
  'magic-cube',
  'huarong-dao',
  'venn-port',
  'optics-lab',
  'solar-explorer',
  'welcome',
  'statistics-sampling-lab',
  'ice-maker-lab',
  'density-detective-lab',
  'ph-lab',
  'function-grapher',
  'llm-next-word-lab',
  'cpu-lab',
  'induction-lab',
  'pressure-buoyancy-lab',
  'ohms-law-lab',
  'plant-xray',
  'wave-band',
  'molecule-disco',
  'cloud-factory',
  'eco-island',
  'strata-dig',
  'rainbow-stage',
  'island-water',
  'air-garage',
  'tiny-harbor',
  'vacuum-lab',
  'ice-bridges',
  'metamorph-hotel',
  'mini-pyramid',
  'wolf-calendar',
  'electric-mouse',
  'earth-dj',
  'body-rafting',
  'star-sailor',
  'hanoi-tower',
  'turtle-studio',
  'laser-mirrors',
  'clock-town',
  'fraction-lab',
  'lantern-lane',
  'wizard-jars',
  'truth-island',
  'carry-factory',
  'sudoku-zoo',
  'square-root-lab',
  'grid-tower',
  'bug-hospital',
  'combo-closet',
  'mystery-box',
  'trash-transform',
  'creature-workshop',
  'detective-board',
  'fox-stones',
  'esp32-lab',
  'raspberry-pi-lab',
  'sensor-lab',
  'ferry-tales',
  'orchard-orders',
]);

async function storedValue(page, key) {
  const state = await page.context().storageState();
  const origin = new URL(page.url()).origin;
  return state.origins
    .find((entry) => entry.origin === origin)
    ?.localStorage.find((entry) => entry.name === key)
    ?.value ?? null;
}

function observeFailures(page) {
  const failures = [];
  page.on('console', (message) => {
    if (message.type() === 'error') failures.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => failures.push(`page: ${error.message}`));
  page.on('requestfailed', (request) => {
    failures.push(`request: ${request.url()} (${request.failure()?.errorText || 'failed'})`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(`response: ${response.status()} ${response.url()}`);
  });
  return failures;
}

async function expectHealthyPage(page, failures) {
  await expect(page.locator('body')).toBeVisible();
  const overflow = await page.evaluate(() => {
    const viewportWidth = document.documentElement.clientWidth;
    return [...document.body.querySelectorAll('*')]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return false;
        if (rect.right <= viewportWidth + 1) return false;
        for (let parent = element.parentElement; parent; parent = parent.parentElement) {
          const style = getComputedStyle(parent);
          if (['auto', 'scroll', 'hidden', 'clip'].includes(style.overflowX)) return false;
        }
        return true;
      })
      .slice(0, 5)
      .map((element) => `${element.tagName.toLowerCase()}#${element.id}.${element.className}`);
  });
  expect(overflow, 'page must not contain visible horizontal overflow').toEqual([]);
  expect(failures, 'page must load without browser or resource errors').toEqual([]);
}

async function dragOrchardField(page, startIndex, endIndex) {
  await page.locator('#grid').evaluate((grid) => grid.scrollIntoView({ block: 'center' }));
  const start = await page.locator('.cell').nth(startIndex).boundingBox();
  const end = await page.locator('.cell').nth(endIndex).boundingBox();
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2);
  await page.mouse.up();
}

test.describe('main site', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.clear());
  });

  test('search and category filters update the visible courseware', async ({ page }) => {
    const failures = observeFailures(page);
    await page.goto('/');
    await expect(page.locator('#grid .card').first()).toBeVisible();

    const cards = page.locator('#grid .card');
    const initialCount = await cards.count();
    expect(initialCount).toBeGreaterThan(1);

    const searchable = manifest.courses.find((course) =>
      !course.pinned && course.levels.includes('primary'));
    await page.locator('#searchInput').fill(searchable.title.zh);
    await expect.poll(() => cards.count()).toBeLessThan(initialCount);
    await expect(cards.first()).toHaveAttribute('href', searchable.path);

    await page.locator('#searchInput').fill('');
    await expect.poll(() => cards.count()).toBe(initialCount);
    const mobileMenu = await page.locator('#menuBtn').isVisible();
    if (mobileMenu) await page.locator('#menuBtn').click();
    await page.locator('#catList button[data-cat="math"]').click();
    await expect.poll(() => cards.count()).toBeLessThan(initialCount);
    if (mobileMenu) {
      await expect.poll(() =>
        page.locator('#sidebar').evaluate((sidebar) =>
          Math.round(sidebar.getBoundingClientRect().right))).toBeLessThanOrEqual(0);
    }
    await expectHealthyPage(page, failures);
  });

  test('special category filters show recently explored and newly created courseware', async ({ page }) => {
    const primary = manifest.courses.filter((course) => !course.pinned && course.levels.includes('primary'));
    const older = primary[0];
    const newer = primary[1];
    const newestCourses = primary.filter((course) => course.badge === 'new');
    expect(newestCourses.length).toBeGreaterThan(0);

    await page.addInitScript(({ olderId, newerId }) => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem(`kidslab.progress.${olderId}`, JSON.stringify({
        status: 'played',
        stage: 'started',
        updatedAt: 1_000,
      }));
      localStorage.setItem(`kidslab.progress.${newerId}`, JSON.stringify({
        status: 'completed',
        stage: 'final',
        updatedAt: 2_000,
      }));
    }, { olderId: older.id, newerId: newer.id });

    await page.goto('/');
    const cards = page.locator('#grid .card');
    await expect(cards.first()).toBeVisible();

    const openMenuIfNeeded = async () => {
      if (await page.locator('#menuBtn').isVisible()) await page.locator('#menuBtn').click();
    };

    await openMenuIfNeeded();
    await expect(page.locator('#catList button[data-cat="recent"] .cat__name')).toHaveText('最近探索的');
    await expect(page.locator('#catList button[data-cat="newest"] .cat__name')).toHaveText('最新创建的');
    await expect(page.locator('#catList button[data-cat="recent"] .cat__count')).toHaveText('2');
    await page.locator('#catList button[data-cat="recent"]').click();

    await expect.poll(async () => cards.count()).toBe(3); /* welcome 置顶 + 2 个探索过 */
    await expect(cards.nth(1)).toHaveAttribute('href', newer.path);
    await expect(cards.nth(2)).toHaveAttribute('href', older.path);

    await openMenuIfNeeded();
    await page.locator('#catList button[data-cat="newest"]').click();
    await expect.poll(async () => {
      const hrefs = await cards.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')));
      return hrefs.filter((href) => href !== 'courseware/welcome/index.html').length;
    }).toBe(newestCourses.length);

    const visibleNewest = await cards.evaluateAll((nodes) =>
      nodes
        .map((node) => node.getAttribute('href'))
        .filter((href) => href && href !== 'courseware/welcome/index.html'));
    const expectedNewest = [...newestCourses]
      .sort((a, b) => (b.order ?? 0) - (a.order ?? 0) || a.id.localeCompare(b.id))
      .map((course) => course.path);
    expect(visibleNewest).toEqual(expectedNewest);

    await page.locator('#langBtn').click();
    await openMenuIfNeeded();
    await expect(page.locator('#catList button[data-cat="recent"] .cat__name')).toHaveText('Recently explored');
    await expect(page.locator('#catList button[data-cat="newest"] .cat__name')).toHaveText('Newly created');
  });

  test('knowledge star map searches, focuses results, switches layouts, and persists sound', async ({ page }) => {
    const failures = observeFailures(page);
    const searchable = manifest.courses.find((course) => !course.pinned && course.title?.zh);
    await page.addInitScript(() => localStorage.setItem('kidslab.lang', 'zh'));
    await page.goto('/');
    await page.locator('#starmapBtn').click();

    const atlas = page.locator('#starmap');
    await expect(atlas).toBeVisible();
    await expect(atlas.locator('.starmap__modes button')).toHaveCount(6);
    await expect(atlas.locator('[data-layout="nebula"]')).toHaveAttribute('aria-pressed', 'true');

    await atlas.locator('[data-layout="knowledge"]').click();
    await expect(atlas.locator('[data-layout="knowledge"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(atlas.locator('[data-layout="nebula"]')).toHaveAttribute('aria-pressed', 'false');

    await atlas.locator('[data-layout="blackhole"]').click();
    await expect(atlas.locator('[data-layout="blackhole"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(atlas.locator('.starmap__hint')).toContainText(/黑洞|black hole/i);

    /* 点击画布中心进入/退出黑洞内部预览（穿膜过场以 data-bh-fx 标记） */
    const canvas = atlas.locator('canvas');
    const box = await canvas.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(atlas.locator('.starmap__hint')).toContainText(/内部|Inside/i, { timeout: 4000 });
    await expect(atlas).not.toHaveAttribute('data-bh-fx', 'cross', { timeout: 4000 });
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(atlas.locator('.starmap__hint')).toContainText(/穿梭|tunnels/i, { timeout: 4000 });
    await expect(atlas).not.toHaveAttribute('data-bh-fx', 'cross', { timeout: 4000 });

    const starSearch = atlas.locator('#starmapSearch');
    await starSearch.fill(searchable.title.zh);
    await expect(atlas.locator('.starmap__results')).toBeVisible();
    await expect(atlas.locator('.starmap__result').first()).toContainText(searchable.title.zh);
    await atlas.locator('.starmap__result').first().click();
    await expect(atlas.locator('.starmap__info')).toBeVisible();
    await expect(atlas.locator('.starmap__info')).toContainText(searchable.title.zh);
    await expect(atlas.locator('.starmap__info a')).toHaveAttribute('href', searchable.path);

    const sound = atlas.locator('.starmap__sound');
    await expect(sound).toHaveAttribute('aria-pressed', 'false');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => localStorage.getItem('kidslab.sound.muted'))).toBe('1');

    await atlas.locator('.starmap__close').click();
    await expect(atlas).toBeHidden();
    await expectHealthyPage(page, failures);
  });

  test('course cards show local played and completed states in both languages', async ({ page }) => {
    const [playedCourse, completedCourse] = manifest.courses.filter((course) =>
      !course.pinned && course.levels.includes('primary')).slice(0, 2);
    await page.addInitScript(({ playedId, completedId }) => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem(`kidslab.progress.${playedId}`, JSON.stringify({ status: 'played', stage: 'started' }));
      localStorage.setItem(`kidslab.progress.${completedId}`, JSON.stringify({ status: 'completed', stage: 'final' }));
    }, { playedId: playedCourse.id, completedId: completedCourse.id });
    await page.goto('/');

    const playedCard = page.locator(`a.card[href="${playedCourse.path}"]`);
    const completedCard = page.locator(`a.card[href="${completedCourse.path}"]`);
    await expect(playedCard).toHaveAttribute('data-progress', 'played');
    await expect(playedCard.locator('.card__progress')).toHaveText('玩过');
    await expect(completedCard).toHaveAttribute('data-progress', 'completed');
    await expect(completedCard.locator('.card__progress')).toHaveText('已完成');

    await page.locator('#langBtn').click();
    await expect(playedCard.locator('.card__progress')).toHaveText('Played');
    await expect(completedCard.locator('.card__progress')).toHaveText('Completed');

    let confirmation = '';
    page.once('dialog', (dialog) => {
      confirmation = dialog.message();
      dialog.accept();
    });
    if (await page.locator('#menuBtn').isVisible()) await page.locator('#menuBtn').click();
    await page.getByRole('button', { name: 'Clear local progress' }).click();
    expect(confirmation).toBe('Clear all local course progress? Language and theme settings will stay unchanged.');
    await expect(page.locator('.card__progress')).toHaveCount(0);
    await expect(page.locator('#clearProgressBtn')).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('kidslab.lang'))).toBe('en');
    expect(await page.evaluate(() =>
      Object.keys(localStorage).filter((key) => key.startsWith('kidslab.progress.')))).toEqual([]);
  });

  test('main site still works when browser storage becomes unavailable', async ({ page }) => {
    const failures = observeFailures(page);
    await page.addInitScript(() => {
      localStorage.setItem('kidslab.progress.unavailable', JSON.stringify({ status: 'played' }));
      for (const method of ['getItem', 'setItem', 'removeItem']) {
        Object.defineProperty(Storage.prototype, method, {
          configurable: true,
          value() { throw new DOMException('Storage disabled', 'SecurityError'); },
        });
      }
    });
    await page.goto('/');

    await expect(page.locator('#grid .card').first()).toBeVisible();
    if (await page.locator('#menuBtn').isVisible()) await page.locator('#menuBtn').click();
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('#clearProgressBtn').click();
    await expectHealthyPage(page, failures);
  });
});

test.describe('fraction pizzeria', () => {
  test('marks rounded decimal and percent conversions as approximate', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('kidslab.lang', 'zh'));
    await page.goto('/courseware/fraction-lab/');

    // 3D 版分数披萨店：左上 HUD「小数 · 百分数」合并显示，初始 3/4
    const decPct = page.locator('#hudDecPct');
    await expect(page.locator('#hudFraction')).toHaveText('3/4');
    await expect(decPct).toHaveText('0.75 · 75%');

    // 手机端控制台是底部抽屉，先点「控制台」打开
    const drawerBtn = page.locator('#panelToggleBtn');
    if (await drawerBtn.isVisible()) await drawerBtn.click();

    // 3/4 → 1/4：有限小数，不加 ≈
    await page.getByRole('button', { name: '减少分子' }).click({ clickCount: 2 });
    await expect(page.locator('#hudFraction')).toHaveText('1/4');
    await expect(decPct).toHaveText('0.25 · 25%');

    // 1/4 → 1/3：无限循环小数，小数与百分数都必须标为近似值 ≈
    await page.getByRole('button', { name: '减少分母' }).click();
    await expect(page.locator('#hudFraction')).toHaveText('1/3');
    await expect(decPct).toHaveText('≈ 0.333 · ≈ 33.3%');
  });
});
