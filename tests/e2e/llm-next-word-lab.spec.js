import { test, expect } from '@playwright/test';

const URL = '/courseware/llm-next-word-lab/';
const KEY = 'kidslab.llm-next-word-lab.';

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

function overlaps(a, b) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

// one full "Sample next word" round trip: orb sweep → land → block flies into the story rail
async function sampleStep(page, expectedStep) {
  await page.locator('#sampleBtn').click();
  await expect(page.locator('#sampleBtn')).toHaveAttribute('aria-busy', 'false', { timeout: 45000 });
  if (expectedStep) await expect(page.locator('#stepText')).toHaveText(expectedStep, { timeout: 45000 });
}

test.describe('LLM next-word lab 3D stage', () => {
  // software WebGL on a busy runner is slow; same budget as the other heavy Three.js labs
  test.describe.configure({ timeout: 240000 });

  let errors;
  test.beforeEach(async ({ page }) => {
    errors = [];
    page.on('pageerror', (error) => errors.push('pageerror: ' + error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push('console: ' + message.text());
    });
    await page.addInitScript((key) => {
      const flag = 'kidslab.e2e.llm-next-word-lab.initialized';
      if (sessionStorage.getItem(flag)) return;
      localStorage.setItem('kidslab.lang', 'zh');
      localStorage.setItem('kidslab.theme', 'light');
      localStorage.setItem(key + 'music', '0');
      localStorage.setItem(key + 'sfx', '0');
      for (const k of ['records', 'settings', 'story']) localStorage.removeItem(key + k);
      localStorage.removeItem('kidslab.progress.llm-next-word-lab');
      sessionStorage.setItem(flag, 'true');
    }, KEY);
    await page.goto(URL);
    await expect(page.locator('#tVal')).toHaveText('0.8');
  });

  test('boots a full-screen 3D stage with zero errors and no scrollbars', async ({ page }) => {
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
    await expect.poll(() => page.evaluate(() => window.__llmScene?.renders ?? 0)).toBeGreaterThan(2);
    await expect(page.locator('#coach')).toContainText('采样接龙');
    await expect(page.locator('[data-scenario="space"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#hVal')).toHaveText('1.70 bit');
    await expect(page.locator('#topVal')).toHaveText('55%');
    const overflow = await page.evaluate(() => ({
      x: document.documentElement.scrollWidth - innerWidth,
      y: document.documentElement.scrollHeight - innerHeight,
    }));
    expect(overflow.x).toBeLessThanOrEqual(0);
    expect(overflow.y).toBeLessThanOrEqual(0);
    for (const view of ['oblique', 'top', 'front']) await page.locator('[data-view="' + view + '"]').click();
    await page.waitForTimeout(1200);
    expect(errors).toEqual([]);
  });

  test('temperature and Top-K reshape the distribution; truncated words cannot be chosen', async ({ page }) => {
    await ensurePanelOpen(page);
    await expect(page.locator('.cand')).toHaveCount(6);
    await expect(page.locator('.cand').first()).toContainText('月球');
    await page.locator('#tRange').fill('1');
    await expect(page.locator('#tVal')).toHaveText('0.1');
    await expect(page.locator('#topVal')).toHaveText('100%');
    await expect(page.locator('#hVal')).toHaveText('0.03 bit');
    await page.locator('#tRange').fill('20');
    await expect(page.locator('#tVal')).toHaveText('2.0');
    await expect(page.locator('#topVal')).toHaveText('33%');
    await expect(page.locator('#hVal')).toHaveText('2.36 bit');

    await page.locator('#kRange').fill('1');
    await expect(page.locator('#kOut')).toHaveText('1');
    await expect(page.locator('#hVal')).toHaveText('0.00 bit');
    await expect(page.locator('.cand.is-cut')).toHaveCount(5);
    await page.locator('.cand').nth(4).click();
    await expect(page.locator('#inspectText')).toContainText('关在门外');
    await expect(page.locator('#chooseBtn')).toBeDisabled();
    await page.locator('#kRange').fill('3');
    await expect(page.locator('.cand.is-cut')).toHaveCount(3);
    await page.locator('.cand').nth(1).click();
    await expect(page.locator('#inspectText')).toContainText('原始得分 2.4');
    await expect(page.locator('#chooseBtn')).toBeEnabled();

    // settings survive a reload
    await page.reload();
    await expect(page.locator('#tVal')).toHaveText('2.0');
    await ensurePanelOpen(page);
    await expect(page.locator('#kOut')).toHaveText('3');
    expect(errors).toEqual([]);
  });

  test('ghost snapshot compares temperatures and explains peak shaving', async ({ page }) => {
    await ensurePanelOpen(page);
    await page.locator('#tRange').fill('3');
    await page.locator('#ghostBtn').click();
    await expect(page.locator('#ghostBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#coach')).toContainText('幽灵对照锁好了');
    await expect(page.locator('#ghostInfo')).toContainText('一模一样');
    await page.locator('#tRange').fill('18');
    await expect(page.locator('#ghostInfo')).toContainText('削峰填谷');
    await expect(page.locator('#ghostInfo')).toContainText('T 0.3 · K 6 → 现在 T 1.8 · K 6');
    await expect(page.locator('#ghostInfo')).toContainText('从 87% 降到 34%');
    await expect(page.locator('.cand__ghost')).toHaveCount(6);
    await page.locator('#tRange').fill('3');
    await page.locator('#kRange').fill('2');
    await expect(page.locator('#ghostInfo')).toContainText('变尖');
    await page.locator('#ghostBtn').click();
    await expect(page.locator('#ghostBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#ghostInfo')).toBeHidden();
    await expect(page.locator('.cand__ghost')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('sampling builds a sentence to the end, the notebook closes the loop and persists', async ({ page }) => {
    await ensurePanelOpen(page);
    // K = 1 makes the sampled path deterministic (greedy)
    await page.locator('#kRange').fill('1');
    await ensurePanelClosed(page);
    await sampleStep(page, '第 2 / 4 步');
    await expect(page.locator('#coach')).toContainText('月球');
    // a ghost locked at one step is put away once the context moves on
    await page.locator('#ghostBtn').click();
    await sampleStep(page, '第 3 / 4 步');
    await expect(page.locator('#ghostBtn')).toHaveAttribute('aria-pressed', 'false');
    await sampleStep(page, '第 4 / 4 步');
    await sampleStep(page, '✅ 4 步接完');
    await expect(page.locator('#coach')).toContainText('一句话接完了');
    await expect(page.locator('#sampleBtn')).toContainText('再来一轮');
    await expect(page.locator('#ghostBtn')).toBeDisabled();
    await expect(page.locator('#storyText')).toHaveText('小火箭飞向月球，轻轻降落。宇航员记下了数据。');

    await page.locator('#recordBtn').click();
    await expect(page.locator('#coach')).toContainText('记下来了');
    await page.locator('#recordBtn').click();
    await expect(page.locator('#coach')).toContainText('已经记过');
    await ensurePanelOpen(page);
    await expect(page.locator('#logList li')).toHaveCount(1);
    await expect(page.locator('#logList')).toContainText('宇航员记下了数据');
    await expect(page.locator('#logList')).toContainText('T 0.8');
    // the same sentence at another temperature is a new experiment
    await page.locator('#tRange').fill('15');
    await page.locator('#recordBtn').click();
    await expect(page.locator('#logList li')).toHaveCount(2);
    await expect(page.locator('#lessonWrap')).toBeHidden();
    // new round + a half-way distribution record closes the loop
    await page.locator('#sampleBtn').click();
    await expect(page.locator('#stepText')).toHaveText('第 1 / 4 步');
    await expect(page.locator('#coach')).toContainText('新的一轮');
    await page.locator('#recordBtn').click();
    await expect(page.locator('#logList li')).toHaveCount(3);
    await expect(page.locator('#coach')).toContainText('3 条不同实验');
    await expect(page.locator('#lessonWrap')).toBeVisible();
    await expect(page.locator('#lessonBody')).toBeVisible();
    await expect(page.locator('#lessonBody')).toContainText('不保证是真的');
    const progress = await page.evaluate(() => JSON.parse(localStorage.getItem('kidslab.progress.llm-next-word-lab')));
    expect(progress.status).toBe('completed');

    // step back: sample once, then undo
    await page.locator('#kRange').fill('6');
    await sampleStep(page, '第 2 / 4 步');
    await page.locator('#backBtn').click();
    await expect(page.locator('#stepText')).toHaveText('第 1 / 4 步');
    await expect(page.locator('#coach')).toContainText('退回一步');

    // notebook and story survive a reload, and clearing works
    await sampleStep(page, '第 2 / 4 步');
    await page.reload();
    await ensurePanelOpen(page);
    await expect(page.locator('#logList li')).toHaveCount(3);
    await expect(page.locator('#stepText')).toHaveText('第 2 / 4 步');
    await page.locator('#clearBtn').click();
    await expect(page.locator('#logEmpty')).toBeVisible();
    await page.locator('#resetBtn').click();
    await expect(page.locator('#stepText')).toHaveText('第 1 / 4 步');
    expect(errors).toEqual([]);
  });

  test('tapping a 3D pillar inspects that word and can hand-pick it', async ({ page }) => {
    await ensurePanelOpen(page);
    await page.locator('#kRange').fill('6');
    const vp = page.viewportSize();
    if (vp.width < 761) await ensurePanelClosed(page);
    await page.waitForTimeout(800);
    const pt = await page.evaluate(() => window.__llmScene.pillarScreen(1));
    expect(pt.x).toBeGreaterThan(0);
    expect(pt.x).toBeLessThan(vp.width);
    await page.mouse.click(pt.x, pt.y);
    await expect(page.locator('#coach')).toContainText('火星');
    await ensurePanelOpen(page);
    await expect(page.locator('.cand').nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#inspectText')).toContainText('原始得分 2.4');
    await page.locator('#chooseBtn').click();
    await expect(page.locator('#stepText')).toHaveText('第 2 / 4 步', { timeout: 45000 });
    await expect(page.locator('#storyText')).toContainText('火星');
    await expect(page.locator('#coach')).toContainText('你亲手选了「火星」');
    // the next table depends on that choice
    await expect(page.locator('.cand').first()).toContainText('轻轻降落');
    // switching stories resets the path
    await page.locator('[data-scenario="detective"]').click();
    await expect(page.locator('[data-scenario="detective"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#stepText')).toHaveText('第 1 / 4 步');
    await expect(page.locator('.cand').first()).toContainText('一串脚印');
    expect(errors).toEqual([]);
  });

  test('language and theme switch instantly without breaking the stage', async ({ page }) => {
    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('[data-scenario="forest"]')).toContainText('Forest');
    await expect(page.locator('#sampleBtn')).toContainText('Next word');
    await expect(page.locator('#coach')).toContainText('orb');
    await ensurePanelOpen(page);
    await expect(page.locator('.cand').first()).toContainText('the Moon');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#tVal')).toHaveText('0.8');
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#soundBtn').click();
    await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate((k) => localStorage.getItem(k + 'sfx'), KEY)).toBe('1');
    await page.locator('#langBtn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(page.locator('[data-scenario="forest"]')).toContainText('魔法森林');
    await expect(page.locator('.cand').first()).toContainText('月球');
    await page.waitForTimeout(600);
    expect(errors).toEqual([]);
  });

  test('panel collapses without covering the HUD or coach; phones start with the drawer folded', async ({ page }) => {
    const vp = page.viewportSize();
    const mobile = vp.width < 761;
    await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', mobile ? 'false' : 'true');
    await ensurePanelClosed(page);
    await expect(page.locator('#panelBody')).toBeHidden();
    await expect(page.locator('#sampleBtn')).toBeVisible();
    const panel = await page.locator('#panel').boundingBox();
    for (const sel of ['.hud', '#coach', '.bar']) {
      const other = await page.locator(sel).boundingBox();
      expect(overlaps(panel, other), sel).toBe(false);
    }
    expect(panel.y + panel.height).toBeLessThanOrEqual(vp.height);
    if (mobile) expect(panel.height).toBeLessThan(vp.height * 0.36);
    await ensurePanelOpen(page);
    await expect(page.locator('#panelBody')).toBeVisible();
    const open = await page.locator('#panel').boundingBox();
    expect(open.y + open.height).toBeLessThanOrEqual(vp.height + 1);
    if (!mobile) {
      for (const sel of ['.hud', '#coach']) {
        expect(overlaps(open, await page.locator(sel).boundingBox()), sel).toBe(false);
      }
    }
    expect(errors).toEqual([]);
  });

  test('5-step bilingual guided demo steps cleanly, supports handover, and restores state on close', async ({ page }) => {
    const vp = page.viewportSize();
    const mobile = vp.width < 761;
    await expect(page).toHaveTitle(/大模型接龙实验室/);

    await expect(page.locator('#tVal')).toHaveText('0.8');
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#demoBtn')).toHaveAttribute('aria-pressed', 'false');

    // Start guided demo
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#demoCard')).toBeVisible();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 1 / 5');
    await expect(page.locator('#demoDots span')).toHaveCount(5);
    await expect(page.locator('.demo-tag--what')).toHaveText('这是什么');
    await expect(page.locator('.demo-tag--play')).toHaveText('怎么玩');
    await expect(page.locator('#demoPrevBtn')).toBeDisabled();

    if (mobile) {
      await expect(page.locator('#panelHandle')).toHaveAttribute('aria-expanded', 'false');
    } else {
      const cardBox = await page.locator('#demoCard').boundingBox();
      const panelBox = await page.locator('#panel').boundingBox();
      const viewsBox = await page.locator('.views').boundingBox();
      expect(overlaps(cardBox, panelBox), 'demoCard vs panel').toBe(false);
      expect(overlaps(cardBox, viewsBox), 'demoCard vs views').toBe(false);
    }

    // Step 1 -> 2 -> 3 -> 4 -> 5
    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 2 / 5');
    await expect(page.locator('#demoAutoHint')).toContainText('暂停');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 3 / 5');
    await expect(page.locator('#kOut')).toHaveText('4');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 4 / 5');
    await expect(page.locator('#tVal')).toHaveText('1.8');
    await expect(page.locator('#ghostBtn')).toHaveAttribute('aria-pressed', 'true');

    await page.locator('#demoNextBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 5 / 5');
    await expect(page.locator('#tVal')).toHaveText('0.9');

    // Bilingual switch mid-demo
    await page.locator('#langBtn').click();
    await expect(page).toHaveTitle(/LLM Next-Word Lab/);
    await expect(page.locator('#demoStepBadge')).toHaveText('Step 5 / 5');
    await expect(page.locator('.demo-tag--what')).toHaveText('What it is');
    await expect(page.locator('.demo-tag--play')).toHaveText('How to play');
    await expect(page.locator('#demoBtnLabel')).toHaveText('Exit Demo');

    await page.locator('#demoPrevBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('Step 4 / 5');
    await page.locator('#langBtn').click();
    await expect(page.locator('#demoStepBadge')).toHaveText('步骤 4 / 5');

    // Close demo restores pre-demo state cleanly without polluting persisted settings/records
    await page.locator('#demoCloseBtn').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('#demoBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#tVal')).toHaveText('0.8');
    await expect(page.locator('#kOut')).toHaveText('6');
    await expect(page.locator('#ghostBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#logList li')).toHaveCount(0);

    // Manual handover: starting demo and clicking a scenario exits demo smoothly
    await page.locator('#demoBtn').click();
    await expect(page.locator('#demoCard')).toBeVisible();
    await page.locator('[data-scenario="forest"]').click();
    await expect(page.locator('#demoCard')).toBeHidden();
    await expect(page.locator('[data-scenario="forest"]')).toHaveAttribute('aria-pressed', 'true');
    expect(errors).toEqual([]);
  });
});
