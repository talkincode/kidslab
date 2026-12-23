import { test, expect } from '@playwright/test';

const URL = '/courseware/wave-band/';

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

test.describe('wave-band 3D acoustic stage', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(90_000);
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('wave-band-test-init')) {
        localStorage.removeItem('kidslab.wave-band.v2');
        localStorage.setItem('kidslab.lang', 'zh');
        localStorage.setItem('kidslab.theme', 'light');
        sessionStorage.setItem('wave-band-test-init', '1');
      }
    });
  });

  test('renders 3D canvas, HUD readouts, frequency/wavelength, amplitude, sources, waveforms & vacuum jar', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(URL);
    await expect(page.locator('#waveBandScene')).toBeVisible();
    await expect(page.locator('#hudFreq')).toContainText('440 Hz');
    await expect(page.locator('#hudLambda')).toContainText('0.78 m');
    await expect(page.locator('#hudMedium')).toContainText('343 m/s');

    await ensurePanelOpen(page);

    // Note preset C5 -> shorter wavelength (v = λf)
    await page.locator('#notesGroup .note-btn', { hasText: 'C5' }).click();
    await expect(page.locator('#hudFreq')).toContainText('523 Hz');
    await expect(page.locator('#hudLambda')).toContainText('0.66 m');

    // Amplitude slider changes loudness while preserving frequency
    await page.locator('#ampRange').fill('95');
    await page.locator('#ampRange').dispatchEvent('input');
    await expect(page.locator('#ampVal')).toHaveText('95%');
    await expect(page.locator('#hudFreq')).toContainText('523 Hz');

    // Switch sound sources and waveforms
    await page.locator('#sourceGroup [data-source="string"]').click();
    await expect(page.locator('#waveGroup [data-wave="triangle"]')).toHaveClass(/is-active/);
    await page.locator('#sourceGroup [data-source="drum"]').click();
    await expect(page.locator('#waveGroup [data-wave="square"]')).toHaveClass(/is-active/);
    await page.locator('#waveGroup [data-wave="sawtooth"]').click();
    await expect(page.locator('#waveGroup [data-wave="sawtooth"]')).toHaveClass(/is-active/);

    // Vacuum bell jar silences medium and sets loudness to 0 dB
    await page.locator('#vacuumBtn').click();
    await expect(page.locator('#vacuumBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#hudLoud')).toHaveText('0 dB');
    await expect(page.locator('#hudMedium')).toContainText('真空');

    // Release vacuum restores air
    await page.locator('#vacuumBtn').click();
    await expect(page.locator('#vacuumBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#hudMedium')).toContainText('空气');

    // Play beat & continuous toggle do not throw
    await page.locator('#pulseBtn').click();
    await page.locator('#playToggleBtn').click();
    await page.locator('#playToggleBtn').click();

    expect(errors).toEqual([]);
  });

  test('persists observations and state across reload and clears cleanly', async ({ page }) => {
    await page.goto(URL);
    await ensurePanelOpen(page);
    await page.locator('#notesGroup .note-btn', { hasText: 'C4' }).click();
    await page.locator('#recordBtn').click();
    await page.locator('#vacuumBtn').click();
    await page.locator('#recordBtn').click();

    await expect(page.locator('#obsList .obs-item')).toHaveCount(2);

    await page.reload();
    await ensurePanelOpen(page);
    await expect(page.locator('#obsList .obs-item')).toHaveCount(2);
    await expect(page.locator('#hudFreq')).toContainText('262 Hz');
    await expect(page.locator('#vacuumBtn')).toHaveAttribute('aria-pressed', 'true');

    await page.locator('#clearLogBtn').click();
    await expect(page.locator('#obsList .obs-item--empty')).toHaveCount(1);
  });

  test('5-step bilingual guided demo walks through all steps, supports manual nav, and restores state on exit', async ({ page }) => {
    await page.goto(URL);
    await ensurePanelOpen(page);

    // Customize initial state and add 1 observation before demo
    await page.locator('#notesGroup .note-btn', { hasText: 'G4' }).click();
    await page.locator('#recordBtn').click();
    await expect(page.locator('#obsList .obs-item')).toHaveCount(1);

    // Start guided demo
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 1 / 5');
    await expect(page.locator('#demoWhat')).not.toBeEmpty();
    await expect(page.locator('#demoPlay')).not.toBeEmpty();

    // Step through 2 -> 3 -> 4 -> 5
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 2 / 5');
    await expect(page.locator('#hudFreq')).toContainText('523 Hz');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 3 / 5');
    await expect(page.locator('#ampVal')).toHaveText('95%');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 4 / 5');
    await expect(page.locator('#sourceGroup [data-source="drum"]')).toHaveClass(/is-active/);

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 5 / 5');
    await expect(page.locator('#vacuumBtn')).toHaveAttribute('aria-pressed', 'true');

    // Switch to English mid-demo
    await page.locator('#langBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('Step 5 / 5');

    // Prev button goes back to step 4
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('Step 4 / 5');

    // Close demo restores pre-demo G4 state and keeps exact 1 observation
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudFreq')).toContainText('392 Hz');
    await expect(page.locator('#obsList .obs-item')).toHaveCount(1);

    // Starting demo and interacting with a panel control hands off cleanly
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await ensurePanelOpen(page);
    await page.locator('#notesGroup .note-btn', { hasText: 'E4' }).click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#hudFreq')).toContainText('330 Hz');
  });

  test('supports dark/light theme and bilingual UI switches', async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveTitle(/Wave Band/);
  });

  test('mobile viewport keeps console drawer collapsible and demo card unobstructed', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(URL);

    await expect(page.locator('#panelToggle')).toBeVisible();
    await page.locator('#panelToggle').click();
    await expect(page.locator('#panel')).toHaveClass(/is-open/);

    // Starting demo auto-closes mobile drawer
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#panel')).not.toHaveClass(/is-open/);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
