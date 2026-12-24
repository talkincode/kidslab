import { test, expect } from '@playwright/test';

const URL = '/courseware/creature-workshop/';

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

async function pick(page, isMobile, slot, part) {
  await openPanel(page, isMobile);
  await page.locator('#slotNav [data-slot="' + slot + '"]').click();
  await page.locator('#partGrid [data-part="' + part + '"]').click();
}

async function dress(page, isMobile, ears, coat, feet, extra) {
  await pick(page, isMobile, 'ears', ears);
  await pick(page, isMobile, 'coat', coat);
  await pick(page, isMobile, 'feet', feet);
  await pick(page, isMobile, 'extra', extra);
}

async function releaseAndWait(page, isMobile) {
  await openPanel(page, isMobile);
  await page.locator('#releaseBtn').click();
  await expect.poll(() => page.evaluate(() => window.__creatureWorkshop.getState().running), { timeout: 20000 }).toBe(false);
}

const state = (page) => page.evaluate(() => window.__creatureWorkshop.getState());

test.describe('creature workshop 3D eco evolution workshop', () => {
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

  test('recovers from a desert flop, then finishes three habitats', async ({ page }, testInfo) => {
    test.setTimeout(300_000);
    const isMobile = testInfo.project.name === 'mobile';
    const failures = attachFailureTrap(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/造兽工坊/);
    await expect(page.locator('#scene')).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.__creatureWorkshop?.webgl())).toBe(true);
    await openPanel(page, isMobile);
    await expect(page.locator('#missionTitle')).toHaveText('拼一只能在热沙子上活两天的动物');
    await expect(page.locator('#liveText')).toHaveText('待放生');

    await page.locator('#releaseBtn').click();
    await expect(page.locator('#status')).toContainText('四个部位都选好');
    await expect(page.locator('#campNav [data-camp="1"]')).toBeDisabled();

    await dress(page, isMobile, 'hidden', 'oily', 'web', 'tongue');
    await releaseAndWait(page, isMobile);
    await expect(page.locator('#status')).toContainText('耳朵先扛不住');
    await expect(page.locator('#liveLamp')).toHaveAttribute('data-state', 'fail');
    expect((await state(page)).shop.design.feet).toBe('web');

    await dress(page, isMobile, 'big', 'thin', 'pads', 'hump');
    await releaseAndWait(page, isMobile);
    await expect(page.locator('#status')).toContainText('沙漠');
    await expect(page.locator('#fameTitle')).toHaveText('耳廓狐');
    await expect(page.locator('#campNav [data-camp="1"]')).toBeEnabled();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('kidslab.creature-workshop') || 'null')?.completed || [])).toContain(0);

    await openPanel(page, isMobile);
    await page.locator('#campNav [data-camp="1"]').click();
    await expect(page.locator('#missionTitle')).toHaveText('换一身能扛住寒风的装备');
    await expect.poll(() => page.evaluate(() => window.__creatureWorkshop.habitat())).toBe('arctic');
    await releaseAndWait(page, isMobile);
    await expect(page.locator('#status')).toContainText('耳朵先扛不住');

    await dress(page, isMobile, 'small', 'thick', 'snow', 'blubber');
    await releaseAndWait(page, isMobile);
    await expect(page.locator('#status')).toContainText('暴风雪');
    await expect(page.locator('#fameTitle')).toHaveText('北极狐');

    await openPanel(page, isMobile);
    await page.locator('#campNav [data-camp="2"]').click();
    await dress(page, isMobile, 'hidden', 'oily', 'web', 'tongue');
    await releaseAndWait(page, isMobile);
    await expect(page.locator('#completeModal')).toBeVisible({ timeout: 20000 });
    await expect(page.getByRole('heading', { name: '没有最好的身体，只有最合适的身体！' })).toBeVisible();
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('kidslab.progress.creature-workshop') || 'null')?.status)).toBe('completed');
    await page.locator('#modalCloseBtn').click();
    await expect(page.locator('#completeModal')).toBeHidden();
    await openPanel(page, isMobile);
    await expect(page.locator('#hallCount')).toHaveText('3/3');
    expect(failures).toEqual([]);
  });

  test('free lab and habitat compare reuse the same design across habitats', async ({ page }, testInfo) => {
    test.setTimeout(240_000);
    const isMobile = testInfo.project.name === 'mobile';
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/造兽工坊/);
    await openPanel(page, isMobile);
    await page.locator('#modeStrip [data-mode="free"]').click();
    await expect(page.locator('#habitatCard')).toBeVisible();
    await dress(page, isMobile, 'small', 'thick', 'snow', 'blubber');
    await page.locator('#habitatNav [data-habitat="arctic"]').click();
    await expect.poll(() => page.evaluate(() => window.__creatureWorkshop.habitat())).toBe('arctic');
    await releaseAndWait(page, isMobile);
    await expect(page.locator('#status')).toContainText('活下来');
    expect((await state(page)).freeRun.score).toBe(4);
    expect((await state(page)).shop.completed).toEqual([]);

    await openPanel(page, isMobile);
    await page.locator('#modeStrip [data-mode="compare"]').click();
    await expect(page.locator('#compareCard')).toBeVisible();
    await expect(page.locator('#compareList .compare-row')).toHaveCount(3);
    await expect(page.locator('#compareBest')).toContainText('暴风雪');
    await expect(page.locator('#compareList [data-habitat="arctic"]')).toContainText('合适 4/4');
    await expect(page.locator('#compareList [data-habitat="arctic"]')).not.toContainText('undefined');
    await pick(page, isMobile, 'ears', 'big');
    await expect(page.locator('#compareList [data-habitat="arctic"]')).toContainText('合适 3/4');
    await page.locator('#compareList [data-habitat="desert"]').click();
    await expect.poll(() => page.evaluate(() => window.__creatureWorkshop.habitat())).toBe('desert');

    // reload restores mode + design
    await page.reload();
    await expect.poll(() => page.evaluate(() => window.__creatureWorkshop?.getState().mode)).toBe('compare');
    expect((await state(page)).shop.design.ears).toBe('big');
  });

  test('guided demo walks five bilingual steps and restores the previous state', async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    const isMobile = testInfo.project.name === 'mobile';
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/造兽工坊/);
    await pick(page, isMobile, 'ears', 'small');
    const before = await page.evaluate(() => JSON.stringify(window.__creatureWorkshop.getState()));
    const storageBefore = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
    await page.locator('#demoBtn').click();
    await page.locator('#demoPrevBtn').click(); // 暂停自动推进

    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#sidePanel')).not.toHaveClass(/is-open/);
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await expect(page.locator('#demoWhat')).not.toBeEmpty();
    await expect(page.locator('#demoHow')).not.toBeEmpty();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await expect(page.locator('#hudParts')).toContainText('3 / 4');
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await page.locator('#demoNextBtn').click();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('3 / 5');
    await expect(page.locator('#liveLamp')).toHaveAttribute('data-state', 'win');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#liveLamp')).toHaveAttribute('data-state', 'fail');
    await expect.poll(() => page.evaluate(() => window.__creatureWorkshop.habitat())).toBe('arctic');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
    await expect(page.locator('#compareCard')).toBeVisible();

    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Creature Workshop/);
    await expect(page.locator('#demoTitle')).toHaveText(/compare/i);
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/造兽工坊/);

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    const after = await page.evaluate(() => JSON.stringify(window.__creatureWorkshop.getState()));
    expect(after).toBe(before);
    const storageAfter = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
    expect(storageAfter).toBe(storageBefore);
  });

  test('switches language, theme and sound, and fits the viewport', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/造兽工坊/);
    const sound = page.locator('#soundBtn');
    const pressed = await sound.getAttribute('aria-pressed');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', pressed === 'true' ? 'false' : 'true');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', pressed);

    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Creature Workshop/);
    await expect(page.locator('#missionTitle')).toHaveText('Build a creature that can last two days on hot sand');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    for (const cam of ['close', 'tank', 'top', 'hero']) {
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
