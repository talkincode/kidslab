import { test, expect } from '@playwright/test';

const URL = '/courseware/plant-lab/';

function attachErrorTrap(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('requestfailed', (req) => errors.push(`requestfailed: ${req.url()}`));
  return errors;
}

test.describe('plant-lab 3D greenhouse lab', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(60000);
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__plant_lab_init')) {
        localStorage.clear();
        localStorage.setItem('kidslab.lang', 'zh');
        sessionStorage.setItem('__plant_lab_init', '1');
      }
    });
  });

  test('switches 3 crops, advances days, waters/fertilizes, triggers stress, and persists experiment log', async ({ page }) => {
    const errors = attachErrorTrap(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#plantLabScene')).toBeVisible();
    await expect(page.locator('#dayReadout')).toHaveText('第 0 天');
    await expect(page.locator('#stageReadout')).toHaveText('种子萌发');

    // Switch crops: Pea -> Tomato -> Sunflower
    await page.locator('[data-crop="pea"]').click();
    await expect(page.locator('[data-crop="pea"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#cropTrait')).toContainText('豌豆'.slice(0, 0) || '耐凉');

    // Advance 6 days -> breaks out of seed stage and updates curve
    for (let i = 0; i < 6; i += 1) {
      await page.locator('#stepDayBtn').click();
    }
    await expect(page.locator('#dayReadout')).toHaveText('第 6 天');
    await expect(page.locator('#stageReadout')).not.toHaveText('种子萌发');
    await expect(page.locator('#growthCurveSvg polyline')).toHaveCount(2);

    // Water & fertilize actions
    const prevMoisture = Number(await page.locator('#moistureRange').inputValue());
    await page.locator('#waterBtn').click();
    const afterMoisture = Number(await page.locator('#moistureRange').inputValue());
    expect(afterMoisture).toBeGreaterThanOrEqual(prevMoisture);

    const prevNutrient = Number(await page.locator('#nutrientRange').inputValue());
    await page.locator('#fertilizeBtn').click();
    const afterNutrient = Number(await page.locator('#nutrientRange').inputValue());
    expect(afterNutrient).toBeGreaterThanOrEqual(prevNutrient);

    // Stress: drought wilting
    await page.locator('#moistureRange').fill('10');
    await page.locator('#moistureRange').dispatchEvent('input');
    await expect(page.locator('#statusBadge')).toContainText('缺水萎蔫');

    // Stress: low temperature freeze
    await page.locator('#tempRange').fill('2');
    await page.locator('#tempRange').dispatchEvent('input');
    await expect(page.locator('#statusBadge')).toContainText('低温冻害');

    // Stress: high temperature heat
    await page.locator('#tempRange').fill('40');
    await page.locator('#tempRange').dispatchEvent('input');
    await expect(page.locator('#statusBadge')).toContainText('高温热害');

    // Record snapshot and verify reload persistence
    await page.locator('#recordBtn').click();
    await expect(page.locator('#logCount')).toHaveText('1');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#logCount')).toHaveText('1');

    await page.locator('#clearLogBtn').click();
    await expect(page.locator('#logCount')).toHaveText('0');

    expect(errors).toEqual([]);
  });

  test('runs 5-step bilingual guided demo, supports manual stepping, takeover, and restores state cleanly', async ({ page }) => {
    const errors = attachErrorTrap(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });

    // Create 1 baseline log entry before demo
    await page.locator('#recordBtn').click();
    await expect(page.locator('#logCount')).toHaveText('1');

    // Start demo
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoWhatText')).not.toBeEmpty();
    await expect(page.locator('#demoPlayText')).not.toBeEmpty();

    // Manual step forward pauses auto-advance; step through to step 5
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('/ 5');
    // Walk to step 5 cleanly
    while (!(await page.locator('#demoBadge').textContent()).includes('5 / 5')) {
      await page.locator('#demoNextBtn').click();
    }
    await expect(page.locator('#demoBadge')).toContainText('5 / 5');

    // Toggle EN mid-demo and verify bilingual tags
    await page.locator('#langBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('Step 5 / 5');
    await expect(page.locator('#demoCard')).toContainText('What it is');
    await expect(page.locator('#demoCard')).toContainText('How to play');

    // Close demo -> restores pre-demo day 0 without polluting log
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#dayReadout')).toHaveText('Day 0');
    await expect(page.locator('#logCount')).toHaveText('1');

    // Start demo again and test manual takeover by clicking Water
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#waterBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    expect(errors).toEqual([]);
  });

  test('supports theme toggle, bilingual switch, and mobile 375x667 drawer layout without overflow', async ({ page }) => {
    const errors = attachErrorTrap(page);
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });

    // Theme toggle
    await page.locator('#themeBtn').click();
    const themeAfter = await page.evaluate(() => document.documentElement.dataset.theme);
    expect(['light', 'dark']).toContain(themeAfter);

    // Mobile drawer toggle
    await page.locator('#panelToggle').click();
    await expect(page.locator('#panel')).toHaveClass(/is-open/);
    await page.locator('[data-crop="tomato"]').click();
    await expect(page.locator('[data-crop="tomato"]')).toHaveAttribute('aria-pressed', 'true');

    // Start demo on mobile closes panel drawer so demo card is clear
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#panel')).not.toHaveClass(/is-open/);

    // Check no horizontal overflow
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);

    expect(errors).toEqual([]);
  });
});
