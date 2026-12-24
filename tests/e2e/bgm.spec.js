import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const catalog = JSON.parse(readFileSync(path.join(ROOT, 'scripts', 'bgm', 'catalog.json'), 'utf8'));

test.describe('KidsLab 多样化共享 BGM', () => {
  test('全部 10 首共享 BGM 资源均可正常访问（HTTP 200）', async ({ request }) => {
    for (const [id, theme] of Object.entries(catalog.themes)) {
      const res = await request.get(theme.file);
      expect(res.ok(), `主题 ${id} (${theme.file}) 返回异常状态 ${res.status()}`).toBeTruthy();
      const body = await res.body();
      expect(body.byteLength, `主题 ${id} 内容过小`).toBeGreaterThan(80 * 1024);
    }
  });

  test('SDK 托管课件正确注入主题、切换静音并持久化偏好，且无报错', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = [];
    const failed404 = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400) failed404.push(`${r.status()} ${r.url()}`); });

    const samples = [
      ['sudoku-zoo', 'puzzle-pizzicato'],
      ['hanoi-tower', 'ancient-pavilion'],
      ['plant-lab', 'forest-breeze'],
      ['tiny-harbor', 'harbor-waltz'],
    ];

    for (const [id, expectedTheme] of samples) {
      await page.goto(`courseware/${id}/index.html`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => localStorage.removeItem('kidslab.sound.muted'));
      await page.reload({ waitUntil: 'domcontentloaded' });

      const bgmInfo = await page.evaluate(() => ({
        managed: window.cool?.bgm?.managed,
        theme: window.cool?.bgm?.theme,
        url: window.cool?.bgm?.url,
        muted: window.cool?.bgm?.isMuted(),
      }));
      expect(bgmInfo.managed, `${id} 应由 SDK BGM 托管`).toBe(true);
      expect(bgmInfo.theme, `${id} 主题应为 ${expectedTheme}`).toBe(expectedTheme);
      expect(bgmInfo.url).toContain(`assets/audio/bgm/${expectedTheme}.ogg?v=`);
      expect(bgmInfo.muted).toBe(false);

      const btn = page.locator('#kidslabBgmBtn');
      await expect(btn).toBeVisible();
      await btn.click();
      await expect.poll(() => page.evaluate(() => localStorage.getItem('kidslab.sound.muted'))).toBe('1');
      await expect(btn).toHaveAttribute('aria-pressed', 'false');

      await btn.click();
      await expect.poll(() => page.evaluate(() => localStorage.getItem('kidslab.sound.muted'))).toBe('0');
      await expect(btn).toHaveAttribute('aria-pressed', 'true');
    }

    expect(errors, '不应产生 console/page error').toEqual([]);
    expect(failed404, '不应产生 404/5xx 网络错误').toEqual([]);
  });

  test('自管播放器课件与专属 BGM 课件不重复注入 SDK 按钮，且共享音频加载正常', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = [];
    const failed404 = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400) failed404.push(`${r.status()} ${r.url()}`); });

    for (const id of ['cpu-lab', 'solar-explorer', 'huarong-dao', 'venn-port']) {
      await page.goto(`courseware/${id}/index.html`, { waitUntil: 'domcontentloaded' });
      const managed = await page.evaluate(() => window.cool?.bgm?.managed);
      expect(managed, `${id} 不应由 SDK BGM 重复托管`).toBe(false);
      await expect(page.locator('#kidslabBgmBtn')).toHaveCount(0);
    }

    expect(errors, '不应产生 console/page error').toEqual([]);
    expect(failed404, '不应产生 404/5xx 网络错误').toEqual([]);
  });
});
