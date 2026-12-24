import { test, expect } from '@playwright/test';

const URL = '/courseware/mystery-box/';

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

test.describe('mystery box 3D senses detective workshop', () => {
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

  test('gathers sense clues, recovers from a wrong guess, solves, and explores maker and look-alike modes', async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    const isMobile = testInfo.project.name === 'mobile';
    const failures = attachFailureTrap(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/神秘盒子/);
    await expect(page.locator('#scene')).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.__mysteryBox?.webgl())).toBe(true);
    await expect(page.locator('#remainingText')).toHaveText('8');
    await openPanel(page, isMobile);

    // 听一听：沙沙声留下刺猬和松果
    await page.locator('[data-sensor="sound"]').click();
    await expect(page.locator('#remainingText')).toHaveText('2');
    await expect(page.locator('[data-sensor="sound"]')).toBeDisabled();
    await expect(page.locator('[data-sensor="sound"] i')).toContainText('沙沙');

    // 猜错松果：退出名单，证据保留
    await page.locator('#suspectGrid [data-guess="7"]').click();
    await expect(page.locator('#feedback')).toContainText('只剩一个嫌疑物了');
    await expect(page.locator('#suspectGrid [data-guess="7"]')).toHaveClass(/is-wrong/);
    await expect(page.locator('#remainingText')).toHaveText('1');
    await expect(page.locator('#hudLeft')).toContainText('★★☆');

    // 摸一摸后锁定刺猬并提交
    await page.locator('[data-sensor="touch"]').click();
    await expect(page.locator('#feedback')).toContainText('刺猬');
    await page.locator('#suspectGrid [data-guess="0"]').click();
    await expect(page.locator('#modalTitle')).toHaveText('是刺猬！');
    await expect(page.locator('#winStars')).toHaveText('★★☆');
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('kidslab.progress.mystery-box') || 'null')?.status)).toBe('completed');

    // 下一只盒子
    await page.locator('#nextBtn').click();
    await expect(page.locator('#modal')).toBeHidden();
    await expect(page.locator('#remainingText')).toHaveText('8');
    await expect(page.locator('#hudClues')).toContainText('第 2 回合');

    // X 光透视开关
    await page.locator('#xrayBtn').click();
    await expect(page.locator('#xrayBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => window.__mysteryBox.xray())).toBe(true);
    await page.locator('#xrayBtn').click();
    await expect(page.locator('#xrayBtn')).toHaveAttribute('aria-pressed', 'false');

    // 反向造箱：菠萝 + 刺刺 → 2 个可能；再加声音 → 唯一
    await page.locator('#modeStrip [data-mode="maker"]').click();
    await expect(page.locator('#hudMode')).toHaveText('反向造箱');
    await page.locator('#makerGrid [data-maker="1"]').click();
    await page.locator('[data-sensor="touch"]').click();
    await expect(page.locator('#hudLeft')).toContainText('2 个可能');
    await expect(page.locator('#makerInsight')).toContainText('刺猬');
    await page.locator('[data-sensor="sound"]').click();
    await expect(page.locator('#hudLeft')).toContainText('1 个可能');
    await expect(page.locator('#feedback')).toContainText('足够');

    // 混淆项对照
    await page.locator('#modeStrip [data-mode="confuse"]').click();
    await expect(page.locator('#hudMode')).toHaveText('混淆项对照');
    await page.locator('#confuseGrid [data-confuse="0"]').click();
    await page.locator('[data-confuse-sense="touch"]').click();
    await expect(page.locator('#confuseInsight')).toContainText('菠萝也一样');
    await page.locator('[data-confuse-sense="shadow"]').click();
    await expect(page.locator('#confuseInsight')).toContainText('这一条就能认出它');
    expect(failures).toEqual([]);
  });

  test('guided demo walks five bilingual steps and restores the previous state', async ({ page }, testInfo) => {
    test.setTimeout(90_000);
    const isMobile = testInfo.project.name === 'mobile';
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/神秘盒子/);
    await openPanel(page, isMobile);
    await page.locator('[data-sensor="smell"]').click();
    const before = await page.evaluate(() => JSON.stringify(window.__mysteryBox.getState()));
    const storageBefore = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#sidePanel')).not.toHaveClass(/is-open/);
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await expect(page.locator('#demoWhat')).not.toBeEmpty();
    await expect(page.locator('#demoHow')).not.toBeEmpty();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await expect(page.locator('#remainingText')).toHaveText('2');
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await expect(page.locator('#remainingText')).toHaveText('8');
    await page.locator('#demoNextBtn').click();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#remainingText')).toHaveText('1');
    await expect(page.locator('#feedback')).toContainText('两条证据');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#feedback')).toHaveText('是刺猬！');
    await expect(page.locator('#xrayBtn')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
    await expect(page.locator('#hudMode')).toHaveText('反向造箱');
    await expect(page.locator('#hudLeft')).toContainText('2 个可能');

    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Mystery Box/);
    await expect(page.locator('#demoTitle')).toHaveText('Make a box & look-alikes');
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/神秘盒子/);

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    const after = await page.evaluate(() => JSON.stringify(window.__mysteryBox.getState()));
    expect(after).toBe(before);
    const storageAfter = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
    expect(storageAfter).toBe(storageBefore);
    await expect(page.locator('#hudMode')).toHaveText('侦探档案');
  });

  test('switches language, theme and sound, and fits the viewport', async ({ page }) => {
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/神秘盒子/);
    const sound = page.locator('#soundBtn');
    await expect(sound).toHaveAttribute('aria-pressed', 'true');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', 'false');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', 'true');

    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Mystery Box/);
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    for (const cam of ['box', 'board', 'top', 'hero']) {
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
