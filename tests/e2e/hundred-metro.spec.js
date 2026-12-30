import { test, expect } from '@playwright/test';

test.describe('hundred metro', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
    });
    await page.goto('/courseware/hundred-metro/');
    if ((page.viewportSize()?.width || 1280) <= 960) {
      const toggle = page.locator('#panelToggleBtn');
      if (await toggle.isVisible()) await toggle.click();
    }
  });

  test('rides express and local trains to the goal', async ({ page }) => {
    await expect(page.locator('#missionText')).toContainText('67');
    await page.locator('.move[data-delta="-10"]').click();
    await page.locator('.move[data-delta="-10"]').click();
    await expect(page.locator('#currentText')).toHaveText('3');
    await expect(page.locator('.move[data-delta="-10"]')).toBeDisabled();
    await page.locator('#resetBtn').click();
    await expect(page.locator('#currentText')).toHaveText('23');
    for (let i = 0; i < 4; i += 1) await page.locator('.move[data-delta="10"]').click();
    for (let i = 0; i < 4; i += 1) await page.locator('.move[data-delta="1"]').click();
    await expect(page.locator('#winTitle')).toContainText('满星到达');
    await expect(page.locator('#secretEquation')).toContainText('23 + 4×10 + 4×1 = 67');
  });

  test('undo returns to the previous stop and demo restores state', async ({ page }) => {
    await page.locator('.move[data-delta="10"]').click();
    await expect(page.locator('#currentText')).toHaveText('33');
    await page.locator('#undoBtn').click();
    await expect(page.locator('#currentText')).toHaveText('23');
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#currentText')).toHaveText('23');
  });
});
