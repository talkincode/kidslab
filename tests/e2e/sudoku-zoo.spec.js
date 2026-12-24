import { test, expect } from '@playwright/test';

const URL_PATH = '/courseware/sudoku-zoo/';

function trackErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`page: ${err.message}`));
  page.on('requestfailed', (req) => {
    errors.push(`request: ${req.url()} (${req.failure()?.errorText || 'failed'})`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().endsWith('/favicon.ico')) {
      errors.push(`http ${res.status()}: ${res.url()}`);
    }
  });
  return errors;
}

test.describe('Sudoku Zoo 3D courseware', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('kidslab.e2e.init')) {
        sessionStorage.setItem('kidslab.e2e.init', '1');
        localStorage.clear();
      }
    });
  });

  test('renders 3D zoo park, supports cell deduction, conflict detection, notes, levels, demo, theme & lang', async ({ page }, testInfo) => {
    const errors = trackErrors(page);
    const isMobile = testInfo.project.name.includes('mobile');

    await page.goto(URL_PATH, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/数独动物园/);
    await expect(page.locator('#scene canvas')).toBeVisible();
    await expect(page.locator('#hudLevel')).toContainText('4×4');

    // Open mobile drawer if on mobile
    if (isMobile) {
      await page.locator('#panelToggleBtn').click();
      await expect(page.locator('#sidePanel')).toHaveClass(/is-open/);
    }

    // Select an empty cell via synchronized board map and place a note
    const emptyCell = page.locator('#miniGrid .mini-cell:not(.is-given)').first();
    await emptyCell.click();
    await expect(emptyCell).toHaveClass(/is-sel/);

    await page.locator('#noteModeBtn').click();
    await expect(page.locator('#noteModeBtn')).toHaveClass(/is-active/);
    await page.locator('#animalTray .pet-btn').first().click();
    await expect(emptyCell.locator('.mini-cell__notes')).toBeVisible();

    // Turn off notes and trigger Deduction Hint + Apply Hint
    await page.locator('#noteModeBtn').click();
    await page.locator('#hintBtn').click();
    await expect(page.locator('#applyHintBtn')).toBeVisible();
    await page.locator('#applyHintBtn').click();
    await expect(page.locator('#hudProgress')).toContainText('1 /');

    // Undo restores progress
    await page.locator('#undoBtn').click();
    await expect(page.locator('#hudProgress')).toContainText('0 /');

    // Switch to 6x6 level
    await page.locator('#levelPills [data-level="l2"]').click();
    await expect(page.locator('#hudLevel')).toContainText('6×6');

    // Toggle Number Mode
    await page.locator('#numModeBtn').click();
    await expect(page.locator('#numModeBtn')).toHaveClass(/is-active/);

    // Guided Demo 5 steps (auto-closes mobile drawer if open)
    await page.locator('#demoBtn').click();
    if (isMobile) {
      await expect(page.locator('#sidePanel')).not.toHaveClass(/is-open/);
    }
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('3 / 5');
    await expect(page.locator('#hudStatusChip')).toHaveClass(/is-warn/);
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('4 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    // Language & Theme toggles
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Sudoku Zoo/);
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    expect(errors).toEqual([]);
  });

  test('guided demo does not pollute localStorage progress', async ({ page }) => {
    const errors = trackErrors(page);

    await page.goto(URL_PATH, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/数独动物园/);

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('3 / 5');
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    const saved = await page.evaluate(() => localStorage.getItem('kidslab.sudoku-zoo.v3'));
    expect(saved).toBeNull();
    expect(errors).toEqual([]);
  });
});
