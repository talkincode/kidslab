import { test, expect } from '@playwright/test';

const URL = '/courseware/esp32-lab/';

async function ensurePanelOpen(page) {
  if (await page.locator('#panelHandle').getAttribute('aria-expanded') === 'true') return;
  await page.locator('#panelHandle').click();
  await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'true');
}

test.describe('ESP32 Principles Lab 3D workbench', () => {
  test.describe.configure({ timeout: 90000 });

  let errors;
  test.beforeEach(async ({ page }) => {
    errors = [];
    page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push('console: ' + msg.text());
    });
    await page.addInitScript(() => {
      const flag = 'kidslab.e2e.esp32-lab.init';
      if (sessionStorage.getItem(flag)) return;
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.setItem('kidslab.esp32-lab.sfx', '0');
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
    await expect.poll(() => page.evaluate(() => window.__esp32Scene?.renders ?? 0)).toBeGreaterThan(2);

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

    // Step 2: X-Ray shield lifts
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('2 / 5');
    await expect(page.locator('#xrayQuickBtn')).toHaveAttribute('aria-pressed', 'true');

    // Step 3: GPIO & PWM
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('3 / 5');

    // Step 4: Dual-core IoT & Wi-Fi packet
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('4 / 5');

    // Step 5: Deep Sleep
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoBadge')).toContainText('5 / 5');
    await expect(page.locator('#powerChip')).toHaveAttribute('data-state', 'sleep');

    // Finish demo
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('X-Ray shield, GPIO signals, Wi-Fi packet, Deep Sleep, theme & language all work', async ({ page }) => {
    await ensurePanelOpen(page);

    // X-Ray toggle & component selection
    await page.locator('#xrayQuickBtn').click();
    await expect(page.locator('#xrayQuickBtn')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#partButtons button[data-part="antenna"]').click();
    await expect(page.locator('#partName')).toContainText('天线');

    // Switch to Signal tab & adjust PWM + Temp
    await page.locator('button[data-mode="signal"]').click();
    await expect(page.locator('#paneSignal')).toBeVisible();
    await page.locator('#pwmRange').fill('90');
    await expect(page.locator('#pwmVal')).toHaveText('90%');
    await page.locator('#tempRange').fill('35');
    await expect(page.locator('#tempVal')).toHaveText('35 °C');

    // Switch to IoT & Sleep tab: verify fan on, send packet, then toggle Deep Sleep
    await page.locator('button[data-mode="iot"]').click();
    await expect(page.locator('#paneIot')).toBeVisible();
    await expect(page.locator('#fanStateOut')).toContainText('高速运转');

    const beforePkts = Number(await page.locator('#pktCount').textContent());
    await page.locator('#sendPacketBtn').click();
    await expect.poll(async () => Number(await page.locator('#pktCount').textContent())).toBeGreaterThan(beforePkts);

    await page.locator('#sleepBtn').click();
    await expect(page.locator('#powerChip')).toHaveAttribute('data-state', 'sleep');
    await expect(page.locator('#powerText')).toContainText('10 µA');
    await expect(page.locator('#fanStateOut')).toContainText('休眠');

    // Theme toggle (light -> dark)
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    // Language toggle (zh -> en)
    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('.bar__title')).toContainText('ESP32 Principles Lab');

    expect(errors).toEqual([]);
  });
});

test.describe('ESP32 lab refinement checks', () => {
  test.describe.configure({ timeout: 90000 });

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const flag = 'kidslab.e2e.esp32-lab.init';
      if (sessionStorage.getItem(flag)) return;
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'dark');
      localStorage.setItem('kidslab.esp32-lab.sfx', '0');
      sessionStorage.setItem(flag, 'true');
    });
    await page.goto(URL);
    await expect(page.locator('#scene')).toBeVisible();
  });

  test('portrait boot renders WebGL, xray view lifts shield, demo exit restores prior state', async ({ page }) => {
    const vp = page.viewportSize();
    await expect(page.locator('#nogl')).toBeHidden();
    await expect.poll(() => page.evaluate(() => window.__esp32Scene?.renders ?? 0)).toBeGreaterThan(2);
    if (vp.width <= 760) {
      expect(await page.evaluate(() => window.__esp32Scene.debug().portrait)).toBe(true);
      // bottom view buttons stay clear of the music toggle and inside the viewport
      const fit = await page.evaluate(() => {
        const nav = document.querySelector('.views');
        const last = nav.querySelector('button:last-child').getBoundingClientRect();
        return { fits: nav.scrollWidth <= nav.clientWidth + 1, lastRight: last.right, navRight: nav.getBoundingClientRect().right };
      });
      expect(fit.fits).toBe(true);
      expect(fit.lastRight).toBeLessThanOrEqual(fit.navRight + 1);
      const langRight = await page.evaluate(() => document.getElementById('langBtn').getBoundingClientRect().right);
      expect(langRight).toBeLessThanOrEqual(vp.width);
    }

    await page.locator('button[data-view="xray"]').click();
    await expect(page.locator('#xrayQuickBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => window.__esp32Scene.debug().shieldOpen)).toBeGreaterThan(0.9);

    await page.locator('button[data-view="gpio"]').click();
    const before = await page.evaluate(() => ({
      view: document.querySelector('.pill--view[aria-pressed="true"]').dataset.view,
      xray: document.getElementById('xrayQuickBtn').getAttribute('aria-pressed'),
    }));
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    for (let i = 0; i < 4; i++) await page.locator('#demoNextBtn').click();
    await expect(page.locator('#powerChip')).toHaveAttribute('data-state', 'sleep');
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#powerChip')).toHaveAttribute('data-state', 'active');
    const after = await page.evaluate(() => ({
      view: document.querySelector('.pill--view[aria-pressed="true"]').dataset.view,
      xray: document.getElementById('xrayQuickBtn').getAttribute('aria-pressed'),
    }));
    expect(after).toEqual(before);
  });

  test('PWM slider drives LED glow and Deep Sleep clears radio waves and packets', async ({ page }) => {
    await ensurePanelOpen(page);
    await page.locator('button[data-mode="signal"]').click();
    await page.locator('#pwmRange').fill('0');
    await expect.poll(() => page.evaluate(() => window.__esp32Scene.debug().ledEmissive)).toBeLessThan(0.2);
    await page.locator('#pwmRange').fill('100');
    await expect.poll(() => page.evaluate(() => window.__esp32Scene.debug().ledEmissive)).toBeGreaterThan(2);

    await page.locator('button[data-mode="iot"]').click();
    await page.locator('#sendPacketBtn').click();
    await expect.poll(() => page.evaluate(() => {
      const d = window.__esp32Scene.debug();
      return d.rfWaves + d.packets;
    })).toBeGreaterThan(0);
    await page.locator('#sleepBtn').click();
    await expect.poll(() => page.evaluate(() => {
      const d = window.__esp32Scene.debug();
      return d.sleeping && d.rfWaves === 0 && d.packets === 0;
    })).toBe(true);
    await expect(page.locator('#sendPacketBtn')).toBeDisabled();
  });
});
