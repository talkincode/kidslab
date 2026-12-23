import { test, expect } from '@playwright/test';

test.setTimeout(60000);

async function ensurePanelOpen(page) {
  const handle = page.locator('#panelHandle');
  if ((await handle.getAttribute('aria-expanded')) === 'false') {
    await handle.click();
  }
}

async function setRange(page, id, value) {
  await ensurePanelOpen(page);
  await page.locator('#' + id).fill(String(value));
}

function trackErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push('console: ' + msg.text());
  });
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push('http ' + res.status() + ': ' + res.url());
  });
  return errors;
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('ohm_init')) {
      localStorage.clear();
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.ohms-law-lab.sound', 'true');
      sessionStorage.setItem('ohm_init', '1');
    }
  });
  await page.goto('/courseware/ohms-law-lab/');
});

test('verifies Ohm law I=U/R, knife switch open/close, rheostat and bulb overload protection', async ({ page }) => {
  const errors = trackErrors(page);

  await expect(page.locator('#circuitScene')).toBeVisible();
  await expect(page.locator('#voltReadout')).toHaveText('3.0 V');
  await expect(page.locator('#ampReadout')).toHaveText('0.3 A');
  await expect(page.locator('#resistorReadout')).toHaveText('10 Ω');
  await expect(page.locator('#powerReadout')).toHaveText('0.90 W');

  // Raise voltage to 6.0 V -> 0.6 A
  await setRange(page, 'voltageSelect', 6);
  await expect(page.locator('#ampReadout')).toHaveText('0.6 A');
  await expect(page.locator('#powerReadout')).toHaveText('3.60 W');

  // Swap fixed resistor to 20 Ω -> 0.3 A
  await page.locator('[data-ohm="20"]').click();
  await expect(page.locator('#resistorReadout')).toHaveText('20 Ω');
  await expect(page.locator('#ampReadout')).toHaveText('0.3 A');

  // Open knife switch -> 0 A & recording disabled
  await page.locator('#switchBtn').click();
  await expect(page.locator('#ampReadout')).toHaveText('0 A');
  await expect(page.locator('#recordBtn')).toBeDisabled();
  await expect(page.locator('#instrumentNote')).toContainText('断开');
  await page.locator('#switchBtn').click();
  await expect(page.locator('#recordBtn')).toBeEnabled();

  // Sliding rheostat continuous adjustment
  await page.locator('#loadRheostatBtn').click();
  await setRange(page, 'rheostatSelect', 30);
  await expect(page.locator('#resistorReadout')).toHaveText('30 Ω');
  await expect(page.locator('#ampReadout')).toHaveText('0.2 A');

  // Light bulb non-ohmic resistance + overload protection > 9 V
  await page.locator('#loadBulbBtn').click();
  await setRange(page, 'voltageSelect', 10);
  await expect(page.locator('#instrumentNote')).toContainText('过载保护');
  await expect(page.locator('#recordBtn')).toBeDisabled();
  await setRange(page, 'voltageSelect', 6);
  await expect(page.locator('#recordBtn')).toBeEnabled();
  await expect(page.locator('#voltReadout')).toHaveText('6.0 V');

  expect(errors).toEqual([]);
});

test('records observations into U-I plot & notebook, persists on reload and clears cleanly', async ({ page }) => {
  await setRange(page, 'voltageSelect', 4);
  await page.locator('#recordBtn').click();
  await setRange(page, 'voltageSelect', 8);
  await page.locator('#recordBtn').click();
  await expect(page.locator('#trialRows tr')).toHaveCount(2);
  await expect(page.locator('#trialCount')).toHaveText('2');
  await expect(page.locator('#graph [data-history-point]')).toHaveCount(2);

  await page.reload();
  await ensurePanelOpen(page);
  await expect(page.locator('#trialRows tr')).toHaveCount(2);

  await page.locator('#resetBtn').click();
  await expect(page.locator('#trialRows tr')).toHaveCount(0);
  await expect(page.locator('#trialCount')).toHaveText('0');
});

test('runs full 5-step bilingual Guided Demo without polluting notebook and supports user takeover', async ({ page }) => {
  const errors = trackErrors(page);

  await expect(page.locator('#demoCard')).toBeHidden();
  await page.locator('#demoBtn').click();
  await expect(page.locator('#demoCard')).toBeVisible();
  await expect(page.locator('#demoBadge')).toHaveText('步骤 1 / 5');
  await expect(page.locator('#demoTitle')).toContainText('认识欧姆定律实验台');
  await expect(page.locator('#demoWhatText')).not.toBeEmpty();
  await expect(page.locator('#demoPlayText')).not.toBeEmpty();

  // Step through 2 -> 3 -> 4 -> 5
  await page.locator('#demoNextBtn').click();
  await expect(page.locator('#demoBadge')).toHaveText('步骤 2 / 5');
  await page.locator('#demoNextBtn').click();
  await expect(page.locator('#demoBadge')).toHaveText('步骤 3 / 5');
  await expect(page.locator('#resistorReadout')).toHaveText('20 Ω');
  await page.locator('#demoNextBtn').click();
  await expect(page.locator('#demoBadge')).toHaveText('步骤 4 / 5');
  await expect(page.locator('#loadBulbBtn')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#demoNextBtn').click();
  await expect(page.locator('#demoBadge')).toHaveText('步骤 5 / 5');

  // Switch to English mid-demo
  await page.locator('#langBtn').click();
  await expect(page.locator('#demoBadge')).toHaveText('Step 5 / 5');
  await expect(page.locator('#demoNextBtn')).toHaveText('Finish');

  // Finish demo & verify notebook stays clean
  await page.locator('#demoNextBtn').click();
  await expect(page.locator('#demoCard')).toBeHidden();
  await expect(page.locator('#trialCount')).toHaveText('0');

  // User takeover auto-exits demo
  await page.locator('#demoBtn').click();
  await expect(page.locator('#demoCard')).toBeVisible();
  await page.locator('#switchBtn').click();
  await expect(page.locator('#demoCard')).toBeHidden();

  expect(errors).toEqual([]);
});

test('supports camera views, dark theme, bilingual toggle and mobile responsive layout', async ({ page }) => {
  await expect(page.locator('#circuitScene')).toHaveAttribute('data-zoom', '1.00');
  await page.locator('#zoomInBtn').click();
  await expect(page.locator('#circuitScene')).toHaveAttribute('data-zoom', '1.25');
  await page.locator('#topViewBtn').click();
  await expect(page.locator('#circuitScene')).toHaveAttribute('data-zoom', '1.00');

  await page.locator('#themeBtn').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.locator('#langBtn').click();
  await expect(page.locator('.bar__title')).toContainText("Ohm's Law Lab");

  // Mobile viewport check
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.locator('#circuitScene')).toBeVisible();
  await expect(page.locator('#demoBtn')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
