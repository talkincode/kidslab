import { test, expect } from '@playwright/test';

const URL = '/courseware/hanoi-tower/';

async function clearStorageOnce(page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__hanoi_cleared')) {
      localStorage.clear();
      sessionStorage.setItem('__hanoi_cleared', '1');
    }
  });
}

function attachErrors(page) {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

test.describe('Tower of Hanoi 3D workshop', () => {
  test('desktop: renders 3D canvas, enforces rules, hint, disc switching, bilingual & 5-step demo', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'desktop-only layout assertions');
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await clearStorageOnce(page);
    const errors = attachErrors(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#hanoiScene canvas')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('#hudMoves')).toContainText('0 / 15');
    await expect(page.locator('#hudFormula')).toContainText('15');

    // Switch to 3 discs (min 7)
    await page.locator('.disc-btn[data-n="3"]').click();
    await expect(page.locator('#hudMoves')).toContainText('0 / 7');

    // Move disc 1: A -> C
    await page.locator('.peg-btn[data-peg="0"]').click();
    await page.locator('.peg-btn[data-peg="2"]').click();
    await expect(page.locator('#hudMoves')).toContainText('1 / 7', { timeout: 5000 });

    // Illegal move: disc 2 (A) -> disc 1 (C) should be rejected
    await page.locator('.peg-btn[data-peg="0"]').click();
    await page.locator('.peg-btn[data-peg="2"]').click();
    await expect(page.locator('#statusToast')).toHaveClass(/is-bad/);
    await expect(page.locator('#hudMoves')).toContainText('1 / 7');

    // Hint & Undo
    await page.locator('#hintBtn').click();
    await expect(page.locator('#statusToast')).toHaveClass(/is-good/);
    await page.locator('#undoBtn').click();
    await expect(page.locator('#hudMoves')).toContainText('0 / 7');

    // Guided 5-step demo & clean restore
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('2 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('3 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('4 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('5 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudMoves')).toContainText('0 / 7');

    // Bilingual switch & dark theme
    const titleBefore = await page.locator('h1').textContent();
    await page.locator('#langBtn').click();
    await expect(page.locator('h1')).not.toHaveText(titleBefore || '');
    const themeBefore = await page.locator('html').getAttribute('data-theme');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', themeBefore === 'dark' ? 'light' : 'dark');

    expect(errors).toEqual([]);
  });

  test('mobile: no horizontal overflow and drawer toggles cleanly', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 375, height: 667 });
    await clearStorageOnce(page);
    const errors = attachErrors(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#hanoiScene canvas')).toBeVisible({ timeout: 20000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);

    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#controlPanel')).toHaveClass(/is-open/);
    expect(errors).toEqual([]);
  });
});
