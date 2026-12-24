import { test, expect } from '@playwright/test';

const URL = '/courseware/laser-mirrors/';

async function clearStorageOnce(page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__kidslab_e2e_cleared')) {
      sessionStorage.setItem('__kidslab_e2e_cleared', '1');
      localStorage.clear();
    }
  });
}

function attachErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`page: ${err.message}`));
  page.on('requestfailed', (req) => errors.push(`request: ${req.url()}`));
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(`response: ${res.status()} ${res.url()}`);
  });
  return errors;
}

test.describe('laser-mirrors 3D optical lab', () => {
  test('desktop: 3D canvas renders, 5-step guided demo works, sandbox & bilingual/theme toggles work', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await clearStorageOnce(page);
    const errors = attachErrors(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/激光镜屋|Laser Mirror House/);
    await expect(page.locator('#scene canvas')).toBeVisible({ timeout: 20000 });

    // Switch rooms in puzzle mode
    await page.locator('.room-btn[data-room="3"]').click();
    await expect(page.locator('#hudRoom')).toHaveText('L-04');
    await page.locator('#hintBtn').click();
    await expect(page.locator('#statusText')).toContainText(/提示|Hint/);

    // Run 5-step guided demo manually
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('2 / 5');
    await expect(page.locator('#hudAngle')).toContainText('45°');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('3 / 5');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('4 / 5');
    await expect(page.locator('#hudRoom')).toHaveText('L-04');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('5 / 5');
    await expect(page.locator('#hudAngle')).toContainText('30°');
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    // Prior room (L-04) restored cleanly
    await expect(page.locator('#hudRoom')).toHaveText('L-04');

    // Sandbox mode: wavelength & angle controls
    await page.locator('#modeSandboxBtn').click();
    await expect(page.locator('#sandboxSections')).toBeVisible();
    await expect(page.locator('#hudAngle')).toContainText('30°');
    await page.locator('#anglePlus15').click();
    await expect(page.locator('#sandboxAngleVal')).toHaveText('135°');
    await expect(page.locator('#hudAngle')).toContainText('45°');
    await page.locator('.wave-btn[data-wave="red"]').click();
    await expect(page.locator('#wavelengthLabel')).toContainText('650nm');

    // Bilingual switch & theme switch
    const titleBefore = await page.title();
    await page.locator('#langBtn').click();
    await expect(page).not.toHaveTitle(titleBefore);
    const themeBefore = await page.locator('html').getAttribute('data-theme');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', themeBefore === 'dark' ? 'light' : 'dark');

    expect(errors).toEqual([]);
  });

  test('mobile: no horizontal overflow, drawer toggles, and demo closes drawer cleanly', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 375, height: 667 });
    await clearStorageOnce(page);
    const errors = attachErrors(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#scene canvas')).toBeVisible({ timeout: 20000 });

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);

    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#controlPanel')).toHaveClass(/is-open/);

    // Starting demo auto-closes mobile drawer
    await page.locator('#demoBtn').click();
    await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    expect(errors).toEqual([]);
  });
});
