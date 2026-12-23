import { test, expect } from '@playwright/test';

const URL = '/courseware/molecule-disco/';

async function ensurePanelOpen(page) {
  const toggle = page.locator('#panelToggle');
  if (await toggle.isVisible()) {
    const expanded = await toggle.getAttribute('aria-expanded');
    if (expanded !== 'true') {
      await toggle.click();
      await expect(page.locator('#panel')).toHaveClass(/is-open/);
    }
  }
}

test.describe('molecule-disco 3D thermal & pressure chamber', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(90_000);
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('molecule-disco-test-init')) {
        localStorage.removeItem('kidslab.molecule-disco.v2');
        localStorage.setItem('kidslab.lang', 'zh');
        localStorage.setItem('kidslab.theme', 'light');
        sessionStorage.setItem('molecule-disco-test-init', '1');
      }
    });
  });

  test('renders 3D canvas, HUD readouts, solid-liquid-gas transitions, piston pressure & substances', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(URL);
    await expect(page).toHaveTitle(/分子迪斯科/);
    await expect(page.locator('#moleculeScene')).toBeVisible();
    await expect(page.locator('#hudTemp')).toContainText('-30 °C');
    await expect(page.locator('#hudPhase')).toContainText('固态');

    await ensurePanelOpen(page);

    // Heat to room temp (25°C) -> liquid
    await page.locator('#thermalPresets .preset-btn[data-preset="room"]').click();
    await expect(page.locator('#hudTemp')).toContainText('25 °C');
    await expect(page.locator('#hudPhase')).toContainText('液态');

    // Heat to gas (135°C) -> gas
    await page.locator('#thermalPresets .preset-btn[data-preset="heat"]').click();
    await expect(page.locator('#hudTemp')).toContainText('135 °C');
    await expect(page.locator('#hudPhase')).toContainText('气态');
    const pExpandedText = await page.locator('#hudPressure').textContent();
    const pExpanded = parseFloat(pExpandedText);

    // Compress piston to 45% -> pressure climbs sharply
    await page.locator('#volRange').fill('45');
    await page.locator('#volRange').dispatchEvent('input');
    await expect(page.locator('#volVal')).toHaveText('45%');
    const pCompressedText = await page.locator('#hudPressure').textContent();
    const pCompressed = parseFloat(pCompressedText);
    expect(pCompressed).toBeGreaterThan(pExpanded * 1.8);

    // Switch to Dry Ice (CO2) at -78°C -> sublimating
    await page.locator('#substanceGroup .sub-btn[data-substance="co2"]').click();
    await page.locator('#tempRange').fill('-78');
    await page.locator('#tempRange').dispatchEvent('input');
    await expect(page.locator('#hudPhase')).toContainText('升华共存');

    // Slow motion toggle
    await page.locator('#slowBtn').click();
    await expect(page.locator('#slowBtn')).toHaveAttribute('aria-pressed', 'true');

    expect(errors).toEqual([]);
  });

  test('records observations and persists state across page reload', async ({ page }) => {
    await page.goto(URL);
    await ensurePanelOpen(page);

    await page.locator('#thermalPresets .preset-btn[data-preset="heat"]').click();
    await page.locator('#volRange').fill('50');
    await page.locator('#volRange').dispatchEvent('input');
    await page.locator('#recordBtn').click();
    await expect(page.locator('#obsList .obs-item')).toHaveCount(1);

    await page.reload();
    await ensurePanelOpen(page);
    await expect(page.locator('#hudTemp')).toContainText('135 °C');
    await expect(page.locator('#volVal')).toHaveText('50%');
    await expect(page.locator('#obsList .obs-item')).toHaveCount(1);

    await page.locator('#clearLogBtn').click();
    await expect(page.locator('#obsList .obs-item')).toHaveCount(0);
  });

  test('5-step bilingual guided demo works, restores state on close, and hands over on manual control', async ({ page }) => {
    await page.goto(URL);
    await ensurePanelOpen(page);

    // Set custom pre-demo state: ethanol at 25°C
    await page.locator('#substanceGroup .sub-btn[data-substance="ethanol"]').click();
    await page.locator('#tempRange').fill('25');
    await page.locator('#tempRange').dispatchEvent('input');

    // Start guided demo and switch immediately to manual navigation (pauses 7.5s auto-timer under SwiftShader)
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#demoNextBtn').click();
    await page.locator('#demoPrevBtn').click();

    await expect(page.locator('#demoStepBadge')).toContainText('步骤 1 / 5');
    await expect(page.locator('.demo-tag--what')).toContainText('这是什么');
    await expect(page.locator('.demo-tag--play')).toContainText('怎么玩');
    await expect(page.locator('#hudTemp')).toContainText('-30 °C');

    // Step through to Step 4 (piston compression)
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toContainText('步骤 2 / 5');
    await expect(page.locator('#hudPhase')).toContainText('液态');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toContainText('步骤 3 / 5');
    await expect(page.locator('#hudPhase')).toContainText('气态');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toContainText('步骤 4 / 5');
    await expect(page.locator('#volVal')).toHaveText('45%');

    // Close demo -> restores pre-demo state (ethanol 25°C) without polluting observations
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudTemp')).toContainText('25 °C');
    await expect(page.locator('#obsList .obs-item')).toHaveCount(0);

    // Start demo again, then interact with a control -> smooth manual handover
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#viewsNav .view-btn[data-view="top"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();
  });

  test('supports bilingual switching (zh/en) and light/dark theme', async ({ page }) => {
    await page.goto(URL);

    // Switch to English
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Molecule Disco/);
    await expect(page.locator('#demoBtnLabel')).toHaveText('Guided Demo');
    await expect(page.locator('#hudPhase')).toHaveText('Solid');

    // Switch to dark theme
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    // Check demo card in English
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoStepBadge')).toContainText('Step 1 / 5');
    await expect(page.locator('.demo-tag--what')).toHaveText('What is this');
    await expect(page.locator('.demo-tag--play')).toHaveText('How to play');
  });
});
