import { test, expect } from '@playwright/test';

const URL = '/courseware/square-root-lab/';

function attachFailureTrap(page) {
  const failures = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') failures.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => failures.push(`pageerror: ${err.message}`));
  page.on('requestfailed', (req) => failures.push(`requestfailed: ${req.url()}`));
  page.on('response', (res) => {
    if (res.status() >= 400) failures.push(`http ${res.status()}: ${res.url()}`);
  });
  return failures;
}

test.describe('square-root-lab 3D workbench', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__e2e_cleared')) {
        localStorage.clear();
        sessionStorage.setItem('__e2e_cleared', '1');
      }
    });
  });

  test('3D tiles, odd layers, Babylonian averaging, Pythagorean diagonals & blueprint challenges', async ({ page }, testInfo) => {
    test.setTimeout(60_000);
    const isMobile = testInfo.project.name === 'mobile';
    const failures = attachFailureTrap(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/平方根建筑师/);
    await expect(page.locator('#scene')).toBeVisible();
    await expect(page.locator('#hudArea')).toHaveText('20');
    await expect(page.locator('#hudRoot')).toContainText('2√5');

    if (isMobile) {
      await page.locator('#panelToggleBtn').click();
      await expect(page.locator('#sidePanel')).toHaveClass(/is-open/);
    }

    // Tiles mode: measure 72 -> 6√2 ≈ 8.4853
    await page.locator('#areaInput').fill('72');
    await page.locator('#measureBtn').click();
    await expect(page.locator('#hudArea')).toHaveText('72');
    await expect(page.locator('#readoutRadical')).toHaveText('6√2');
    await expect(page.locator('#readoutDecimal')).toContainText('≈ 8.4853');

    // Negative input shows error
    await page.locator('#areaInput').fill('-9');
    await page.locator('#measureBtn').click();
    await expect(page.locator('#areaError')).toBeVisible();

    // Toggle odd layers
    await page.locator('#oddLayersBtn').click();
    await expect(page.locator('#oddLayersBtn')).not.toHaveClass(/is-active/);
    await page.locator('#oddLayersBtn').click();
    await expect(page.locator('#oddLayersBtn')).toHaveClass(/is-active/);

    // Babylonian mode: step averaging
    await page.locator('#modePills [data-mode="babylonian"]').click();
    await expect(page.locator('#babylonianControls')).toBeVisible();
    const beforeW = Number(await page.locator('#babWidthVal').textContent());
    await page.locator('#babStepBtn').click();
    const afterW = Number(await page.locator('#babWidthVal').textContent());
    expect(afterW).not.toBe(beforeW);

    // Pythagorean mode: √2
    await page.locator('#modePills [data-mode="pythagorean"]').click();
    await expect(page.locator('#pythagoreanControls')).toBeVisible();
    await page.locator('#pythPresetRow [data-pyth="1,1"]').click();
    await expect(page.locator('#pythAreaVal')).toHaveText('2');
    await expect(page.locator('#pythSideVal')).toContainText('√2');

    // Challenge mode: solve question 1 (49 -> 7 cm)
    await page.locator('#modePills [data-mode="challenge"]').click();
    await expect(page.locator('#challengeControls')).toBeVisible();
    await page.locator('#challengeChoices [data-choice="1"]').click();
    await expect(page.locator('#challengeFeedback')).toHaveClass(/is-ok/);
    await expect(page.locator('#challengeNextBtn')).toBeVisible();

    expect(failures, `Runtime failures:\n${failures.join('\n')}`).toEqual([]);
  });

  test('5-step bilingual guided demo, mobile drawer auto-close, language & theme persistence', async ({ page }, testInfo) => {
    test.setTimeout(60_000);
    const isMobile = testInfo.project.name === 'mobile';
    const failures = attachFailureTrap(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/平方根建筑师/);

    if (isMobile) {
      await page.locator('#panelToggleBtn').click();
      await expect(page.locator('#sidePanel')).toHaveClass(/is-open/);
    }

    // Start guided demo -> mobile drawer closes automatically
    await page.locator('#demoBtn').click();
    if (isMobile) {
      await expect(page.locator('#sidePanel')).not.toHaveClass(/is-open/);
    }
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toHaveText('1 / 5');
    await expect(page.locator('#hudArea')).toHaveText('16');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('2 / 5');
    await expect(page.locator('#hudArea')).toHaveText('20');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('3 / 5');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('4 / 5');
    await expect(page.locator('#hudArea')).toHaveText('5');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('5 / 5');
    await expect(page.locator('#hudArea')).toHaveText('72');

    // Close demo -> restores initial area 20
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudArea')).toHaveText('20');

    // Language & Theme switches persist via SDK
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Square Root Builder/);
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/Square Root Builder/);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    expect(failures, `Runtime failures:\n${failures.join('\n')}`).toEqual([]);
  });
});
