import { readFileSync, readdirSync, statSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';

const root = fileURLToPath(new URL('../..', import.meta.url));
const manifest = JSON.parse(readFileSync(join(root, 'courseware/index.json'), 'utf8'));

function sourceUsesWebGL(courseId) {
  const start = join(root, 'src', courseId);
  const stack = [start];
  while (stack.length) {
    const dir = stack.pop();
    let names;
    try {
      names = readdirSync(dir);
    } catch {
      return false;
    }
    for (const name of names) {
      if (name === 'vendor' || name === 'node_modules') continue;
      const path = join(dir, name);
      const stat = statSync(path);
      if (stat.isDirectory()) stack.push(path);
      else if (/\.(js|mjs)$/.test(name) && readFileSync(path, 'utf8').includes('WebGLRenderer')) return true;
    }
  }
  return false;
}

// 重型 3D 课件按源码是否使用 WebGLRenderer 自动识别，避免手写名单漏掉新课件。
const HEAVY_WEBGL_COURSES = new Set(
  manifest.courses.filter((course) => sourceUsesWebGL(course.id)).map((course) => course.id),
);

const heavyCourses = manifest.courses.filter((course) => HEAVY_WEBGL_COURSES.has(course.id));
const lightCourses = manifest.courses.filter((course) => !HEAVY_WEBGL_COURSES.has(course.id));

const lockDir = join(tmpdir(), 'kidslab-heavy-webgl.lock');

async function acquireHeavySlot() {
  const started = Date.now();
  for (;;) {
    try {
      mkdirSync(lockDir);
      writeFileSync(join(lockDir, 'owner'), String(process.pid));
      return;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      try {
        const age = Date.now() - statSync(lockDir).mtimeMs;
        if (age > 180_000) rmSync(lockDir, { recursive: true, force: true });
      } catch {
        // lock disappeared between checks
      }
      if (Date.now() - started > 240_000) {
        throw new Error('timed out waiting for the heavy WebGL slot');
      }
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  }
}

function releaseHeavySlot() {
  rmSync(lockDir, { recursive: true, force: true });
}

function observeFailures(page) {
  const failures = [];
  page.on('console', (message) => {
    if (message.type() === 'error') failures.push('console: ' + message.text());
  });
  page.on('pageerror', (error) => failures.push('page: ' + error.message));
  page.on('requestfailed', (request) => {
    failures.push('request: ' + request.url() + ' (' + (request.failure()?.errorText || 'failed') + ')');
  });
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push('response: ' + response.status() + ' ' + response.url());
  });
  return failures;
}

async function keyContainerVisible(page) {
  return page.evaluate(() => {
    const visible = (element) => {
      if (!element) return false;
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
      const rect = element.getBoundingClientRect();
      return rect.width >= 40 && rect.height >= 40;
    };
    const candidates = [
      ...document.querySelectorAll('canvas, main, [id="scene"], [id="stage"], [id$="Scene"], [id$="Canvas"]'),
    ];
    return candidates.some(visible);
  });
}

async function loadCourse(page, course, heavy) {
  const failures = observeFailures(page);
  const response = await page.goto('/' + course.path, {
    waitUntil: 'domcontentloaded',
    timeout: heavy ? 45_000 : 20_000,
  });
  expect(response, course.id + ' should return a document response').toBeTruthy();
  expect(response.status(), course.id + ' should respond 200').toBe(200);

  await expect
    .poll(() => keyContainerVisible(page), {
      timeout: heavy ? 20_000 : 8_000,
      message: course.id + ' key container should become visible',
    })
    .toBe(true);

  if (heavy) {
    await expect
      .poll(async () => page.evaluate(() => document.readyState), { timeout: 20_000 })
      .toBe('complete');
    await page.waitForTimeout(800);
  } else {
    await page.waitForTimeout(250);
  }

  const title = await page.title();
  const zh = course.title?.zh || '';
  const en = course.title?.en || '';
  expect(
    (zh && title.includes(zh)) || (en && title.includes(en)),
    course.id + ' title "' + title + '" should contain "' + zh + '" or "' + en + '"',
  ).toBe(true);

  expect(failures, course.id + ' must load without console, page, or resource errors').toEqual([]);
}

test.describe('all courseware loads', () => {
  test('manifest lists every course once', () => {
    const ids = manifest.courses.map((course) => course.id);
    expect(ids.length).toBe(111);
    expect(new Set(ids).size).toBe(ids.length);
    expect(heavyCourses.length + lightCourses.length).toBe(ids.length);
    expect(heavyCourses.length).toBeGreaterThan(0);
  });

  test.describe('light courses', () => {
    test.describe.configure({ mode: 'parallel' });
    for (const course of lightCourses) {
      test(course.id + ' loads', async ({ page }) => {
        await loadCourse(page, course, false);
      });
    }
  });

  test.describe('heavy WebGL courses', () => {
    // 重型课件彼此串行，避免 --workers=2 时两份软件 WebGL 同时初始化。
    // 不用 serial 模式，这样某一个课件失败时其余课件仍会继续检查。
    for (const course of heavyCourses) {
      test(course.id + ' loads', async ({ page }) => {
        test.slow();
        await acquireHeavySlot();
        try {
          await loadCourse(page, course, true);
        } finally {
          releaseHeavySlot();
        }
      });
    }
  });
});
