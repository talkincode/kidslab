import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('共享 BGM 曲库文件全部存在且体积合理', async () => {
  const catalog = JSON.parse(await readFile(path.join(ROOT, 'scripts', 'bgm', 'catalog.json'), 'utf8'));
  const themeIds = Object.keys(catalog.themes);
  assert.ok(themeIds.length >= 8, `期望至少 8 首风格主题曲，实际 ${themeIds.length}`);

  for (const [id, theme] of Object.entries(catalog.themes)) {
    const file = path.join(ROOT, theme.file);
    const info = await stat(file);
    assert.ok(info.isFile(), `主题曲文件不存在: ${theme.file}`);
    assert.ok(info.size >= 80 * 1024, `主题曲 ${id} 过小 (${info.size} bytes)`);
    assert.ok(info.size <= 500 * 1024, `主题曲 ${id} 过大 (${info.size} bytes)`);
    assert.ok(theme.volume > 0 && theme.volume <= 0.35, `主题曲 ${id} 音量配置异常: ${theme.volume}`);
  }
});

test('全站所有课件均有合法 BGM 归属（无遗漏、无悬空引用）', async () => {
  const catalog = JSON.parse(await readFile(path.join(ROOT, 'scripts', 'bgm', 'catalog.json'), 'utf8'));
  const manifest = JSON.parse(await readFile(path.join(ROOT, 'courseware', 'index.json'), 'utf8'));
  const validThemes = new Set(Object.keys(catalog.themes));
  const exclusive = new Set(catalog.exclusive);
  const nativePlayer = new Set(catalog.nativePlayer);
  const manifestIds = new Set(manifest.courses.map((c) => c.id));

  for (const id of [...exclusive, ...nativePlayer, ...Object.keys(catalog.courses)]) {
    assert.ok(manifestIds.has(id), `catalog.json 引用了不存在的课件: ${id}`);
  }

  for (const course of manifest.courses) {
    if (exclusive.has(course.id)) {
      assert.equal(catalog.courses[course.id], undefined, `专属 BGM 课件 ${course.id} 不应重复出现在 courses 映射中`);
      continue;
    }
    const themeId = catalog.courses[course.id];
    assert.ok(themeId, `课件 ${course.id} 缺少 BGM 主题映射`);
    assert.ok(validThemes.has(themeId), `课件 ${course.id} 映射到未知主题 "${themeId}"`);
  }
});

test('构建产物中 SDK 托管课件注入对应主题，自管/专属课件不重复启动 SDK BGM', async () => {
  const catalog = JSON.parse(await readFile(path.join(ROOT, 'scripts', 'bgm', 'catalog.json'), 'utf8'));
  const manifest = JSON.parse(await readFile(path.join(ROOT, 'courseware', 'index.json'), 'utf8'));
  const selfManaged = new Set([...catalog.exclusive, ...catalog.nativePlayer]);

  for (const course of manifest.courses) {
    const html = await readFile(path.join(ROOT, 'courseware', course.id, 'index.html'), 'utf8');
    assert.ok(!html.includes('__BGM_CONFIG__'), `courseware/${course.id}/index.html 未替换 __BGM_CONFIG__`);
    if (selfManaged.has(course.id)) {
      assert.ok(!html.includes('assets/audio/bgm/') || catalog.nativePlayer.includes(course.id), `${course.id} BGM 注入异常`);
    } else {
      const themeId = catalog.courses[course.id];
      assert.ok(
        html.includes(`../../assets/audio/bgm/${themeId}.ogg?v=`),
        `courseware/${course.id}/index.html 缺少主题 ${themeId} 的指纹引用`,
      );
    }
  }
});
