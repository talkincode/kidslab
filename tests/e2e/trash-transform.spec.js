import { test, expect } from '@playwright/test';

const URL = '/courseware/trash-transform/';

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

async function sortPod(page, isMobile, material) {
  await openPanel(page, isMobile);
  const btn = page.locator('#podGrid [data-material="' + material + '"]');
  await expect(btn).toBeEnabled();
  await expect.poll(() => page.evaluate(() => window.__trashTransform.animating()), { timeout: 20000 }).toBe(false);
  await btn.click();
  await expect.poll(() => page.evaluate(() => window.__trashTransform.animating()), { timeout: 20000 }).toBe(false);
}

const state = (page) => page.evaluate(() => window.__trashTransform.getState());

test.describe('trash transform 3D recycling workshop', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__e2e_cleared')) {
        localStorage.clear();
        localStorage.setItem('kidslab.lang', 'zh');
        localStorage.setItem('kidslab.sound.muted', 'true');
        sessionStorage.setItem('__e2e_cleared', '1');
      }
    });
  });

  test('sorts shift 1 by material, explains a wrong pod, and explores free and carbon modes', async ({ page }, testInfo) => {
    test.setTimeout(300_000);
    const isMobile = testInfo.project.name === 'mobile';
    const failures = attachFailureTrap(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/垃圾变形记/);
    await expect(page.locator('#scene')).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.__trashTransform?.webgl())).toBe(true);
    await openPanel(page, isMobile);
    await expect(page.locator('#hudProgress')).toContainText('0/4');
    await expect(page.locator('#podGrid [data-material="glass"]')).toBeDisabled();

    // 错投：塑料瓶丢进金属舱
    await sortPod(page, isMobile, 'metal');
    await expect(page.locator('#feedback')).toContainText('塑料');
    expect((await state(page)).mistakes[0]).toBe(1);
    expect((await state(page)).queue[0]).toBe('bottle');

    // 正确分拣四件
    for (const m of ['plastic', 'metal', 'paper', 'plastic']) await sortPod(page, isMobile, m);
    await expect(page.locator('#modal')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('#winStars')).toHaveText('★★☆');
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('kidslab.trash-transform') || 'null')?.completedShifts || [])).toContain(0);
    await openPanel(page, isMobile);
    await page.locator('#nextShiftBtn').click();
    await expect(page.locator('#modal')).toBeHidden();
    expect((await state(page)).shift).toBe(1);
    await openPanel(page, isMobile);
    await expect(page.locator('#podGrid [data-material="glass"]')).toBeEnabled();

    // 自由再生工坊
    await page.locator('#modeStrip [data-mode="free"]').click();
    await expect(page.locator('#freeCard')).toBeVisible();
    await page.locator('#freeGrid [data-item="banana"]').click();
    expect((await state(page)).free.item).toBe('banana');
    await sortPod(page, isMobile, 'paper');
    expect((await state(page)).message.code).toBe('wrong');
    await sortPod(page, isMobile, 'organic');
    expect((await state(page)).message.code).toBe('freeTransform');
    expect((await state(page)).counts.organic).toBe(1);

    // 碳足迹对比
    await page.locator('#modeStrip [data-mode="carbon"]').click();
    await expect(page.locator('#carbonCard')).toBeVisible();
    await page.locator('#carbonMats [data-carbon-mat="metal"]').click();
    await expect(page.locator('#carbonInsight')).toContainText('95');
    await page.locator('#carbonMats [data-carbon-mat="glass"]').click();
    expect((await state(page)).carbon.material).toBe('glass');

    await page.locator('#modeStrip [data-mode="shift"]').click();
    expect((await state(page)).shift).toBe(1);
    expect(failures).toEqual([]);
  });

  test('guided demo walks five bilingual steps and restores the previous state', async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    const isMobile = testInfo.project.name === 'mobile';
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/垃圾变形记/);
    await openPanel(page, isMobile);
    await sortPod(page, isMobile, 'plastic');
    const before = await page.evaluate(() => JSON.stringify(window.__trashTransform.getState()));
    const storageBefore = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
    await page.locator('#demoBtn').click();
    await page.locator('#demoPrevBtn').click(); // 暂停自动推进，避免慢速软件渲染下自动跳步

    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#sidePanel')).not.toHaveClass(/is-open/);
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await expect(page.locator('#demoWhat')).not.toBeEmpty();
    await expect(page.locator('#demoHow')).not.toBeEmpty();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await expect.poll(() => page.evaluate(() => window.__trashTransform.held())).toBe(true);
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await page.locator('#demoNextBtn').click();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('3 / 5');
    expect((await state(page)).counts.plastic).toBe(1);
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#feedback')).not.toBeEmpty();
    expect((await state(page)).shift).toBe(1);
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
    await expect(page.locator('#hudMode')).toContainText('碳足迹');

    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Trash Transformers/);
    await expect(page.locator('#demoTitle')).toHaveText(/carbon/i);
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/垃圾变形记/);

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    const after = await page.evaluate(() => JSON.stringify(window.__trashTransform.getState()));
    expect(after).toBe(before);
    const storageAfter = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
    expect(storageAfter).toBe(storageBefore);
    await openPanel(page, isMobile);
    await expect(page.locator('#hudProgress')).toContainText('1/4');
  });

  test('switches language, theme and sound, and fits the viewport', async ({ page }) => {
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/垃圾变形记/);
    const sound = page.locator('#soundBtn');
    const pressed = await sound.getAttribute('aria-pressed');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', pressed === 'true' ? 'false' : 'true');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', pressed);

    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Trash Transformers/);
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    for (const cam of ['belt', 'pods', 'stage', 'hero']) {
      await page.locator('[data-cam="' + cam + '"]').click();
      await expect(page.locator('[data-cam="' + cam + '"]')).toHaveClass(/is-active/);
    }
    const layout = await page.evaluate(() => ({
      w: document.documentElement.scrollWidth, vw: window.innerWidth,
      h: document.documentElement.scrollHeight, vh: window.innerHeight,
    }));
    expect(layout.w).toBeLessThanOrEqual(layout.vw + 1);
    expect(layout.h).toBeLessThanOrEqual(layout.vh + 1);
  });
});
