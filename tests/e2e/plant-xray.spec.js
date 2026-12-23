import { test, expect } from '@playwright/test';

const URL = '/courseware/plant-xray/';

function attachErrorTrap(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('requestfailed', (req) => errors.push(`requestfailed: ${req.url()}`));
  return errors;
}

test.describe('plant-xray 3D lab', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(60000);
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__plant_xray_init')) {
        localStorage.clear();
        localStorage.setItem('kidslab.lang', 'zh');
        sessionStorage.setItem('__plant_xray_init', '1');
      }
    });
  });

  test('loads 3D canvas, toggles X-ray, focuses organs, and updates environment boundaries', async ({ page }) => {
    const errors = attachErrorTrap(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#plantScene')).toBeVisible();
    await expect(page.locator('#waterFlowReadout')).toContainText('mm/s');
    await expect(page.locator('#photoReadout')).toContainText('mg/h');

    // Toggle X-ray
    const xrayBtn = page.locator('#xrayBtn');
    await expect(xrayBtn).toHaveAttribute('aria-pressed', 'false');
    await xrayBtn.click();
    await expect(xrayBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(xrayBtn).toContainText('X 光：开');

    // Focus organs
    await page.locator('[data-focus="root"]').click();
    await expect(page.locator('#focusReadout')).toContainText('根系与根毛');
    await page.locator('[data-focus="flower"]').click();
    await expect(page.locator('#focusReadout')).toContainText('花朵生殖结构');

    // Darkness boundary -> photosynthesis 0.0 mg/h
    await page.locator('#sunlightRange').fill('0');
    await page.locator('#sunlightRange').dispatchEvent('input');
    await expect(page.locator('#photoReadout')).toHaveText('0.0 mg/h');
    await expect(page.locator('#statusBadge')).toContainText('无光');

    // Drought boundary -> wilting alert
    await page.locator('#sunlightRange').fill('80');
    await page.locator('#sunlightRange').dispatchEvent('input');
    await page.locator('#waterRange').fill('10');
    await page.locator('#waterRange').dispatchEvent('input');
    await expect(page.locator('#statusBadge')).toContainText('缺水萎蔫预警');

    // Record observation & persist across reload
    await page.locator('#recordBtn').click();
    await expect(page.locator('#obsCount')).toHaveText('1');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#obsCount')).toHaveText('1');

    await page.locator('#clearObsBtn').click();
    await expect(page.locator('#obsCount')).toHaveText('0');

    expect(errors).toEqual([]);
  });

  test('runs 5-step bilingual guided demo, supports manual stepping, takeover, and restores state without polluting log', async ({ page }) => {
    const errors = attachErrorTrap(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });

    // Record 1 baseline observation before demo
    await page.locator('#recordBtn').click();
    await expect(page.locator('#obsCount')).toHaveText('1');

    // Start guided demo and immediately pause auto-timer via manual step
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoWhatText')).not.toBeEmpty();
    await expect(page.locator('#demoPlayText')).not.toBeEmpty();

    // Click Next to pause auto-timer; if auto-advance fired mid-click on slow software WebGL, step Prev back to Step 2
    await page.locator('#demoNextBtn').click();
    if ((await page.locator('#demoBadge').textContent()) === '步骤 3 / 5') {
      await page.locator('#demoPrevBtn').click();
    }
    await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
    await expect(page.locator('#xrayBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#focusReadout')).toContainText('根系');

    // Step 3 focuses leaf with high sunlight
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 5');
    await expect(page.locator('#focusReadout')).toContainText('叶片');

    // Switch to English mid-demo
    await page.locator('#langBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('Step 3 / 5');
    await expect(page.locator('#demoTitle')).toContainText('Sunlit Leaves');

    // Step 4 & Step 5 then Finish restores pre-demo state & keeps 1 observation
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('Step 4 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toHaveText('Step 5 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#obsCount')).toHaveText('1');

    // Start demo again and take over via X-ray button
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#xrayBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    // Theme toggle works cleanly
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    expect(errors).toEqual([]);
  });

  test('renders cleanly on mobile viewport without horizontal overflow', async ({ page }) => {
    const errors = attachErrorTrap(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#plantScene')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    // Expand panel on mobile and start demo
    await page.locator('#panelHandle').click();
    await expect(page.locator('#sunlightRange')).toBeVisible();
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();

    expect(errors).toEqual([]);
  });
});
