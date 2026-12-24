import { test, expect } from '@playwright/test';

const URL_PATH = '/courseware/wizard-jars/index.html';

function trackErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  return errors;
}

test.describe('wizard-jars 3D alchemy lab', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__wizard_jars_test_init')) {
        localStorage.clear();
        localStorage.setItem('kidslab.lang', 'zh');
        localStorage.setItem('kidslab.theme', 'dark');
        sessionStorage.setItem('__wizard_jars_test_init', '1');
      }
    });
  });

  test('solves all 4 chapters, uses sandbox & 5-step guided demo', async ({ page, isMobile }) => {
    test.setTimeout(90000);
    const errors = trackErrors(page);

    await page.goto(URL_PATH, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/巫师的罐子/);
    await expect(page.locator('#scene canvas')).toBeVisible();

    if (isMobile) {
      await page.locator('#panelToggleBtn').click();
      await expect(page.locator('#controlPanel')).toHaveClass(/is-open/);
    }

    await expect(page.locator('#progressPill')).toContainText('0 / 4');

    // Level 1 wrong attempt (overwrite) then correct attempt
    await page.locator('.spell-card[data-card="set5"]').click();
    await page.locator('#castBtn').click();
    await expect(page.locator('#feedbackBox')).toHaveAttribute('data-tone', 'warn');

    await page.locator('.script-slot[data-slot="0"]').click();
    await page.locator('.spell-card[data-card="add5"]').click();
    await page.locator('#castBtn').click();
    await expect(page.locator('#feedbackBox')).toHaveAttribute('data-tone', 'exact', { timeout: 12000 });
    await expect(page.locator('#progressPill')).toContainText('1 / 4');

    // Level 2: calm3 -> doubleAnger
    await page.locator('#nextStageBtn').click();
    await expect(page.locator('#hudStage')).toContainText('驯龙');
    await page.locator('.spell-card[data-card="calm3"]').click();
    await page.locator('.spell-card[data-card="doubleAnger"]').click();
    await page.locator('#castBtn').click();
    await expect(page.locator('#feedbackBox')).toHaveAttribute('data-tone', 'exact', { timeout: 12000 });
    await expect(page.locator('#progressPill')).toContainText('2 / 4');

    // Level 3: tempRed -> redBlue -> blueTemp
    await page.locator('#nextStageBtn').click();
    await expect(page.locator('#hudStage')).toContainText('交换');
    await page.locator('.spell-card[data-card="tempRed"]').click();
    await page.locator('.spell-card[data-card="redBlue"]').click();
    await page.locator('.spell-card[data-card="blueTemp"]').click();
    await page.locator('#castBtn').click();
    await expect(page.locator('#feedbackBox')).toHaveAttribute('data-tone', 'exact', { timeout: 12000 });
    await expect(page.locator('#progressPill')).toContainText('3 / 4');

    // Level 4: sunAddMoon -> moonDoubleSun
    await page.locator('#nextStageBtn').click();
    await expect(page.locator('#hudStage')).toContainText('合成');
    await page.locator('.spell-card[data-card="sunAddMoon"]').click();
    await page.locator('.spell-card[data-card="moonDoubleSun"]').click();
    await page.locator('#castBtn').click();
    await expect(page.locator('#feedbackBox')).toHaveAttribute('data-tone', 'exact', { timeout: 12000 });
    await expect(page.locator('#progressPill')).toContainText('4 / 4');

    // Sandbox: run quick spell & undo
    await page.locator('.stage-tab[data-stage="sandbox"]').click();
    await expect(page.locator('#sandboxBox')).toBeVisible();
    await page.locator('.spell-chip[data-op="aPlus3"]').click();
    await expect(page.locator('#hudVars')).toContainText('9');
    await page.locator('#sandboxUndoBtn').click();
    await expect(page.locator('#hudVars')).toContainText('6');

    // 5-step Guided Demo (also verifies mobile drawer auto-closes!)
    await page.locator('#demoBtn').click();
    if (isMobile) {
      await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);
    }
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('3 / 5');
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    // Language & Theme toggles
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Wizard's Jars/);
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    expect(errors).toEqual([]);
  });

  test('guided demo does not pollute localStorage progress', async ({ page }) => {
    const errors = trackErrors(page);

    await page.goto(URL_PATH, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/巫师的罐子/);

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    // Advance to step 2 (casts coins = coins + 5)
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await page.waitForTimeout(800);
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    const savedProgress = await page.evaluate(() => localStorage.getItem('kidslab.wizard-jars.v2'));
    expect(savedProgress).toBeNull();
    expect(errors).toEqual([]);
  });
});
