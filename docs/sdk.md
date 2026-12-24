# KidsLab 平台 SDK

`scripts/sdk/core.js` 在构建时内联到每个课件，不依赖 CDN 或运行时服务器。源码页通过下面的标记加载同一文件，`npm run build` 会移除该外链并替换为内联代码：

```html
<script src="../../scripts/sdk/core.js" data-kidslab-sdk></script>
```

## API

```js
window.cool.preferences.lang;
window.cool.preferences.theme;
window.cool.preferences.toggleLang();
window.cool.preferences.toggleTheme();
window.cool.preferences.subscribe(({ kind, value }) => {});

const i18n = window.cool.bindI18n(I18N, {
  onChange({ kind, lang, theme, t }) {
    document.title = t('doc');
    render();
  },
});

window.cool?.stage('level2');
window.cool?.complete?.();
window.cool?.track('flip', { value: 3 });

window.cool.bgm.managed;   // 本课件的背景音乐是否由 SDK 托管
window.cool.bgm.theme;     // 共享曲库主题 ID，如 'puzzle-pizzicato'
window.cool.bgm.isMuted();
window.cool.bgm.toggle();
window.cool.bgm.play();
window.cool.bgm.pause();
```

- `preferences` 负责校验、保存并应用 `kidslab.lang` / `kidslab.theme`。
- `bindI18n()` 自动更新 `[data-t]` 静态文案；动态文案通过返回的 `t()` 读取。
- 主题变化继续派发 `themechange`，Canvas 与 three.js 可沿用现有监听方式。
- `stage()` 始终存在并把本课件记为“玩过”；`complete()` 在最终通关或可无限复玩课件的首个完整成功闭环后，把本课件记为“已完成”。状态只保存在本机 `kidslab.progress.<id>`。
- `track()` 未配置 analytics 时为空操作；配置后由 `scripts/track.js` 扩展。analytics 会包装 `stage()`，不会替换本地进度写入。

## 共享 BGM（`window.cool.bgm`）

- 构建时 `scripts/build.mjs` 读取 `scripts/bgm/catalog.json`，按 `courses[id]`（缺省时按 `categoryFallback[category]`）选出主题，把 `{ theme, url, volume }` 写入课件页的 SDK；音频 URL 指向 `assets/audio/bgm/<theme>.ogg` 并带内容指纹 `?v=`。
- `exclusive`（`welcome`、`huarong-dao`、`venn-port`）与 `nativePlayer`（18 个自带播放器、自行加载共享曲库的课件）注入 `null`，此时 `managed` 为 `false`，SDK 不播放也不挂按钮。
- SDK 托管时：首次 `pointerdown` / `touchstart` / `keydown` 后才播放，并从 0 渐入到主题音量；循环播放；静音状态与课件音效共用 `localStorage: kidslab.sound.muted`，并通过 `storage` 事件跨标签页同步；页面隐藏时暂停，回到前台且未静音时恢复。
- 课件没有 `#musicBtn` / `#kidslabBgmBtn` 时，SDK 在右下角挂一个 `#kidslabBgmBtn` 悬浮开关（有「返回星图」按钮时自动上移），带双语 `aria-label` 与 `aria-pressed`。课件已有自己的音乐按钮时不会重复挂载。
- 课件若要自己控制背景音乐，用 `play()` / `pause()` / `setMuted()`，不要另起一个音频元素播放同一主题。

## 存量迁移

1. 在源码 `index.html` 的 `<head>` 加入带 `data-kidslab-sdk` 的脚本标记。
2. 用 `window.cool.preferences.lang` 替换直接读取 localStorage。
3. 用 `bindI18n()` 替换手写的 `[data-t]` 遍历与文档语言更新。
4. 语言/主题按钮调用 `toggleLang()` / `toggleTheme()`。
5. 保留课件自己的 `I18N` 字典、动态渲染和 CSS token；SDK 不接管玩法状态。
6. 运行 `npm run build` 与 `npm run test:e2e`，确认源码页和独立构建产物都可运行。
