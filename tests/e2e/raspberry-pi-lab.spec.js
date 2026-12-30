import { test, expect } from '@playwright/test';

const URL = '/courseware/raspberry-pi-lab/';

async function ensurePanelOpen(page) {
  if (await page.locator('#panelHandle').getAttribute('aria-expanded') === 'true') return;
  await page.locator('#panelHandle').click();
  await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'true');
}

test.describe('Raspberry Pi Principles Lab 3D workbench', () => {
  test.describe.configure({ timeout: 90000 });

  let errors;
  test.beforeEach(async ({ page }) => {
    errors = [];
    page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push('console: ' + msg.text());
    });
    await page.addInitScript(() => {
      const flag = 'kidslab.e2e.raspberry-pi-lab.init';
      if (sessionStorage.getItem(flag)) return;
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.setItem('kidslab.raspberry-pi-lab.sfx', '0');
      sessionStorage.setItem(flag, 'true');
    });
    await page.goto(URL);
    await expect(page.locator('#scene')).toBeVisible();
  });

  test('boots full-screen 3D workbench with zero errors, no overflow, and responsive drawer', async ({ page }) => {
    await expect(page.locator('#nogl')).toBeHidden();
    const box = await page.locator('#scene').boundingBox();
    const vp = page.viewportSize();
    expect(box.width).toBeGreaterThanOrEqual(vp.width - 1);
    expect(box.height).toBeGreaterThanOrEqual(vp.height - 1);
    await expect.poll(() => page.evaluate(() => window.__rpiScene?.renders ?? 0)).toBeGreaterThan(2);

    const expanded = await page.locator('#panelHandle').getAttribute('aria-expanded');
    expect(expanded).toBe(vp.width <= 760 ? 'false' : 'true');

    const overflow = await page.evaluate(() => ({
      x: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      y: document.documentElement.scrollHeight - document.documentElement.clientHeight,
    }));
    expect(overflow.x).toBeLessThanOrEqual(1);
    expect(overflow.y).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });

  test('5-step guided demo walks through what/how tags and folds mobile drawer', async ({ page }) => {
    const vp = page.viewportSize();
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoBadge')).toContainText('1 / 5');
    await expect(page.locator('#demoWhat')).not.toBeEmpty();
    await expect(page.locator('#demoHow')).not.toBeEmpty();
    if (vp.width <= 760) {
      await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'false');
    }

    // Step 2: X-Ray SoC
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('2 / 5');
    await expect(page.locator('#xrayQuickBtn')).toHaveAttribute('aria-pressed', 'true');

    // Step 3: Linux boot from MicroSD
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('3 / 5');
    await expect(page.locator('#osChip')).toHaveAttribute('data-state', 'booting');

    // Step 4: Quad-core multitasking
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('4 / 5');
    await expect(page.locator('#osChip')).toHaveAttribute('data-state', 'desktop');

    // Step 5: SBC vs MCU
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('5 / 5');

    // Finish demo -> restores pre-demo tab & X-Ray state
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#xrayQuickBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.tab[data-tab="parts"]')).toHaveAttribute('aria-selected', 'true');
    expect(errors).toEqual([]);
  });

  test('X-Ray SoC, Linux boot & quad-core tasks, SBC vs MCU compare, theme & language all work', async ({ page }) => {
    await ensurePanelOpen(page);

    // X-Ray & part selection (syncs SoC camera button)
    await page.locator('#xrayQuickBtn').click();
    await expect(page.locator('#xrayQuickBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.cam-btn[data-cam="soc"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#partButtons button[data-part="ram"]').click();
    await expect(page.locator('#partName')).toContainText('LPDDR4X');
    await page.locator('#pinFilterButtons button[data-pin="i2c"]').click();
    await expect(page.locator('#pinFilterButtons button[data-pin="i2c"]')).toHaveAttribute('aria-pressed', 'true');

    // Linux boot & quad-core multitasking tab
    await page.locator('.tab[data-tab="linux"]').click();
    await expect(page.locator('#pane-linux')).toBeVisible();
    await page.locator('#bootPowerBtn').click();
    await expect(page.locator('#osChip')).toHaveAttribute('data-state', 'off');
    await page.locator('#bootStepBtn').click();
    await expect(page.locator('#osChip')).toHaveAttribute('data-state', 'booting');
    await page.locator('#bootFullBtn').click();
    await expect(page.locator('#osChip')).toHaveAttribute('data-state', 'desktop');

    await page.locator('#taskList button[data-task="cameraAi"]').click();
    await expect(page.locator('#taskList button[data-task="cameraAi"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#taskList button[data-task="webServer"]').click();
    await expect(page.locator('#taskList button[data-task="webServer"]')).toHaveAttribute('aria-pressed', 'true');

    // Compare SBC vs MCU tab
    await page.locator('.tab[data-tab="compare"]').click();
    await expect(page.locator('#pane-compare')).toBeVisible();
    await page.locator('#scenarioButtons button[data-scenario="cameraVision"]').click();
    await expect(page.locator('#cmpRpi')).toHaveClass(/is-winner/);
    await page.locator('#scenarioButtons button[data-scenario="batterySensor"]').click();
    await expect(page.locator('#cmpEsp')).toHaveClass(/is-winner/);

    // Theme & Language toggle
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('.bar__title')).toContainText('Raspberry Pi Lab');
    const enBullets = await page.locator('#cmpRpiList').textContent();
    expect(enBullets).not.toMatch(/[\u4e00-\u9fff]/);

    expect(errors).toEqual([]);
  });
});
