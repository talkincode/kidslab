import { test, expect } from '@playwright/test';

test.describe('robo-pet school', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.removeItem('kidslab.robo-pet-school');
      localStorage.removeItem('kidslab.progress.robo-pet-school');
    });
    await page.goto('/courseware/robo-pet-school/');
  });

  test('labels examples, corrects the narrow model, and tests the park', async ({ page }) => {
    const labels = await page.locator('[data-label]').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-label')));
    expect(labels[0]).toBe('not-ball');
    await page.locator('[data-label="not-ball"]').click();
    await expect(page.locator('#status')).toContainText('再看看');
    await page.locator('[data-label="ball"]').click();
    await expect(page.locator('#status')).toContainText('标签记下了');
    await page.locator('[data-label="not-ball"]').click();
    await page.locator('[data-label="not-ball"]').click();
    await page.locator('[data-label="not-ball"]').click();
    await expect(page.locator('#status')).toContainText('四个例子都贴好了');
    await page.locator('#nextLessonBtn').click();

    await page.locator('#biasBtn').click();
    await expect(page.locator('#status')).toContainText('信心 42%');
    const second = await page.locator('[data-label]').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-label')));
    expect(second[0]).toBe('not-ball');
    await page.locator('[data-label="ball"]').click();
    await page.locator('[data-label="not-ball"]').click();
    await page.locator('[data-label="not-ball"]').click();
    await page.locator('#retrainBtn').click();
    await page.locator('#retestBtn').click();
    await expect(page.locator('#status')).toContainText('信心 96%');
    await page.locator('#nextLessonBtn').click();

    for (let i = 0; i < 6; i++) {
      await page.locator('#decideBtn').click();
      await expect(page.locator('#readC')).not.toHaveText('—');
      await page.locator('#nextObjectBtn').click();
    }
    await expect(page.locator('#finale')).toBeVisible();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('kidslab.progress.robo-pet-school') || 'null')?.status)).toBe('completed');
  });

  test('five-step demo and 390px top bar', async ({ page }) => {
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    for (let i = 0; i < 4; i++) await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
    await page.setViewportSize({ width: 390, height: 844 });
    const box = await page.locator('#topbar').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(391);
  });
});
