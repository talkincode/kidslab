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