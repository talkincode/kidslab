import { test, expect } from '@playwright/test';

const URL = '/courseware/grid-tower/';

function attachFailureTrap(page) {
  const failures = [];
  page.on('console', (msg) => { if (msg.type() === 'error') failures.push(`console: ${msg.text()}`); });
  page.on('pageerror', (err) => failures.push(`pageerror: ${err.message}`));
  page.on('response', (res) => { if (res.status() >= 400) failures.push(`http ${res.status()}: ${res.url()}`); });
  return failures;
}

async function openPanel(page, isMobile) {
  if (isMobile && !(await page.locator('#sidePanel').evaluate((el) => el.classList.contains('is-open')))) {
    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#sidePanel')).toHaveClass(/is-open/);
  }
}

async function solveZone(page, id, value) {
  await page.locator(`#zoneList [data-zone="${id}"]`).click();
  await page.locator(`#answerGrid [data-answer="${value}"]`).click();
}

test.describe('grid-tower 3D construction site', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__e2e_cleared')) {
        localStorage.clear();
        localStorage.setItem('kidslab.lang', 'zh');
        sessionStorage.setItem('__e2e_cleared', '1');
      }
    });
  });

  test('builds all three blueprints, demolition, hints, sandbox and guided demo', async ({ page }, testInfo) => {
    test.setTimeout(90_000);
    const isMobile = testInfo.project.name === 'mobile';
    const failures = attachFailureTrap(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/格子大厦/);
    await expect(page.locator('#scene')).toBeVisible();
    await expect(page.locator('#hudPlan')).toHaveText('13 × 6');
    await openPanel(page, isMobile);

    // locked level
    await page.locator('[data-mode="2"]').click();
    await expect(page.locator('#feedbackText')).toContainText('先完成前一张施工图');

    // warm-up
    await page.locator('#zoneList [data-zone="0-0"]').click();
    await page.locator('#answerGrid [data-answer="50"]').click();
    await expect(page.locator('#feedbackText')).toContainText('数小了');
    await page.locator('#hintBtn').click();
    await expect(page.locator('#hintText')).toContainText('提示 1/3');
    await page.locator('#hintBtn').click();
    await expect(page.locator('#hintText')).toContainText('提示 2/3');
    await page.locator('#answerGrid [data-answer="60"]').click();
    await expect(page.locator('#hudZones')).toHaveText('1 / 2');
    await solveZone(page, '0-1', 18);
    await page.locator('#answerGrid [data-answer="78"]').click();
    await expect(page.getByRole('heading', { name: '第一栋楼封顶！' })).toBeVisible();
    await expect(page.locator('#modalXray')).toContainText('竖式 X 光');

    // skyscraper
    await page.locator('#nextBtn').click();
    await openPanel(page, isMobile);
    await expect(page.locator('#hudPlan')).toHaveText('23 × 14');
    await solveZone(page, '0-0', 200);
    await solveZone(page, '0-1', 30);
    await solveZone(page, '1-0', 80);
    await solveZone(page, '1-1', 12);
    await page.locator('#xrayBtn').click();
    await expect(page.locator('#xrayBody')).toContainText('322');
    await page.locator('#answerGrid [data-answer="322"]').click();
    await expect(page.getByRole('heading', { name: '摩天楼全部亮灯！' })).toBeVisible();

    // demolition
    await page.locator('#nextBtn').click();
    await openPanel(page, isMobile);
    await expect(page.locator('#demolishBtn')).toBeVisible();
    await page.locator('#demolishBtn').click();
    await expect(page.locator('#equation')).toContainText('还剩 288 间');
    await page.locator('#demolishBtn').click();
    await expect(page.locator('#equation')).toContainText('还剩 264 间');
    await page.locator('#answerGrid [data-answer="24"]').click();
    await expect(page.locator('#feedbackText')).toContainText('太多了');
    await page.locator('#answerGrid [data-answer="13"]').click();
    await expect(page.getByRole('heading', { name: '拆迁规划完成！' })).toBeVisible();
    await expect(page.locator('#equation')).toContainText('312 ÷ 24 = 13');
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('kidslab.progress.grid-tower') || 'null')?.status)).toBe('completed');
    await page.locator('#nextBtn').click();

    // sandbox
    await openPanel(page, isMobile);
    await page.locator('[data-mode="sandbox"]').click();
    await expect(page.locator('#sandboxCard')).toBeVisible();
    await page.locator('#sbSplitB').fill('5');
    await page.locator('#sbSplitB').dispatchEvent('input');
    await page.locator('#sbA').fill('18');
    await page.locator('#sbA').dispatchEvent('input');
    await page.locator('#sbB').fill('12');
    await page.locator('#sbB').dispatchEvent('input');
    await expect(page.locator('#hudPlan')).toHaveText('18 × 12');
    await expect(page.locator('#sbFormula')).toContainText('= 216');
    await expect(page.locator('#zoneList .zone-chip')).toHaveCount(4);

    // guided demo
    if (isMobile) await page.locator('#panelCloseBtn').click();
    const before = await page.evaluate(() => JSON.stringify(window.__gridTower.getState()));
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoTitle')).toContainText('23 × 14');
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    const after = await page.evaluate(() => JSON.stringify(window.__gridTower.getState()));
    expect(after).toBe(before);

    // language + theme + sound toggles
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Grid Tower/);
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(failures).toEqual([]);
  });

  test('fits the viewport without horizontal overflow', async ({ page }) => {
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/格子大厦/);
    const layout = await page.evaluate(() => ({
      w: document.documentElement.scrollWidth, vw: window.innerWidth,
      h: document.documentElement.scrollHeight, vh: window.innerHeight,
    }));
    expect(layout.w).toBeLessThanOrEqual(layout.vw + 1);
    expect(layout.h).toBeLessThanOrEqual(layout.vh + 1);
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    const card = await page.locator('#demoCard').boundingBox();
    const vp = page.viewportSize();
    expect(card.x).toBeGreaterThanOrEqual(0);
    expect(card.y + card.height).toBeLessThanOrEqual(vp.height + 1);
  });
});
