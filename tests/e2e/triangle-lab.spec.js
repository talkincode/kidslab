import { test, expect } from '@playwright/test';

async function visibleText(page) {
  return page.evaluate(() => document.body.innerText);
}

async function finishStability(page) {
  await page.locator('#loadBtn').click();
  await expect(page.locator('#status')).toContainText('货架歪了');
  await page.locator('#braceBtn').click();
  await expect(page.locator('#status')).toContainText('下一步');
  await page.locator('#loadBtn').click();
  await expect(page.locator('#status')).toContainText('稳稳托住');
  await page.locator('#nextLabBtn').click();
}

async function finishAngles(page) {
  await page.locator('#tearBtn').click();
  await expect(page.locator('#status')).toContainText('= 180°');
  await page.locator('#nextLabBtn').click();
}

test.describe('triangle lab', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.removeItem('kidslab.triangle-lab');
      localStorage.removeItem('kidslab.progress.triangle-lab');
      localStorage.removeItem('kidslab.sound.muted');
    });
    await page.goto('/courseware/triangle-lab/');
  });

  test('recovers from failed experiments and completes all three labs', async ({ page }) => {
    test.setTimeout(90000);
    await expect(page.getByRole('heading', { name: '斜撑让货架不再变形' })).toBeVisible();
    await finishStability(page);

    await expect(page.getByRole('heading', { name: '三个内角拼成一条直线' })).toBeVisible();
    await expect(page.locator('#status')).not.toContainText('180°');
    const canvas = page.locator('#labScene');
    const box = await canvas.boundingBox();
    const knob = await page.evaluate(() => window.__triangleKnob);
    await page.mouse.move(box.x + box.width * 0.42, box.y + box.height * 0.55);
    await finishAngles(page);

    await expect(page.getByRole('heading', { name: '两根短边必须够得着' })).toBeVisible();
    await page.locator('#canBuildBtn').click();
    await expect(page.locator('#status')).toContainText('题目没有换');
    await expect(page.locator('#formulaCard')).toBeHidden();
    await page.locator('#cannotBuildBtn').click();
    await expect(page.locator('#formula')).toContainText('2 cm + 3 cm < 7 cm');
    await page.locator('#canBuildBtn').click();
    await expect(page.locator('#formula')).toContainText('4 cm + 5 cm > 6 cm');
    await page.locator('#cannotBuildBtn').click();

    await expect(page.getByRole('heading', { name: '三角形专家认证！' })).toBeVisible();
    await expect(page.locator('#playAgainBtn')).toBeFocused();
    await expect(page.locator('#course')).toHaveJSProperty('inert', true);
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('kidslab.progress.triangle-lab') || 'null')?.status)).toBe('completed');
  });

  test('supports sound, language, theme, persistence, and target viewports', async ({ page }) => {
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#soundBtn').click();
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#langBtn').click();
    await expect(page.getByRole('heading', { name: 'A Diagonal Brace Stops the Wobble' })).toBeVisible();
    await expect(page.locator('#missionNav')).toHaveAttribute('aria-label', 'Lab stations');

    await page.locator('#loadBtn').click();
    await page.locator('#braceBtn').click();
    await page.locator('#loadBtn').click();
    await page.locator('#nextLabBtn').click();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Three Angles Make a Straight Line' })).toBeVisible();
    await expect(page.locator('#recordCount')).toHaveText('1/3');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('restores completed labs and can start over', async ({ page }) => {
    test.setTimeout(90000);
    await finishStability(page);
    await finishAngles(page);
    await page.locator('#cannotBuildBtn').click();
    await page.locator('#canBuildBtn').click();
    await page.locator('#cannotBuildBtn').click();
    await page.reload();
    await expect(page.getByRole('heading', { name: '三角形专家认证！' })).toBeVisible();
    await page.locator('#playAgainBtn').click();
    await expect(page.getByRole('heading', { name: '斜撑让货架不再变形' })).toBeVisible();
    await expect(page.locator('#recordCount')).toHaveText('0/3');
  });

  test('hides conclusions before a correct answer, including the guided demo', async ({ page }) => {
    test.setTimeout(90000);
    let text = await visibleText(page);
    expect(text).not.toContain('180°');
    await page.locator('#loadBtn').click();
    await page.locator('#braceBtn').click();
    await page.locator('#loadBtn').click();
    await page.locator('#nextLabBtn').click();
    text = await visibleText(page);
    expect(text).not.toContain('180°');
    expect(text).toMatch(/\d+°/);
    await page.locator('#tearBtn').click();
    await expect(page.locator('#formula')).toContainText('= 180°');
    await page.locator('#nextLabBtn').click();
    text = await visibleText(page);
    expect(text).not.toMatch(/2 cm \+ 3 cm\s*</);
    await page.locator('#canBuildBtn').click();
    text = await visibleText(page);
    expect(text).not.toMatch(/2 cm \+ 3 cm\s*</);

    await page.locator('#demoBtn').click();
    for (let step = 0; step < 5; step++) {
      await expect(page.locator('#demoBadge')).toHaveText((step + 1) + ' / 5');
      await expect(page.locator('#demoCard')).toContainText('这是什么');
      await expect(page.locator('#demoCard')).toContainText('怎么玩');
      const demoText = await page.locator('#demoCard').innerText();
      expect(demoText).not.toContain('180°');
      await page.locator('#demoNextBtn').click();
    }
    await expect(page.locator('#demoCard')).toBeHidden();
  });

  test('keeps the 390px top bar inside the viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    const bar = await page.evaluate(() => {
      const top = document.querySelector('#topbar');
      const rect = top.getBoundingClientRect();
      return { left: rect.left, right: rect.right, scroll: top.scrollWidth, client: top.clientWidth, vw: innerWidth };
    });
    expect(bar.left).toBeGreaterThanOrEqual(-1);
    expect(bar.right).toBeLessThanOrEqual(bar.vw + 1);
    expect(bar.scroll).toBeLessThanOrEqual(bar.client + 1);
  });
});
