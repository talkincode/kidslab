import { test, expect } from '@playwright/test';

const URL = '/courseware/sensor-lab/index.html';
test.setTimeout(90000);

function attachErrorCollector(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  return errors;
}

async function openClean(page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__e2e_clean')) {
      sessionStorage.setItem('__e2e_clean', '1');
      localStorage.clear();
      localStorage.setItem('kidslab.theme', 'dark');
      localStorage.setItem('kidslab.lang', 'zh');
    }
  });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#scene')).toBeVisible();
  await page.waitForTimeout(450);
}

test.describe('Sensor Principles Lab (Desktop)', () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test.beforeEach(async ({ page }) => { await openClean(page); });

  test('loads 3D workbench without errors and switches all 5 sensors + X-Ray', async ({ page }) => {
    const errors = attachErrorCollector(page);

    await expect(page.locator('.bar__title')).toContainText('传感器原理实验室');
    await expect(page.locator('#physChip')).toContainText('Lux');

    for (const [id, unit] of [
      ['ntc', '°C'],
      ['ultrasonic', 'cm'],
      ['voc', 'ppm'],
      ['mems', '°'],
      ['ldr', 'Lux'],
    ]) {
      await page.locator(`#sensorButtons button[data-sensor="${id}"]`).click();
      await expect(page.locator(`#sensorButtons button[data-sensor="${id}"]`)).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('#physChip')).toContainText(unit);
    }

    // X-Ray toggle
    await page.locator('#xrayQuickBtn').click();
    await expect(page.locator('#xrayQuickBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#xrayPanelBtn')).toHaveAttribute('aria-pressed', 'true');

    expect(errors).toEqual([]);
  });

  test('ADC lab switches 4-bit / 8-bit / 12-bit resolution and smoothing filter', async ({ page }) => {
    const errors = attachErrorCollector(page);

    await page.locator('.tab[data-tab="adc"]').click();
    await expect(page.locator('#pane-adc')).toBeVisible();

    await page.locator('#adcBitButtons button[data-bits="4"]').click();
    await expect(page.locator('#adcLevelsText')).toContainText('16');
    await expect(page.locator('#binaryVal')).toHaveText(/^[01]{4}$/);

    await page.locator('#adcBitButtons button[data-bits="8"]').click();
    await expect(page.locator('#adcLevelsText')).toContainText('256');
    await expect(page.locator('#binaryVal')).toHaveText(/^[01]{8}$/);

    await page.locator('#adcBitButtons button[data-bits="12"]').click();
    await expect(page.locator('#adcLevelsText')).toContainText('4096');
    await expect(page.locator('#binaryVal')).toHaveText(/^[01]{12}$/);

    await page.locator('#filterToggleBtn').click();
    await expect(page.locator('#filterToggleBtn')).toHaveAttribute('aria-pressed', 'false');

    expect(errors).toEqual([]);
  });

  test('Smart threshold tab triggers and resets 3D actuator + theme & language toggle', async ({ page }) => {
    const errors = attachErrorCollector(page);

    await page.locator('.tab[data-tab="trigger"]').click();
    await expect(page.locator('#pane-trigger')).toBeVisible();

    await page.locator('#testTriggerBtn').click();
    await expect(page.locator('#actChip')).toHaveAttribute('data-triggered', 'true');
    await expect(page.locator('#triggerStatusBox')).toHaveAttribute('data-triggered', 'true');

    await page.locator('#testNormalBtn').click();
    await expect(page.locator('#actChip')).toHaveAttribute('data-triggered', 'false');

    // Theme & language toggle
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('.bar__title')).toContainText('Sensor Principles Lab');

    expect(errors).toEqual([]);
  });

  test('5-step guided demo walks through all steps cleanly', async ({ page }) => {
    const errors = attachErrorCollector(page);

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');

    for (let step = 2; step <= 5; step++) {
      await page.locator('#demoNextBtn').click();
      await expect(page.locator('#demoBadge')).toContainText(`${step} / 5`);
    }

    // Finish demo
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    expect(errors).toEqual([]);
  });
});

test.describe('Sensor Principles Lab (Mobile)', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test.beforeEach(async ({ page }) => { await openClean(page); });

  test('mobile drawer starts collapsed, expands cleanly, and demo card does not overlap drawer handle', async ({ page }) => {
    const errors = attachErrorCollector(page);

    await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'false');

    // Expand drawer and switch sensor
    await page.locator('#panelHandle').click();
    await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'true');
    await page.locator('#sensorButtons button[data-sensor="ultrasonic"]').click();
    await expect(page.locator('#physChip')).toContainText('cm');

    // Start guided demo -> drawer auto-collapses & zero overlap between demoCard and panelHandle
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'false');

    const demoBox = await page.locator('#demoCard').boundingBox();
    const handleBox = await page.locator('#panelHandle').boundingBox();
    expect(demoBox).not.toBeNull();
    expect(handleBox).not.toBeNull();
    expect(demoBox.y + demoBox.height).toBeLessThanOrEqual(handleBox.y + 1);

    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();

    expect(errors).toEqual([]);
  });
});

test.describe('Sensor Principles Lab polish checks', () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test.beforeEach(async ({ page }) => { await openClean(page); });

  test('camera buttons refresh pressed state and exiting demo restores prior sensor, camera and panel', async ({ page }) => {
    await page.locator('#sensorButtons button[data-sensor="ntc"]').click();
    await page.locator('#camButtons button[data-cam="adc"]').click();
    await expect(page.locator('#camButtons button[data-cam="adc"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#camButtons button[data-cam="overview"]')).toHaveAttribute('aria-pressed', 'false');

    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#demoNextBtn').click();
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#sensorButtons button[data-sensor="ntc"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#camButtons button[data-cam="adc"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'true');
  });

  test('English mode leaves no Chinese in visible chrome', async ({ page }) => {
    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    const text = (await page.locator('body').innerText()).replaceAll('中文', '');
    expect(text).not.toMatch(/[\u4e00-\u9fff]/);
  });
});
