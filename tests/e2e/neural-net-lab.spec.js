import { test, expect } from '@playwright/test';

const URL = '/courseware/neural-net-lab/';

async function ensurePanelOpen(page) {
  if (await page.locator('#panelHandle').getAttribute('aria-expanded') === 'true') return;
  await page.locator('#panelHandle').click();
  await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'true');
}

async function ensurePanelClosed(page) {
  if (await page.locator('#panelHandle').getAttribute('aria-expanded') === 'false') return;
  await page.locator('#panelHandle').click();
  await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'false');
}

const pct = async (page) => Number((await page.locator('#accVal').textContent()).replace('%', ''));

function overlaps(a, b) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

test.describe('neural network lab', () => {
  test.describe.configure({ timeout: 240000 });

  let errors;
  test.beforeEach(async ({ page }) => {
    errors = [];
    page.on('pageerror', (error) => errors.push('pageerror: ' + error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push('console: ' + message.text());
    });
    await page.addInitScript(() => {
      const key = 'kidslab.e2e.neural-net-lab.initialized';
      if (sessionStorage.getItem(key)) return;
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.setItem('kidslab.neural-net-lab.music', '0');
      localStorage.setItem('kidslab.neural-net-lab.sfx', '0');
      localStorage.removeItem('kidslab.neural-net-lab.records');
      localStorage.removeItem('kidslab.progress.neural-net-lab');
      sessionStorage.setItem(key, 'true');
    });
    await page.goto(URL);
    await expect(page.locator('#epochVal')).toHaveText('0');
  });

  test('boots a real full-screen 3D stage with zero errors', async ({ page }) => {
    await expect(page.locator('#nogl')).toBeHidden();
    const canvas = page.locator('#scene');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    const vp = page.viewportSize();
    expect(box.width).toBeGreaterThanOrEqual(vp.width - 1);
    expect(box.height).toBeGreaterThanOrEqual(vp.height - 1);
    const size = await canvas.evaluate((el) => ({ w: el.width, h: el.height, gl: Boolean(el.getContext('webgl2') || el.getContext('webgl')) }));
    expect(size.w).toBeGreaterThan(200);
    expect(size.h).toBeGreaterThan(200);
    expect(size.gl).toBe(true);
    await expect(page.locator('#coach')).toContainText('开始训练');
    await expect(page.locator('#trainBtn')).toBeVisible();
    const overflow = await page.evaluate(() => ({
      x: document.documentElement.scrollWidth - innerWidth,
      y: document.documentElement.scrollHeight - innerHeight,
    }));
    expect(overflow.x).toBeLessThanOrEqual(0);
    expect(overflow.y).toBeLessThanOrEqual(0);
    await page.waitForTimeout(1500);
    expect(errors).toEqual([]);
  });

  test('hidden layer untangles the moat ring, and the notebook compares 0 vs 1 layer', async ({ page }) => {
    await ensurePanelOpen(page);
    await page.locator('[data-dataset="ring"]').click();
    await expect(page.locator('[data-dataset="ring"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#coach')).toContainText('护城河');

    // 0 hidden layers: train a while — a flat sheet cannot wrap the island
    await page.locator('[data-speed="12"]').click();
    await page.locator('#trainBtn').click();
    await expect(page.locator('#trainBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(async () => Number(await page.locator('#epochVal').textContent()), { timeout: 60000 }).toBeGreaterThan(260);
    await page.locator('#trainBtn').click();
    await expect(page.locator('#trainBtn')).toHaveAttribute('aria-pressed', 'false');
    const flatAcc = await pct(page);
    expect(flatAcc).toBeLessThan(85);
    await expect(page.locator('#lessonWrap')).toBeVisible();
    await page.locator('#recordBtn').click();
    await expect(page.locator('#logBody tr')).toHaveCount(1);
    await expect(page.locator('#logBody tr').first()).toContainText('2→1');

    // 1 hidden layer: the terrain folds up around the island
    await page.locator('[data-layers="1"]').click();
    await expect(page.locator('#shapeVal')).toHaveText('2→4→1');
    await expect(page.locator('#epochVal')).toHaveText('0');
    await page.locator('#trainBtn').click();
    await expect.poll(() => pct(page), { timeout: 90000 }).toBeGreaterThanOrEqual(95);
    await expect(page.locator('#coach')).toContainText('95%');
    await page.locator('#trainBtn').click();
    await page.locator('#recordBtn').click();
    await expect(page.locator('#logBody tr')).toHaveCount(2);
    const newest = page.locator('#logBody tr').first();
    await expect(newest).toContainText('环岛');
    await expect(newest).toContainText('2→4→1');
    await expect(newest).toContainText('✓');
    const progress = await page.evaluate(() => localStorage.getItem('kidslab.progress.neural-net-lab'));
    expect(progress).toContain('completed');

    // notebook survives a reload
    await page.reload();
    await ensurePanelOpen(page);
    await expect(page.locator('#logBody tr')).toHaveCount(2);
    expect(errors).toEqual([]);
  });

  test('layer steppers stay inside 2–8 neurons and step trains one epoch', async ({ page }) => {
    await ensurePanelOpen(page);
    await page.locator('[data-layers="2"]').click();
    await expect(page.locator('#layer2Row')).toBeVisible();
    const minus = page.locator('.stepper__btn[data-layer="0"][data-delta="-1"]');
    await minus.click();
    await minus.click();
    await expect(page.locator('#layer1Val')).toHaveText('2');
    await expect(minus).toBeDisabled();
    await expect(page.locator('#shapeVal')).toHaveText('2→2→4→1');
    await page.locator('[data-act="relu"]').click();
    await expect(page.locator('[data-act="relu"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#stepBtn').click();
    await expect(page.locator('#epochVal')).toHaveText('1');
    await page.locator('#resetBtn').click();
    await expect(page.locator('#epochVal')).toHaveText('0');
    await expect(page.locator('#coach')).toContainText('新大脑');
    expect(errors).toEqual([]);
  });

  test('tapping the terrain drops a ball; tapping the sky is gently refused', async ({ page }) => {
    await ensurePanelClosed(page);
    await page.locator('#brushB').click();
    await expect(page.locator('#brushB')).toHaveAttribute('aria-pressed', 'true');
    const vp = page.viewportSize();
    // sky above the bench: no floor there
    await page.mouse.click(vp.width * 0.08, vp.height * 0.42);
    await expect(page.locator('#coach')).toContainText('格子地面');

    const box = await page.locator('#scene').boundingBox();
    const panel = await page.locator('#panel').boundingBox();
    // phones: the drawer spans the bottom, so stay above it; desktop: the panel sits on the right
    const bottom = (panel.x < box.width / 2 ? panel.y : box.height) - 20;
    let placed = false;
    for (const fy of [0.64, 0.58, 0.7, 0.52]) {
      for (const fx of [0.5, 0.44, 0.56]) {
        const y = Math.min(bottom, box.height * fy);
        await page.mouse.click(box.width * fx, y);
        const text = await page.locator('#coach').textContent();
        if (text.includes('新球落地')) { placed = true; break; }
      }
      if (placed) break;
    }
    expect(placed).toBe(true);
    await expect(page.locator('#coach')).toContainText('B 队');
    expect(errors).toEqual([]);
  });

  test('language, theme and the collapsible panel behave', async ({ page }) => {
    await page.locator('#langBtn').click();
    await expect(page.locator('#trainText')).toHaveText('Train');
    await expect(page.locator('#coach')).toContainText('Train');
    await expect(page).toHaveTitle(/Neural Network Lab/);
    await page.locator('#langBtn').click();
    await expect(page.locator('#trainText')).toHaveText('开始训练');

    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#themeBtn')).toHaveText('☀️');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await ensurePanelOpen(page);
    await expect(page.locator('#panelBody')).toBeVisible();
    await ensurePanelClosed(page);
    await expect(page.locator('#panelBody')).toBeHidden();
    await expect(page.locator('#trainBtn')).toBeVisible();
    const hud = await page.locator('.hud').boundingBox();
    const panel = await page.locator('#panel').boundingBox();
    expect(overlaps(hud, panel)).toBe(false);
    const vp = page.viewportSize();
    expect(panel.x + panel.width).toBeLessThanOrEqual(vp.width);
    expect(panel.y + panel.height).toBeLessThanOrEqual(vp.height);
    if (vp.width > 760) {
      await ensurePanelOpen(page);
      const open = await page.locator('#panel').boundingBox();
      expect(open.width).toBeLessThan(vp.width * 0.33);
      expect(overlaps(hud, open)).toBe(false);
    }

    await page.locator('#soundBtn').click();
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#viewTop').click();
    await page.locator('#viewReset').click();
    expect(errors).toEqual([]);
  });

  test('5-step bilingual guided demo steps cleanly, supports handover, and restores state on close', async ({ page }) => {
    const vp = page.viewportSize();
    const mobile = vp.width < 761;
    await expect(page).toHaveTitle(/神经网络游乐场/);

    // Record initial pre-demo state (linear, 0 hidden layers, epoch 0)
    await expect(page.locator('#epochVal')).toHaveText('0');
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#demoBtn')).toHaveAttribute('aria-pressed', 'false');

    // Start guided demo and immediately step to pause auto-advance (avoids SwiftShader timer race)
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 1 / 5');
    await expect(page.locator('#demoPrevBtn')).toBeDisabled();
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 2 / 5');
    await expect(page.locator('#demoBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoDots span')).toHaveCount(5);
    await expect(page.locator('.demo-tag--what')).toHaveText('这是什么');
    await expect(page.locator('.demo-tag--play')).toHaveText('怎么玩');

    // Mobile auto-collapses drawer; desktop demo card never overlaps right panel or views
    if (mobile) {
      await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'false');
    } else {
      const cardBox = await page.locator('#demoCard').boundingBox();
      const panelBox = await page.locator('#panel').boundingBox();
      const viewsBox = await page.locator('.views').boundingBox();
      expect(overlaps(cardBox, panelBox), 'demoCard vs panel').toBe(false);
      expect(overlaps(cardBox, viewsBox), 'demoCard vs views').toBe(false);
    }
    await expect(page.locator('#demoAutoHint')).toContainText('暂停');
    await expect(page.locator('#trainBtn')).toHaveAttribute('aria-pressed', 'true');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 3 / 5');
    await expect(page.locator('#shapeVal')).toHaveText('2→6→1');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 4 / 5');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 5 / 5');
    await expect(page.locator('#shapeVal')).toHaveText('2→6→6→1');

    // Bilingual switch mid-demo
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/Neural Network Lab/);
    await expect(page.locator('#demoStepBadge')).toHaveText('Step 5 / 5');
    await expect(page.locator('.demo-tag--what')).toHaveText('What it is');
    await expect(page.locator('.demo-tag--play')).toHaveText('How to play');
    await expect(page.locator('#demoBtnLabel')).toHaveText('Exit Demo');

    // Step back & switch back to zh
    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('Step 4 / 5');
    await page.locator('#langBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 4 / 5');

    // Close demo restores pre-demo state cleanly with zero record pollution
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#demoBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#epochVal')).toHaveText('0');
    await expect(page.locator('#shapeVal')).toHaveText('2→1');
    await expect(page.locator('#trainBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#logBody tr')).toHaveCount(0);

    // Smooth manual handover: starting demo and clicking Step exits demo keeping live demo state
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('#stepBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#shapeVal')).toHaveText('2→4→1');
    expect(errors).toEqual([]);
  });
});
