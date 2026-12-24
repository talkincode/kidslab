import { test, expect } from '@playwright/test';

const URL = '/courseware/bug-hospital/';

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

async function diagnose(page, line) {
  await page.locator(`#codeList [data-line="${line}"]`).click();
  await page.locator('#stepBtn').click();
  await page.locator('#autoBtn').click();
}

test.describe('bug-hospital 3D program clinic', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__e2e_cleared')) {
        localStorage.clear();
        localStorage.setItem('kidslab.lang', 'zh');
        sessionStorage.setItem('__e2e_cleared', '1');
      }
    });
  });

  test('diagnoses three patients, compares, uses workshop and guided demo', async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    const isMobile = testInfo.project.name === 'mobile';
    const failures = attachFailureTrap(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/虫虫医院/);
    await expect(page.locator('#scene')).toBeVisible();
    await expect(page.locator('#hudCase')).toHaveText('01');
    await openPanel(page, isMobile);
    await expect(page.locator('#stepBtn')).toBeDisabled();

    // case 1: counter
    await page.locator('#codeList [data-line="3"]').click();
    await expect(page.locator('#tip')).toContainText('预测命中');
    await page.locator('#stepBtn').click();
    await expect(page.locator('#hudPhase')).toHaveText('② 听诊');
    await page.locator('#autoBtn').click();
    await expect(page.locator('#hudPhase')).toHaveText('③ 手术');
    await expect(page.locator('#outputValue')).toHaveText('5 颗');
    await page.locator('#patches [data-patch="1"]').click();
    await expect(page.locator('#tip')).toContainText('再比较一下');
    await page.locator('#patches [data-patch="0"]').click();
    await expect(page.locator('#hudStatus')).toHaveText('程序恢复健康');
    await expect(page.locator('#outputValue')).toHaveText('4 颗');
    await page.locator('#compareBtn').click();
    await expect(page.locator('#hudStatus')).toHaveText('健康程序对照中');
    await page.locator('#compareBtn').click();
    await page.locator('#nextBtn').click();

    // case 2: robot
    await openPanel(page, isMobile);
    await expect(page.locator('#hudCase')).toHaveText('02');
    await diagnose(page, 0);
    await expect(page.locator('#watchList')).toContainText('−3');
    await page.locator('#patches [data-patch="1"]').click();
    await expect(page.locator('#outputValue')).toHaveText('位置 3');
    await page.locator('#nextBtn').click();

    // case 3: cart
    await openPanel(page, isMobile);
    await expect(page.locator('#hudCase')).toHaveText('03');
    await diagnose(page, 3);
    await expect(page.locator('#outputValue')).toHaveText('循环中…');
    await page.locator('#patches [data-patch="2"]').click();
    await expect(page.locator('#hudPhase')).toHaveText('✓ 康复');
    await page.locator('#nextBtn').click();
    await expect(page.locator('#win')).toBeVisible();
    await expect(page.locator('#report')).toContainText('预测命中 2/3');
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('kidslab.progress.bug-hospital') || 'null')?.status)).toBe('completed');
    await page.locator('#replayBtn').click();
    await expect(page.locator('#win')).toBeHidden();

    // workshop
    await openPanel(page, isMobile);
    await page.locator('[data-mode="workshop"]').click();
    await expect(page.locator('#workshopCard')).toBeVisible();
    await page.locator('#wsPrograms [data-program="2"]').click();
    await page.locator('#wsBugs [data-bug="2"]').click();
    await expect(page.locator('#codeList [data-line="1"]')).toContainText('当 步数 < 6');
    await diagnose(page, 1);
    await expect(page.locator('#hudPhase')).toHaveText('✓ 找到病灶');
    await expect(page.locator('#codeList [data-line="1"]')).toHaveClass(/is-bug/);
    await page.locator('#compareBtn').click();
    await expect(page.locator('#codeList [data-line="1"]')).toContainText('当 步数 < 4');

    // guided demo restores prior state and does not write storage
    if (isMobile) await page.locator('#panelCloseBtn').click();
    const before = await page.evaluate(() => JSON.stringify(window.__bugHospital.getState()));
    const storageBefore = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await expect(page.locator('#demoWhat')).not.toBeEmpty();
    await expect(page.locator('#demoHow')).not.toBeEmpty();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoTitle')).toContainText('单步听诊');
    await expect(page.locator('#hudPhase')).toHaveText('③ 手术');
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await page.locator('#demoNextBtn').click();
    await page.locator('#demoNextBtn').click();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    const after = await page.evaluate(() => JSON.stringify(window.__bugHospital.getState()));
    expect(after).toBe(before);
    const storageAfter = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
    expect(storageAfter).toBe(storageBefore);

    // language + theme
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Bug Hospital/);
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(failures).toEqual([]);
  });

  test('fits the viewport without horizontal overflow', async ({ page }) => {
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/虫虫医院/);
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
