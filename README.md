<p align="center">
  <img src="assets/logo.svg" width="96" alt="KidsLab logo" />
</p>

<h1 align="center">KidsLab</h1>

<p align="center">
  为小学到高中学生打造的互动课件学习乐园<br/>
  An interactive courseware playground for K12 students
</p>

<p align="center">
  <a href="https://talkincode.github.io/kidslab/"><b>🚀 GitHub Pages</b></a>
  ·
  <a href="https://kidslab.talkincode.net/"><b>🌏 Cloudflare Pages</b></a>
</p>

---

## ✨ 特性

- **纯静态网站** — 无后端、无框架运行时,GitHub Pages 与 Cloudflare Pages 双渠道托管
- **PWA 全屏壳** — 可"添加到主屏幕",平板/手机以全屏应用形态运行,无浏览器界面干扰
- **课件离线可玩** — Service Worker 渐进缓存:主站壳预缓存,玩过的课件自动进缓存(cache-on-visit),断网可重玩;主站卡片显示「可离线」角标
- **左右分栏主界面** — 学段选择(小学 / 初中 / 高中)+ 年级过滤 + 学科分类(数学 / 物理 / 化学 / 编程 / 科学 / 逻辑,小学自动隐藏物理化学)。初高中入口保持开放：小学是游戏叙事，初高中是观测实验台，不标「建设中」
- **课件完全独立** — 每个课件一个目录,自带 HTML/CSS/JS,互不依赖
- **中英双语** — 主站与全部课件共享语言偏好(`localStorage: kidslab.lang`)
- **深浅主题 + 4 种强调色** — 跟随系统,可手动切换
- **搜索过滤** — 标题 / 描述 / 标签双语实时搜索(按 `/` 聚焦)
- **侧栏收拢** — 桌面端窄轨模式,移动端抽屉
- **置顶课件** — Three.js 3D 欢迎页锁定第一位
- **全屏 Three.js 3D 场景** — 111 个课件中 100 个为 Three.js 3D，模型、光影材质与镜头动效按质量规约打磨；第三方库全部本地 `vendor/`，零 CDN
- **流程化引导演示** — 79 个 3D 课件内置「▶ 完整演示」，分步用「这是什么 / 怎么玩」标签引导
- **3D 课件最近精修** — 无人机邮局采用放大的坐标网格、暖色街灯和面向镜头的邮差，答对前不显示待求坐标；滚轮乐园采用带轮辐和轮胎纹的大车轮、分段直径刻度与自适应标签；百数地铁采用圆润电力车厢、彩色双线路轨道、平滑减速到站和城市背景建筑
- **多样化共享 BGM** — 10 首原创无缝循环曲目，按学科与场景分配不同风格，由平台 SDK 或课件自管播放器播放

## 📊 项目现状（2026-12-24 实查）

以下数据由脚本从当前代码库统计，新增、翻新或下线课件后请重新核对：

| 项目 | 现状 | 统计口径 |
|---|---|---|
| 课件总数 | **111** | `courseware/index.json` 与 `src/*/course.json` 一一对应 |
| 分类分布 | 精选 1 · 数学 35 · 科学 24 · 编程 21 · 逻辑 17 · 物理 10 · 化学 3 | `course.json.category` |
| 学段覆盖 | 含小学 94 · 含初中 40 · 含高中 20（一个课件可跨学段） | `course.json.levels` |
| Three.js 3D 课件 | **102**（2D / Canvas 课件 9） | `src/<id>/` 中（不含 `vendor/`）出现 `WebGLRenderer`，且带本地 `vendor/` three.js |
| 流程化引导演示 | **79**，全部为 3D 课件 | `index.html` 含 `#demoCard` 分步演示卡（「这是什么 / 怎么玩」） |
| 共享 BGM 曲库 | **10** 首原创无缝循环 OGG | `assets/audio/bgm/*.ogg`、`scripts/bgm/catalog.json` |
| 知识断言 | **107** 个课件有 `facts.md`；`scripts/facts-legacy.json` 存量债务剩 **4** 个 | 二者合计覆盖全部 111 个 |
| 单元测试 | **637** 项（84 个测试文件），全部通过 | `npm run test:unit` |
| E2E | **100** 个 Playwright spec 文件（桌面 1280×800 + 手机 375×667 两档） | `tests/e2e/*.spec.js` |
| 第三方依赖 | **零 CDN**：Three.js 及附加模块以本地 `vendor/` 文件随课件发布 | 源码中无外部脚本/样式引用 |

- **3D 覆盖进展**：物理 10/10、化学 3/3、科学 24/24、逻辑 17/17、数学 35/35、编程 21/21，加上精选欢迎页，共 111 个 Three.js 课件。全站 111/111 都是 3D。
- **3D 尚未配引导演示的课件**（23 个）：`welcome`、`zoom-ten`、`shadow-theater`、`voxel-studio`、`volume-aquarium`、`icecream-geometry`、`pendulum-lab`、`density-detective-lab`、`motion-tracker-lab`、`optics-lab`、`projectile-motion-lab`、`statistics-sampling-lab`、`ph-lab`、`magic-cube`、`huarong-dao`、`pyramid-cube`、`venn-port`、`ice-maker-lab`、`organic-builder-lab`、`circular-orbit-lab`、`dna-replication-lab`、`mass-conservation-lab`、`microscope-cell-lab`。其中 `huarong-dao`、`venn-port` 有首次进入引导卡与解法演示，`magic-cube`、`pyramid-cube` 有首次操作引导，但不属于分步「这是什么 / 怎么玩」演示卡。

## 🎵 多样化共享 BGM 曲库

为避免所有课件同一首背景音乐，平台维护了 **10 首原创、可无缝循环** 的共享曲库，按学科与场景分配不同风格：

| 主题 ID | 名称 | 风格 | 默认音量 | 当前课件数 |
|---|---|---|---:|---:|
| `cosmic-voyage` | 星空航行 | D Lydian · 84 BPM · 竖琴/钢片琴/星空氛围垫 | 0.18 | 8 |
| `forest-breeze` | 林间微风 | G Major · 96 BPM · 3/4 木吉他/竹笛/卡林巴 | 0.18 | 10 |
| `harbor-waltz` | 港湾圆舞 | F Major · 104 BPM · 3/4 手风琴/钢鼓/曼陀林 | 0.17 | 9 |
| `ancient-pavilion` | 古阁清韵 | D 五声调式 · 88 BPM · 古筝拨弦/竹箫/木鱼手鼓 | 0.18 | 10 |
| `craft-workshop` | 巧手工坊 | C Major · 108 BPM · 马林巴/木琴/发条节奏 | 0.17 | 14 |
| `silicon-pulse` | 硅基脉动 | A Minor · 102 BPM · 电钢琴/清透合成拨弦/轻电子脉冲 | 0.17 | 15 |
| `puzzle-pizzicato` | 妙趣拨弦 | Eb Major · 112 BPM · 俏皮拨弦/钟琴/轻快侦探律动 | 0.17 | 14 |
| `crystal-alchemy` | 晶莹魔药 | E Lydian · 92 BPM · 玻璃琴/颤音琴/微观气泡音色 | 0.17 | 18 |
| `kinetic-sprint` | 活力跃动 | A Major · 118 BPM · 轻爵士吉他/颤音琴/明快鼓点 | 0.16 | 7 |
| `quiet-studio` | 静谧琴房 | Bb Major · 86 BPM · 柔和毛毡钢琴/轻竖琴 | 0.10 | 3 |

课件数按 `catalog.json` 的 `courses` 映射统计，共 105 个（不含 3 个专属配乐课件）。

**播放方式分三类：**

| 类型 | 数量 | 说明 |
|---|---:|---|
| SDK 托管 | 87 | 构建时把主题写入课件页，由平台 SDK 的 `window.cool.bgm` 负责播放；课件没有自带音乐按钮时，SDK 在右下角挂一个 `#kidslabBgmBtn` 悬浮开关 |
| 自管播放器（`nativePlayer`） | 18 | 课件自己的 `audio.js`/`main.js` 与音乐按钮播放共享曲库中的对应主题（路径 `../../assets/audio/bgm/<theme>.ogg`），SDK 不再重复托管 |
| 专属配乐（`exclusive`） | 3 | `welcome`（自带三段式配乐）、`huarong-dao` 与 `venn-port`（ScoreKit 专属循环主题与通关短曲） |

SDK 托管的播放行为：

- **首次交互后渐入**：首次 `pointerdown` / `touchstart` / `keydown` 之后才开始播放，并从音量 0 渐入到主题音量（约 0.9 秒）；浏览器拒绝自动播放时重新等待下一次手势
- **静音统一**：与课件音效共用 `localStorage: kidslab.sound.muted`，跨页面、跨标签页同步；按钮带随语言切换的 `aria-label` 与 `aria-pressed`
- **切页/隐藏暂停**：页面隐藏（`visibilitychange`）时暂停并把音量归零，回到前台且未静音时恢复
- **缓存指纹**：音频 URL 带内容指纹 `?v=<hash>`，曲目更新后自动失效旧缓存

**维护与生成：**

```bash
scripts/bgm/build-library.sh      # python3 合成 10 首 WAV → ffmpeg loudnorm（约 -17 LUFS）→ OGG Vorbis，写入 assets/audio/bgm/
scripts/bgm/generate-library.py   # 物理建模/谐波 DSP 合成（Karplus-Strong 弦、模态敲击、气息管乐等），尾音环形回卷保证循环点无缝
scripts/bgm/catalog.json          # themes（文件、双语名、风格、音量）+ courses 映射 + categoryFallback + exclusive + nativePlayer
```

生成依赖 `python3`（numpy、scipy）与 `ffmpeg`。新增或翻新课件时，在 `catalog.json` 的 `courses` 中为它指定贴合学科与场景的主题，再 `npm run build`；`tests/unit/bgm-catalog.test.mjs` 会检查曲库文件存在、每个课件都有合法归属、构建产物注入正确，`tests/e2e/bgm.spec.js` 检查 10 首音频可访问与静音开关。

## 🧭 复杂 3D 课件引导演示与 WebGL 性能规约

- **完整演示**：像「电脑原理实验室」这类有一定难度的精致 3D 课件，必须内置一个完整演示；顶栏提供「▶ 完整演示」按钮（`#demoBtn`）
- **流程化标签提示**：演示卡（`#demoCard`）分步推进，显示「1 / 5」进度与步骤标题，每一步用「这是什么」「怎么玩」两个标签讲清课件是什么、该怎么操作；支持上一步 / 下一步与随时退出，部分课件支持自动播放；中英双语
- **不打断玩法**：演示可随时退出、不遮挡核心舞台；近期翻新的课件在退出演示后会还原演示前的状态
- **软件 WebGL 降级**：近期翻新的 3D 课件（如 `mystery-box`、`bug-hospital`）会通过 `WEBGL_debug_renderer_info` 检测 SwiftShader / llvmpipe 等软件渲染器；命中后把像素比降为 1、跳过 PMREM 环境反射、镜头预设直接切换而不做飞行动画。当前 13 个课件带这一检测
- **按需渲染**：页面隐藏时停止渲染循环，场景有变化时再唤醒重绘，减少空转
- **动画按真实时间推进**：「电脑原理实验室」等课件的步骤动画按墙上时钟计时，软件渲染帧率低时不会把一步拉长
- **WebGL 失败兜底**：创建渲染器失败时显示 `#nogl` 提示，并保留控制台可继续探索
- **E2E 软件渲染**：Playwright 在 CI 下为 Chromium 加 `--enable-unsafe-swiftshader`（Chromium 139+ 无 GPU 时默认禁用软件 WebGL）；本机并发 worker 不宜过高，否则大型 3D 页面会争抢软件渲染资源

## 📁 项目结构

```text
kidslab/
├── index.html              # 主站入口
├── manifest.webmanifest    # PWA manifest(全屏壳 + 图标)
├── sw.js                   # Service Worker(构建产物,由 build 生成,勿手改)
├── assets/                 # 主站样式/脚本/字体/logo/PWA 图标
│   └── audio/
│       ├── bgm/            # 共享 BGM 曲库:10 首原创无缝循环 OGG
│       └── starmap/        # 知识星图音乐与音效
├── src/                    # 课件源码(开发目录)
│   ├── taxonomy.json       # 标签词表
│   └── <courseware-id>/
│       ├── course.json     # 课件元数据(必需)
│       ├── facts.md        # 知识断言(新课件必需,不进入运行时产物)
│       ├── index.html      # 课件入口(必需)
│       ├── *-model.js      # 无 DOM 的玩法模型(单测对象)
│       ├── vendor/         # 本地 Three.js 及附加模块(3D 课件)
│       └── *.css / *.js    # 课件资源
├── courseware/             # 构建产物(minify 后) + index.json 清单
├── scripts/
│   ├── build.mjs           # 构建:校验 + 压缩 + 内联 SDK + 注入 BGM 配置 + 生成清单与 sw.js
│   ├── sw.js               # Service Worker 源码模板
│   ├── sdk/core.js         # 平台 SDK:偏好、i18n、进度、共享 BGM(window.cool.bgm)
│   ├── bgm/                # 共享 BGM:catalog.json、generate-library.py、build-library.sh、专属配乐脚本
│   ├── facts.mjs           # 知识断言校验
│   ├── facts-legacy.json   # 尚无 facts.md 的存量课件债务清单
│   ├── track.js            # 可选埋点脚本
│   ├── report.mjs          # 行为分析报表
│   ├── icons.mjs           # PWA 图标生成(logo 变更后 npm run icons)
│   └── serve.mjs           # 本地预览服务器
├── tests/
│   ├── unit/               # node --test 单元测试(模型、facts、BGM 曲库等)
│   └── e2e/                # Playwright 桌面 + 手机 E2E
├── docs/                   # SDK、埋点、模板、规划与状态清单等文档
├── cloudflare/analytics/   # 埋点接收 Worker
├── AGENTS.md               # 编码代理仓库合同与质量规约
├── WORKFLOW.md             # 课件迭代循环机制
└── .github/workflows/deploy.yml   # 推送 main 自动发布 GitHub Pages + Cloudflare Pages
```

## 🧩 添加一个新课件

1. 在 `src/` 下新建目录,如 `src/my-lesson/`
2. 编写 `index.html` + 样式脚本(**只用相对路径**,不依赖其他课件)
3. 添加 `course.json`:

```json
{
  "id": "my-lesson",
  "title":       { "zh": "我的课件", "en": "My Lesson" },
  "description": { "zh": "一句话介绍", "en": "One-line intro" },
  "category": "math",
  "levels": ["primary", "junior"],
  "grades": ["g4", "g5"],
  "tags": ["分数", "小数"],
  "icon": "🎓",
  "order": 80
}
```

| 字段 | 说明 |
|---|---|
| `id` | 与目录名一致 |
| `category` | `math` `physics` `chemistry` `programming` `science` `logic` `featured` 之一 |
| `levels` | `primary` `junior` `senior` 的子集 |
| `grades` | `g1`–`g12` 的数组(可选,年级筛选用) |
| `tags` | 必须使用 `src/taxonomy.json` 词表中的 canonical 标签 |
| `icon` | 卡片封面 emoji |
| `order` | 排序权重(小的在前,可选) |
| `pinned` | `true` 置顶(全站唯一,已被 welcome 使用,可选) |
| `badge` | `"new"` 显示新品角标(可选) |

4. 构建并预览:

```bash
npm ci
npm run build     # src/ → courseware/(js/css 压缩 + 校验 + 生成 index.json)
npm run preview   # http://localhost:8080
```

5. 3D 课件把 Three.js 放进本课件 `vendor/`,用 importmap 映射 `"three"`,不引用 CDN;在 `scripts/bgm/catalog.json` 的 `courses` 中为课件指定 BGM 主题;有难度的 3D 课件内置分步引导演示。
6. 提交前在本地依次跑 `npm run build`、`npm run test:unit` 与 `npm run test:e2e` 作为强制自检,再提交推送;workflow 自动重新构建并发布(不再运行 e2e)。

## 🧪 构建与测试

```bash
npm ci                  # 安装依赖(esbuild、three、@playwright/test)
npm run build           # src/ → courseware/:校验 course.json / facts、压缩、内联 SDK、注入 BGM、生成 index.json 与 sw.js
npm run test:unit       # node --test tests/unit/*.test.mjs(当前 637 项)
npm run preview         # 本地预览 http://localhost:8080
npm run test:e2e        # Playwright 全量 E2E(桌面 + 手机,99 个 spec 文件)
KIDSLAB_E2E_PORT=4446 npx playwright test tests/e2e/smoke.spec.js --workers=2   # 指定端口只跑主站 smoke（搜索/分类、星图、分数披萨店）
KIDSLAB_E2E_PORT=4446 npx playwright test tests/e2e/all-courseware.spec.js --workers=2   # 遍历 index.json 全部 111 个课件的桌面+手机加载验收
npx playwright test tests/e2e/<id>.spec.js    # 只跑某个课件的 E2E
```

`tests/e2e/smoke.spec.js` 覆盖主站搜索/分类筛选、知识星图、课件卡片状态和分数披萨店近似换算。`tests/e2e/all-courseware.spec.js` 遍历 `courseware/index.json` 的全部 111 个课件，在桌面与手机视口检查页面 200、无控制台错误/pageerror/资源失败、关键容器可见、标题与清单中英文名一致。含 `WebGLRenderer` 的重型 3D 课件自动识别，彼此串行并使用更长的就绪等待；轻量课件并行。

`KIDSLAB_E2E_PORT` 可指定预览端口,多个工作区并行时避免端口冲突。

## 🚀 部署

推送到 `main` 即触发 `.github/workflows/deploy.yml`:`npm ci` → `npm run test:unit` → `npm run build`(快速门禁)→ 按仓库变量重新构建发布产物 → 组装同一份 `_site/`(含 `manifest.webmanifest` 与 `sw.js`)→ 同步发布到 GitHub Pages 与 Cloudflare Pages。`npm run test:e2e`(Playwright 桌面+手机 smoke)改为提交前必须在本地跑过的强制自检项,不在 GitHub Actions 中运行。

| 渠道 | 入口 | 说明 |
|---|---|---|
| GitHub Pages | <https://talkincode.github.io/kidslab/> | 默认 GitHub Actions Pages 发布 |
| Cloudflare Pages | <https://kidslab.talkincode.net/> | 第二部署渠道，自定义域名绑定到 Cloudflare Pages；国内可达性以多地区实测记录为准 |

Cloudflare Pages 一次性配置：

```bash
# 1. 在 Cloudflare 创建 Pages 项目，项目名 kidslab-app（"kidslab" 已被他人占用），Production branch 设为 main
# 2. 配置 Cloudflare Pages 专用 API token；token 需具备 Account → Cloudflare Pages → Edit
gh secret set CLOUDFLARE_PAGES_API_TOKEN
# 3.（Cloudflare 账号下有多个 account 时才需要）
gh secret set CLOUDFLARE_ACCOUNT_ID
```

`cloudflare/analytics/` Worker 可继续使用 `CLOUDFLARE_API_TOKEN`；Pages 发布优先读取 `CLOUDFLARE_PAGES_API_TOKEN`，避免把 Worker token 扩权。

自定义域名绑定：

1. 在 Cloudflare Pages 项目 `kidslab-app` 的 Custom domains 添加 `kidslab.talkincode.net`。
2. 确认 `talkincode.net` DNS 里存在记录：`kidslab CNAME kidslab-app.pages.dev`（注意不是 `kidslab.pages.dev`，那是他人的同名项目）。如果域名与 Pages 项目在同一 Cloudflare 账号，Cloudflare 通常会自动创建；否则需要按 Custom domains 页面提示手动添加。
3. 等待 Custom domains 状态变为 Active，再用 `dig kidslab.talkincode.net CNAME` 和 `curl -I https://kidslab.talkincode.net/` 验证。

> 国内访问稳定性必须以实测为准。未完成多地区/多运营商验证前，不把任何入口表述为“国内稳定访问”。

### 📲 PWA 与离线

- 主站与课件可"添加到主屏幕",以全屏(fullscreen)应用形态运行
- 缓存策略:主站壳(index.html + assets)按内容 hash 预缓存,发版自动失效;课件 **network-first + cache-on-visit** —— 在线永远拿最新,玩过的断网可重玩
- SW 更新保守:新版本等所有页面关闭后接管,不打断正在玩的孩子
- 本地验证:`npm run build && npm run preview`,访问后停掉服务器,已访问页面仍可打开

> 首次启用:仓库 **Settings → Pages → Source** 选择 **GitHub Actions**。

## 📚 内置课件

共 111 个。形态列：`3D` = Three.js 课件，`2D` = DOM/Canvas 2D 课件；引导演示列 ✅ = 内置分步「这是什么 / 怎么玩」演示卡；BGM 列为共享曲库主题，「（自管）」表示由课件自己的播放器播放该主题，「专属」表示使用专属配乐。

| 课件 | ID | 分类 | 学段 | 形态 | 引导演示 | BGM |
|---|---|---|---|---|---|---|
| 🚀 [欢迎来到KidsLab · 从一盏灯到宇宙](courseware/welcome/) | `welcome` | 精选·置顶 | 全部 | 3D | — | 专属 |
| 🍕 [分数披萨店](courseware/fraction-lab/) | `fraction-lab` | 数学 | 小学 | 3D | ✅ | 妙趣拨弦 |
| ✨ [数字萤火虫](courseware/number-fireflies/) | `number-fireflies` | 数学 | 小学 | 3D | ✅ | 星空航行 |
| 🍎 [果园订单](courseware/orchard-orders/) | `orchard-orders` | 数学 | 小学 | 3D | ✅ | 林间微风 |
| 👕 [搭配衣橱](courseware/combo-closet/) | `combo-closet` | 数学 | 小学 | 3D | ✅ | 妙趣拨弦 |
| 🏗️ [格子大厦](courseware/grid-tower/) | `grid-tower` | 数学 | 小学 | 3D | ✅ | 巧手工坊 |
| 🐹 [仓鼠围栏](courseware/hamster-fence/) | `hamster-fence` | 数学 | 小学 | 3D | ✅ | 港湾圆舞 |
| 🪙 [找零售货机](courseware/change-vending/) | `change-vending` | 数学 | 小学 | 3D | ✅ | 巧手工坊 |
| 🔭 [数字宇宙](courseware/zoom-ten/) | `zoom-ten` | 数学 | 小学·初中 | 3D | — | 星空航行 |
| 🎡 [滚轮乐园](courseware/rolling-park/) | `rolling-park` | 数学 | 小学·初中 | 3D | ✅ | 晶莹魔药 |
| 🔦 [立体影子剧场](courseware/shadow-theater/) | `shadow-theater` | 数学 | 小学 | 3D | — | 星空航行 |
| 📷 [方块摄影棚](courseware/voxel-studio/) | `voxel-studio` | 数学 | 小学 | 3D | — | 巧手工坊 |
| 🐠 [体积水族馆](courseware/volume-aquarium/) | `volume-aquarium` | 数学 | 小学·初中 | 3D | — | 港湾圆舞 |
| 🍦 [冰淇淋几何](courseware/icecream-geometry/) | `icecream-geometry` | 数学 | 小学·初中 | 3D | — | 晶莹魔药 |
| 📈 [函数变形记](courseware/function-grapher/) | `function-grapher` | 数学 | 初中·高中 | 3D | ✅ | 硅基脉动（自管） |
| 🚇 [百数地铁](courseware/hundred-metro/) | `hundred-metro` | 数学 | 小学 | 3D | ✅ | 星空航行 |
| 🕰️ [时钟小镇](courseware/clock-town/) | `clock-town` | 数学 | 小学 | 3D | ✅ | 巧手工坊 |
| ⛳ [角度高尔夫](courseware/angle-golf/) | `angle-golf` | 数学 | 小学 | 3D | ✅ | 活力跃动 |
| ⚙️ [进位工厂](courseware/carry-factory/) | `carry-factory` | 数学 | 小学 | 3D | ✅ | 巧手工坊 |
| 📐 [平方根建筑师](courseware/square-root-lab/) | `square-root-lab` | 数学 | 初中·高中 | 3D | ✅ | 古阁清韵 |
| 🎨 [墨迹怪物](courseware/inkblot-monsters/) | `inkblot-monsters` | 数学 | 小学 | 3D | ✅ | 古阁清韵 |
| 🎵 [分数节拍屋](courseware/fraction-beats/) | `fraction-beats` | 数学 | 小学 | 3D | ✅ | 妙趣拨弦 |
| 📊 [数据演播室](courseware/data-studio/) | `data-studio` | 数学 | 小学 | 3D | ✅ | 硅基脉动 |
| 🥞 [煎饼老板](courseware/pancake-boss/) | `pancake-boss` | 数学 | 小学 | 3D | ✅ | 巧手工坊 |
| 🎪 [平衡马戏团](courseware/balance-circus/) | `balance-circus` | 数学 | 小学 | 3D | ✅ | 活力跃动 |
| 💎 [因数水晶洞](courseware/crystal-cave/) | `crystal-cave` | 数学 | 小学 | 3D | ✅ | 晶莹魔药 |
| 🧪 [魔药比例坊](courseware/potion-ratio/) | `potion-ratio` | 数学 | 小学 | 3D | ✅ | 林间微风 |
| 🎈 [上下世界](courseware/updown-world/) | `updown-world` | 数学 | 小学 | 3D | ✅ | 星空航行 |
| 🕵️ [折扣侦探](courseware/sale-detective/) | `sale-detective` | 数学 | 小学 | 3D | ✅ | 妙趣拨弦 |
| 🚁 [无人机邮局](courseware/drone-post/) | `drone-post` | 数学 | 小学 | 3D | ✅ | 硅基脉动 |
| 🎠 [游园会真相](courseware/carnival-truth/) | `carnival-truth` | 数学 | 小学 | 3D | ✅ | 港湾圆舞 |
| 🏮 [灯笼街](courseware/lantern-lane/) | `lantern-lane` | 数学 | 小学 | 3D | ✅ | 古阁清韵 |
| ✂️ [图形裁缝铺](courseware/shape-tailor/) | `shape-tailor` | 数学 | 小学 | 3D | ✅ | 巧手工坊 |
| 📊 [抽样统计实验室](courseware/statistics-sampling-lab/) | `statistics-sampling-lab` | 数学 | 高中 | 3D | — | 妙趣拨弦（自管） |
| 🔺 [三角形实验室](courseware/triangle-lab/) | `triangle-lab` | 数学 | 小学 | 3D | ✅ | 静谧琴房 |
| 👽 [外星农场](courseware/alien-farm/) | `alien-farm` | 数学 | 小学 | 3D | ✅ | 星空航行 |
| 🪀 [单摆实验室](courseware/pendulum-lab/) | `pendulum-lab` | 物理 | 初中·高中 | 3D | — | 巧手工坊 |
| ⚖️ [密度侦探实验室](courseware/density-detective-lab/) | `density-detective-lab` | 物理 | 初中 | 3D | — | 晶莹魔药（自管） |
| 🎬 [运动追踪实验室](courseware/motion-tracker-lab/) | `motion-tracker-lab` | 物理 | 初中·高中 | 3D | — | 活力跃动（自管） |
| 🔬 [光学实验室](courseware/optics-lab/) | `optics-lab` | 物理 | 初中·高中 | 3D | — | 晶莹魔药 |
| 🎯 [抛体运动实验室](courseware/projectile-motion-lab/) | `projectile-motion-lab` | 物理 | 高中 | 3D | — | 活力跃动（自管） |
| 🧊 [制冰实验室](courseware/ice-maker-lab/) | `ice-maker-lab` | 物理 | 小学·初中 | 3D | — | 港湾圆舞（自管） |
| 🛰️ [圆周与卫星实验室](courseware/circular-orbit-lab/) | `circular-orbit-lab` | 物理 | 高中 | 3D | — | 星空航行（自管） |
| ⚡ [欧姆定律实验室](courseware/ohms-law-lab/) | `ohms-law-lab` | 物理 | 初中·高中 | 3D | ✅ | 巧手工坊（自管） |
| 🧲 [电磁感应实验室](courseware/induction-lab/) | `induction-lab` | 物理 | 高中 | 3D | ✅ | 巧手工坊（自管） |
| 🫧 [压强与浮力实验室](courseware/pressure-buoyancy-lab/) | `pressure-buoyancy-lab` | 物理 | 初中 | 3D | ✅ | 港湾圆舞（自管） |
| 🧪 [酸碱魔法水](courseware/ph-lab/) | `ph-lab` | 化学 | 初中·高中 | 3D | — | 晶莹魔药（自管） |
| ⚛️ [有机分子工坊](courseware/organic-builder-lab/) | `organic-builder-lab` | 化学 | 高中 | 3D | — | 晶莹魔药（自管） |
| ⚗️ [质量守恒实验室](courseware/mass-conservation-lab/) | `mass-conservation-lab` | 化学 | 初中 | 3D | — | 晶莹魔药（自管） |
| 📦 [数据包骑士](courseware/packet-knights/) | `packet-knights` | 编程 | 小学 | 3D | ✅ | 古阁清韵 |
| 🐢 [海龟画室](courseware/turtle-studio/) | `turtle-studio` | 编程 | 小学·初中 | 3D | ✅ | 巧手工坊 |
| 🍳 [机器人早餐](courseware/robot-breakfast/) | `robot-breakfast` | 编程 | 小学 | 3D | ✅ | 硅基脉动 |
| 🥁 [循环乐队](courseware/loop-band/) | `loop-band` | 编程 | 小学 | 3D | ✅ | 妙趣拨弦 |
| 🦁 [如果动物园](courseware/iffy-zoo/) | `iffy-zoo` | 编程 | 小学 | 3D | ✅ | 林间微风 |
| 🏥 [虫虫医院](courseware/bug-hospital/) | `bug-hospital` | 编程 | 小学 | 3D | ✅ | 硅基脉动 |
| 🐧 [排序运动会](courseware/sort-olympics/) | `sort-olympics` | 编程 | 小学·初中 | 3D | ✅ | 活力跃动 |
| 🫙 [巫师的罐子](courseware/wizard-jars/) | `wizard-jars` | 编程 | 小学 | 3D | ✅ | 晶莹魔药 |
| 🧁 [函数厨房](courseware/function-kitchen/) | `function-kitchen` | 编程 | 小学 | 3D | ✅ | 巧手工坊 |
| 👻 [惊喜鬼屋](courseware/haunted-events/) | `haunted-events` | 编程 | 小学 | 3D | ✅ | 晶莹魔药 |
| 🗼 [二进制灯塔](courseware/binary-lighthouse/) | `binary-lighthouse` | 编程 | 小学 | 3D | ✅ | 港湾圆舞 |
| 🖼️ [像素邮局](courseware/pixel-post/) | `pixel-post` | 编程 | 小学 | 3D | ✅ | 巧手工坊 |
| 🤖 [扫地机器人研究所](courseware/vacuum-lab/) | `vacuum-lab` | 编程 | 小学 | 3D | ✅ | 硅基脉动 |
| 🔐 [密码社](courseware/cipher-club/) | `cipher-club` | 编程 | 小学 | 3D | ✅ | 妙趣拨弦 |
| 🐶 [机器宠物学校](courseware/robo-pet-school/) | `robo-pet-school` | 编程 | 小学 | 3D | ✅ | 活力跃动 |
| 🧠 [神经网络游乐场](courseware/neural-net-lab/) | `neural-net-lab` | 编程 | 全部 | 3D | ✅ | 硅基脉动（自管） |
| 🔮 [大模型接龙实验室](courseware/llm-next-word-lab/) | `llm-next-word-lab` | 编程 | 全部 | 3D | ✅ | 硅基脉动（自管） |
| 🖥️ [电脑原理实验室](courseware/cpu-lab/) | `cpu-lab` | 编程 | 小学·初中 | 3D | ✅ | 硅基脉动（自管） |
| 📡 [ESP32 原理实验室](courseware/esp32-lab/) | `esp32-lab` | 编程 | 小学·初中 | 3D | ✅ | 硅基脉动 |
| 🍓 [树莓派原理实验室](courseware/raspberry-pi-lab/) | `raspberry-pi-lab` | 编程 | 小学·初中 | 3D | ✅ | 巧手工坊 |
| 🎛️ [传感器原理实验室](courseware/sensor-lab/) | `sensor-lab` | 编程 | 小学·初中 | 3D | ✅ | 晶莹魔药 |
| 🌻 [植物生长实验室](courseware/plant-lab/) | `plant-lab` | 科学 | 小学·初中 | 3D | ✅ | 林间微风 |
| 🎸 [声波乐团](courseware/wave-band/) | `wave-band` | 科学 | 小学 | 3D | ✅ | 静谧琴房 |
| 🌈 [彩虹舞台](courseware/rainbow-stage/) | `rainbow-stage` | 科学 | 小学 | 3D | ✅ | 晶莹魔药 |
| ⛵ [小小港湾](courseware/tiny-harbor/) | `tiny-harbor` | 科学 | 小学 | 3D | ✅ | 港湾圆舞 |
| 📦 [神秘盒子](courseware/mystery-box/) | `mystery-box` | 科学 | 小学 | 3D | ✅ | 妙趣拨弦 |
| 🦋 [变形旅馆](courseware/metamorph-hotel/) | `metamorph-hotel` | 科学 | 小学 | 3D | ✅ | 林间微风 |
| 🪐 [太阳系漫游](courseware/solar-explorer/) | `solar-explorer` | 科学 | 小学·初中 | 3D | ✅ | 星空航行（自管） |
| ☁️ [云朵工厂](courseware/cloud-factory/) | `cloud-factory` | 科学 | 小学 | 3D | ✅ | 港湾圆舞 |
| 🪩 [分子迪斯科](courseware/molecule-disco/) | `molecule-disco` | 科学 | 小学 | 3D | ✅ | 晶莹魔药 |
| 🐭 [电工鼠实验室](courseware/electric-mouse/) | `electric-mouse` | 科学 | 小学·初中 | 3D | ✅ | 巧手工坊 |
| 🌍 [地球调度员](courseware/earth-dj/) | `earth-dj` | 科学 | 小学·初中 | 3D | ✅ | 活力跃动 |
| 🌕 [月相狼历](courseware/wolf-calendar/) | `wolf-calendar` | 科学 | 小学 | 3D | ✅ | 星空航行 |
| ⭐ [星海水手](courseware/star-sailor/) | `star-sailor` | 科学 | 小学·初中 | 3D | ✅ | 星空航行 |
| 🚣 [消化道漂流记](courseware/body-rafting/) | `body-rafting` | 科学 | 小学 | 3D | ✅ | 晶莹魔药 |
| 🏗️ [小小金字塔](courseware/mini-pyramid/) | `mini-pyramid` | 科学 | 小学 | 3D | ✅ | 古阁清韵 |
| 🎈 [空气车库](courseware/air-garage/) | `air-garage` | 科学 | 小学 | 3D | ✅ | 活力跃动 |
| ♻️ [垃圾变形记](courseware/trash-transform/) | `trash-transform` | 科学 | 小学 | 2D | — | 林间微风 |
| 🏝️ [荒岛净水师](courseware/island-water/) | `island-water` | 科学 | 小学 | 3D | ✅ | 港湾圆舞 |
| 🦖 [地层挖掘队](courseware/strata-dig/) | `strata-dig` | 科学 | 小学 | 3D | ✅ | 古阁清韵 |
| 🏝️ [生态小岛](courseware/eco-island/) | `eco-island` | 科学 | 小学 | 3D | ✅ | 林间微风 |
| 🌱 [植物透视园](courseware/plant-xray/) | `plant-xray` | 科学 | 小学 | 3D | ✅ | 林间微风 |
| 🧬 [DNA 复制实验室](courseware/dna-replication-lab/) | `dna-replication-lab` | 科学 | 高中 | 3D | — | 晶莹魔药 |
| 🦎 [造兽工坊](courseware/creature-workshop/) | `creature-workshop` | 科学 | 小学 | 2D | — | 林间微风 |
| 🔬 [显微细胞实验室](courseware/microscope-cell-lab/) | `microscope-cell-lab` | 科学 | 初中 | 3D | — | 晶莹魔药（自管） |
| 🗼 [汉诺塔挑战](courseware/hanoi-tower/) | `hanoi-tower` | 逻辑 | 全部 | 3D | ✅ | 古阁清韵 |
| 🧊 [魔方小达人](courseware/magic-cube/) | `magic-cube` | 逻辑 | 全部 | 3D | — | 古阁清韵 |
| 🀄 [华容道 · 木关智局](courseware/huarong-dao/) | `huarong-dao` | 逻辑 | 全部 | 3D | — | 专属 |
| ⛸️ [七桥滑冰](courseware/ice-bridges/) | `ice-bridges` | 逻辑 | 小学 | 3D | ✅ | 港湾圆舞 |
| 🔺 [金属金字塔魔方](courseware/pyramid-cube/) | `pyramid-cube` | 逻辑 | 全部 | 3D | — | 古阁清韵 |
| 🧩 [数独动物园](courseware/sudoku-zoo/) | `sudoku-zoo` | 逻辑 | 小学·初中 | 3D | ✅ | 妙趣拨弦 |
| 🕵️ [侦探线索板](courseware/detective-board/) | `detective-board` | 逻辑 | 小学·初中 | 3D | ✅ | 妙趣拨弦 |
| 🛸 [维恩太空港](courseware/venn-port/) | `venn-port` | 逻辑 | 小学 | 3D | — | 专属 |
| 🦊 [狐狸的石子](courseware/fox-stones/) | `fox-stones` | 逻辑 | 小学·初中 | 3D | ✅ | 妙趣拨弦 |
| 🎭 [七巧板皮影戏](courseware/tangram-theater/) | `tangram-theater` | 逻辑 | 小学 | 3D | ✅ | 古阁清韵 |
| ⛵ [摆渡奇遇](courseware/ferry-tales/) | `ferry-tales` | 逻辑 | 小学 | 3D | ✅ | 港湾圆舞 |
| ⚖️ [海盗验金室](courseware/pirate-scales/) | `pirate-scales` | 逻辑 | 小学·初中 | 3D | ✅ | 静谧琴房 |
| 🏝️ [真话岛](courseware/truth-island/) | `truth-island` | 逻辑 | 小学 | 3D | ✅ | 妙趣拨弦 |
| 📄 [折纸打孔妙妙屋](courseware/punch-origami/) | `punch-origami` | 逻辑 | 小学 | 3D | ✅ | 林间微风 |
| 🔦 [激光镜屋](courseware/laser-mirrors/) | `laser-mirrors` | 逻辑 | 小学·初中 | 3D | ✅ | 晶莹魔药 |
| 🎨 [四色王国](courseware/four-color-kingdom/) | `four-color-kingdom` | 逻辑 | 小学 | 3D | ✅ | 巧手工坊 |
| 🎈 [打赌派对](courseware/bet-party/) | `bet-party` | 逻辑 | 小学·初中 | 3D | ✅ | 活力跃动 |

> 新课件请从 [`docs/courseware-template/`](docs/courseware-template/) 双语/主题模板起步;课件规划清单见 [`docs/courseware-plan/`](docs/courseware-plan/)。

## 🧭 计划状态与验收

- 学段战略已选定 **方案 B（差异化）**：记录在 [`docs/courseware-plan/README.md`](docs/courseware-plan/README.md)；初中物理产品语言与试点路径见 [`docs/courseware-plan/junior-physics.md`](docs/courseware-plan/junior-physics.md)。
- 小学课件计划的已完成/未实现状态集中维护在 [`docs/courseware-plan/status.md`](docs/courseware-plan/status.md)。
- 每次完成规划课件后,必须同步更新状态清单、必要的学科规划文档和本 README 的内置课件列表;Agent 规约见 [`AGENTS.md`](AGENTS.md)。
- 发布门禁是 `npm run test:unit` + `npm run build`;`npm run test:e2e` 为提交前本地强制自检。更完整的交互验收缺口记录在状态清单的验收矩阵中。

## License

双许可结构：

- **代码**（构建脚本、主站框架、课件程序逻辑）：[MIT](LICENSE)
- **课件内容**（教学设计、文案、图形等创作素材）：[CC BY 4.0](LICENSE-CONTENT.md) — 自由使用与传播，惟须署名

> Code is [MIT](LICENSE) licensed. Courseware content (lesson designs, copy, artwork) is licensed under [CC BY 4.0](LICENSE-CONTENT.md) — free to use and share with attribution.


## 写实电路板外观

`esp32-lab` 与 `raspberry-pi-lab` 的电路板使用程序生成的阻焊、走线、过孔、丝印和沉金焊盘贴图，并配合 ACES 色调映射与环境反射。`cpu-lab` 的背景改为木桌，台面改为防静电垫色调，并补了镊子、表笔等道具。`sensor-lab` 按写实标准重做：木桌加深色防静电垫，亚克力工位底座丝印编号，旁边摆镊子、表笔和烙铁架；五种传感器按真实模块比例建模并使用程序化 PCB 贴图（光敏 LDR 模块含 5mm 陶瓷光敏片与橙色蛇形纹、LM393、蓝色电位器；NTC 水滴形热敏头；HC-SR04 双银色探头与金属网罩；MQ-135 不锈钢网罩与橙色电木底座；GY-521 蓝紫色小板与 QFN 芯片），ADC 改为紫色 ADS1115 模块加 0.96 寸 OLED，执行器为金属小台灯、4010 风扇和轻触开关，激励台灯改为金属台灯并以光锥表现光照，信号沿杜邦线以细小光点流动，选中状态用细描边；电脑原理实验室把内存改成四根 DIMM，并加入塔式散热器、VRM 和双风扇显卡；说明面板改为更薄的边框。CPU 顶盖由大号「CU」改为镭雕风格的「KIDSLAB VN-8 / 4 CORE」与二维码小方块，并保留教学用的「控制单元」字样；主板上的总线丝印改小、改细。

## 摆渡奇遇

[摆渡奇遇](courseware/ferry-tales/) 可以点击 3D 角色或面板上的乘客按钮让角色上船，再点「开船」过河。停靠岸边可上船的角色会显示光圈，航行时锁定操作。界面记录航行次数和最短航程，支持撤销和重来；把不能单独相处的乘客留在一岸时，会播放小剧场并自动倒回。场景包含带桨木船、水波、芦苇、码头和石头，适配竖屏，提供 5 步引导演示。航行中状态栏和面板会持续显示船上的乘客，竖屏全景镜头会轻轻跟着船走。最短航线在完成本章后解锁。背景音乐保留「港湾圆舞」。
