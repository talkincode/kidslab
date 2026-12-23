import { test, expect } from '@playwright/test';

const URL = '/courseware/mini-pyramid/';

function attachErrorCollector(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  return errors;
}

async function clearStorageOnce(page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('kidslab.e2e.mini-pyramid.cleared')) {
      localStorage.clear();
      sessionStorage.setItem('kidslab.e2e.mini-pyramid.cleared', '1');
    }
  });
}

test.describe('Mini Pyramid 3D Simple Machines Lab', () => {
  test('desktop: ramp, lever, pulley physics, friction, logs, theme/lang/views & 5-step guided demo', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await clearStorageOnce(page);
    const errors = attachErrorCollector(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#pyramidScene canvas')).toBeVisible({ timeout: 20000 });

    // 1. Default steep ramp (4.5 m, 1200 N): 800 N > 450 N -> too steep
    await expect(page.locator('#hudForce')).toHaveText('800 N');
    await expect(page.locator('#hudDistance')).toHaveText('4.5 m');
    await expect(page.locator('#hudWork')).toHaveText('3600 J');
    await expect(page.locator('#hudStatus')).toContainText('坡太陡');

    // Lengthen ramp to 10.0 m -> 360 N <= 450 N, ideal work still 3600 J!
    await page.locator('#rampSlider').fill('10');
    await page.locator('#rampSlider').dispatchEvent('input');
    await expect(page.locator('#hudForce')).toHaveText('360 N');
    await expect(page.locator('#hudDistance')).toHaveText('10 m');
    await expect(page.locator('#hudWork')).toHaveText('3600 J');
    await expect(page.locator('#hudStatus')).toContainText('可以搬运');

    // Start hauling
    await page.locator('#liftBtn').click();

    // 2. Lever station: move fulcrum close to worker (2.0 m) -> high-force lever, cannot lift
    await page.locator('[data-machine="lever"]').click();
    await page.locator('#leverSlider').fill('2');
    await page.locator('#leverSlider').dispatchEvent('input');
    await expect(page.locator('#leverClassBadge')).toContainText('费力杠杆');
    await expect(page.locator('#hudStatus')).toContainText('费力杠杆');

    // Move fulcrum close to stone (6.0 m) -> force-saving lever, 400 N <= 450 N, d = 3 m
    await page.locator('#leverSlider').fill('6');
    await page.locator('#leverSlider').dispatchEvent('input');
    await expect(page.locator('#leverClassBadge')).toContainText('省力杠杆');
    await expect(page.locator('#hudForce')).toHaveText('400 N');
    await expect(page.locator('#hudDistance')).toHaveText('3 m');
    await expect(page.locator('#hudStatus')).toContainText('可以搬运');

    // 3. Pulley station: 1 strand (fixed) vs 4 strands -> 4x less force, 4x more rope
    await page.locator('[data-machine="pulley"]').click();
    await page.locator('[data-strands="1"]').click();
    await expect(page.locator('#hudForce')).toHaveText('1200 N');
    await expect(page.locator('#hudDistance')).toHaveText('3 m');
    await expect(page.locator('#hudStatus')).toContainText('定滑轮不省力');

    await page.locator('[data-strands="4"]').click();
    await expect(page.locator('#hudForce')).toHaveText('300 N');
    await expect(page.locator('#hudDistance')).toHaveText('12 m');
    await expect(page.locator('#hudWork')).toHaveText('3600 J');
    await expect(page.locator('#hudStatus')).toContainText('可以搬运');

    // 4. Friction toggle increases real work above 3600 J
    await page.locator('#toggleFriction').check();
    const frictionWork = parseInt((await page.locator('#hudWork').textContent()) || '0', 10);
    expect(frictionWork).toBeGreaterThan(3600);
    await page.locator('#toggleFriction').uncheck();
    await expect(page.locator('#hudWork')).toHaveText('3600 J');

    // 5. Experiment log record, reload persistence, and clear
    await page.locator('#recordBtn').click();
    await expect(page.locator('#logList .log-item')).toHaveCount(1);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#logList .log-item')).toHaveCount(1);
    await page.locator('#clearLogsBtn').click();
    await expect(page.locator('#logList .log-item')).toHaveCount(0);

    // 6. Camera presets, Force X-Ray toggle, theme & language switch
    await page.locator('[data-view="side"]').click();
    await expect(page.locator('[data-view="side"]')).toHaveClass(/is-active/);
    await page.locator('#toggleForces').uncheck();
    await expect(page.locator('#toggleForces')).not.toBeChecked();
    await page.locator('#toggleForces').check();

    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');

    // 7. 5-step Guided Demo: step through, check no overlap with control panel, clean restore on exit
    // Pre-demo state: pulley, 4 strands, 1200 N, 0 logs
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');
    await expect(page.locator('#hudForce')).toHaveText('800 N'); // step 1 ramp 4.5 m

    // Verify demoCard does not overlap controlPanel on desktop
    const [cardBox, panelBox] = await Promise.all([
      page.locator('#demoCard').boundingBox(),
      page.locator('#controlPanel').boundingBox(),
    ]);
    expect(cardBox).not.toBeNull();
    expect(panelBox).not.toBeNull();
    expect(cardBox.x + cardBox.width).toBeLessThan(panelBox.x);

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('2 / 5');
    await expect(page.locator('#hudForce')).toHaveText('360 N');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('3 / 5');
    await expect(page.locator('#hudForce')).toHaveText('400 N');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('4 / 5');
    await expect(page.locator('#hudForce')).toHaveText('300 N');

    // Exit demo -> restores exact pre-demo state cleanly without polluting logs
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('[data-machine="pulley"]')).toHaveClass(/is-active/);
    await expect(page.locator('[data-strands="4"]')).toHaveClass(/is-active/);
    await expect(page.locator('#logList .log-item')).toHaveCount(0);

    // 8. Smooth user handover during demo
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('[data-weight="600"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#weightReadout')).toHaveText('600 N');

    expect(errors).toEqual([]);
  });

  test('mobile: drawer opens/closes and auto-collapses when guided demo starts', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 390, height: 844 });
    await clearStorageOnce(page);
    const errors = attachErrorCollector(page);

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#pyramidScene canvas')).toBeVisible({ timeout: 20000 });

    // Open mobile drawer
    await expect(page.locator('#panelToggleBtn')).toBeVisible();
    await page.locator('#panelToggleBtn').click();
    await expect(page.locator('#controlPanel')).toHaveClass(/is-open/);

    // Starting guided demo auto-collapses drawer & shows demoCard cleanly
    await page.locator('#demoBtn').click();
    await expect(page.locator('#controlPanel')).not.toHaveClass(/is-open/);
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    expect(errors).toEqual([]);
  });
});
