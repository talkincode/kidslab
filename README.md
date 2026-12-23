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

## 📁 项目结构

```
kidslab/
├── index.html              # 主站入口
├── manifest.webmanifest    # PWA manifest(全屏壳 + 图标)
├── sw.js                   # Service Worker(构建产物,由 build 生成,勿手改)
├── assets/                 # 主站样式/脚本/字体/logo/PWA 图标
├── src/                    # 课件源码(开发目录)
│   └── <courseware-id>/
│       ├── course.json     # 课件元数据(必需)
│       ├── index.html      # 课件入口(必需)
│       └── *.css / *.js    # 课件资源
├── courseware/             # 构建产物(minify 后) + index.json 清单
├── scripts/
│   ├── build.mjs           # 构建:校验 + 压缩 + 生成清单与 sw.js
│   ├── sw.js               # Service Worker 源码模板
│   ├── icons.mjs           # PWA 图标生成(logo 变更后 npm run icons)
│   └── serve.mjs           # 本地预览服务器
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

5. 提交前在本地跑一遍 `npm run test:e2e` 作为强制自检,再提交推送;workflow 自动重新构建并发布(不再运行 e2e)。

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

| 课件 | 分类 | 学段 |
|---|---|---|
| 🚀 欢迎来到KidsLab · 从一盏灯到宇宙(Three.js) | 精选·置顶 | 全部 |
| 🍕 分数披萨店 | 数学 | 小学 |
| ✨ 数字萤火虫 | 数学 | 小学 |
| 🚇 百数地铁 | 数学 | 小学 |
| 🕰️ 时钟小镇 | 数学 | 小学 |
| 🥞 煎饼老板 | 数学 | 小学 |
| ⛳ 角度高尔夫 | 数学 | 小学 |
| 🎨 墨迹怪物 | 数学 | 小学 |
| 🎵 分数节拍屋 | 数学 | 小学 |
| 📊 数据演播室 | 数学 | 小学 |
| 🔺 三角形实验室 | 数学 | 小学 |
| 👽 外星农场 | 数学 | 小学 |
| 🎪 平衡马戏团 | 数学 | 小学 |
| 💎 因数水晶洞 | 数学 | 小学 |
| 🧪 魔药比例坊 | 数学 | 小学 |
| 🎈 上下世界 | 数学 | 小学 |
| 🕵️ 折扣侦探 | 数学 | 小学 |
| 🚁 无人机邮局 | 数学 | 小学 |
| 🎠 游园会真相 | 数学 | 小学 |
| 🏮 灯笼街 | 数学 | 小学 |
| ✂️ 图形裁缝铺 | 数学 | 小学 |
| ⚙️ 进位工厂 | 数学 | 小学 |
| 🍎 果园订单 | 数学 | 小学 |
| 👕 搭配衣橱 | 数学 | 小学 |
| 🪙 找零售货机 | 数学 | 小学 |
| 🏗️ 格子大厦 | 数学 | 小学 |
| 🐹 仓鼠围栏 | 数学 | 小学 |
| 🔭 数字宇宙(Three.js) | 数学 | 小学·初中 |
| 🎡 滚轮乐园 | 数学 | 小学·初中 |
| 🔦 立体影子剧场(Three.js) | 数学 | 小学 |
| 📷 方块摄影棚(Three.js) | 数学 | 小学 |
| 🐠 体积水族馆(Three.js) | 数学 | 小学·初中 |
| 🍦 冰淇淋几何(Three.js) | 数学 | 小学·初中 |
| 📈 函数变形记(Three.js) | 数学 | 初高中 |
| 📐 平方根建筑师 | 数学 | 初中·高中 |
| 📊 抽样统计实验室(Three.js) | 数学 | 高中·十至十二年级 |
| 🟢 单摆实验室 | 物理 | 初高中 |
| 🔬 光学实验室(Three.js) | 物理 | 初中·高中 |
| ⚖️ 密度侦探实验室 | 物理 | 初中·八年级 |
| 🎬 运动追踪实验室 | 物理 | 初中·八年级 / 高中·十年级 |
| 🎯 抛体运动实验室(Three.js) | 物理 | 高中·十年级 |
| ⚡ 欧姆定律实验室(Three.js) | 物理 | 初中·九年级 / 高中·十一年级 |
| ⚗️ 质量守恒实验室 | 化学 | 初中·九年级 |
| 🛰️ 圆周与卫星实验室(Three.js) | 物理 | 高中·十一年级 |
| 🧲 电磁感应实验室(Three.js) | 物理 | 高中·十一年级 |
| 🫧 压强与浮力实验室(Three.js) | 物理 | 初中·八年级 |
| 🧪 酸碱魔法水 | 化学 | 初高中 |
| ⚛️ 有机分子工坊(Three.js) | 化学 | 高中·十/十二年级 |
| 🐢 海龟画室 | 编程 | 小学·初中 |
| 🍳 机器人早餐 | 编程 | 小学 |
| 🥁 循环乐队 | 编程 | 小学 |
| 🦁 如果动物园 | 编程 | 小学 |
| 🏥 虫虫医院 | 编程 | 小学 |
| 🫙 巫师的罐子 | 编程 | 小学 |
| 👻 惊喜鬼屋 | 编程 | 小学 |
| 🧁 函数厨房 | 编程 | 小学 |
| 🗼 二进制灯塔 | 编程 | 小学 |
| 🖼️ 像素邮局 | 编程 | 小学 |
| 🐧 排序运动会 | 编程 | 小学·初中 |
| 🤖 扫地机器人研究所 | 编程 | 小学 |
| 🔐 密码社 | 编程 | 小学 |
| 🐶 机器宠物学校 | 编程 | 小学 |
| 📦 数据包骑士 | 编程 | 小学 |
| 🖥️ 电脑原理实验室(Three.js) | 编程 | 小学·初中 |
| 🧠 神经网络游乐场(Three.js) | 编程 | 小学·初中·高中 |
| 🔮 大模型接龙实验室(Three.js) | 编程 | 小学·初中·高中 |
| 📦 神秘盒子 | 科学 | 小学 |
| 🌱 植物透视园(Three.js) | 科学 | 小学 |
| 🌻 植物生长实验室(Three.js) | 科学 | 小学·初中 |
| 🦎 造兽工坊 | 科学 | 小学 |
| 🦋 变形旅馆 | 科学 | 小学 |
| 🪐 太阳系漫游(Three.js) | 科学 | 小学·初中 |
| ☁️ 云朵工厂 | 科学 | 小学 |
| 🪩 分子迪斯科(Three.js) | 科学 | 小学 |
| 🎸 声波乐团(Three.js) | 科学 | 小学 |
| 🌈 彩虹舞台 | 科学 | 小学 |
| ♻️ 垃圾变形记 | 科学 | 小学 |
| 🏝️ 荒岛净水师 | 科学 | 小学 |
| 🎈 空气车库 | 科学 | 小学 |
| 🦖 地层挖掘队 | 科学 | 小学 |
| 🌿 生态小岛 | 科学 | 小学 |
| 🐭 电工鼠实验室 | 科学 | 小学·初中 |
| 🌍 地球调度员(Three.js) | 科学 | 小学·初中 |
| 🌕 月相狼历(Three.js) | 科学 | 小学 |
| ⭐ 星海水手(Three.js) | 科学 | 小学·初中 |
| 🚣 消化道漂流记(Three.js) | 科学 | 小学 |
| 🧬 DNA 复制实验室(Three.js) | 科学 | 高中·十二年级 |
| 🔬 显微细胞实验室(Three.js) | 科学 | 初中·七年级 |
| ⛵ 小小港湾 | 科学 | 小学 |
| 🏗️ 小小金字塔 | 科学 | 小学 |
| 🧊 制冰实验室(Three.js) | 物理 | 小学·初中 |
| 🪀 单摆实验室(Three.js) | 物理 | 初中·高中 |
| 🔭 光学实验室 | 物理 | 初中·高中 |
| 🧪 酸碱魔法水 | 化学 | 初中·高中 |
| 🗼 汉诺塔挑战 | 逻辑 | 全部 |
| 🀄 华容道 · 木关智局（Three.js + ScoreKit） | 逻辑 | 小学·初中·高中 |
| 🔺 金属金字塔魔方(Three.js) | 逻辑 | 全部 |
| 🧩 数独动物园 | 逻辑 | 小学·初中 |
| 🛸 维恩太空港 · 轨道海关（Three.js + ScoreKit） | 逻辑 | 小学 |
| 🎭 七巧板皮影戏 | 逻辑 | 小学 |
| ⛵ 摆渡奇遇 | 逻辑 | 小学 |
| 🏝️ 真话岛 | 逻辑 | 小学 |
| 📄 折纸打孔妙妙屋 | 逻辑 | 小学 |
| 🔦 激光镜屋 | 逻辑 | 小学 |
| ⛸️ 七桥滑冰 | 逻辑 | 小学 |
| 🎨 四色王国 | 逻辑 | 小学 |
| ⚖️ 海盗验金室 | 逻辑 | 小学·初中 |
| 🎈 打赌派对 | 逻辑 | 小学·初中 |
| 🕵️ 侦探线索板 | 逻辑 | 小学·初中 |
| 🦊 狐狸的石子 | 逻辑 | 小学·初中 |

> 新课件请从 [`docs/courseware-template/`](docs/courseware-template/) 双语/主题模板起步;课件规划清单见 [`docs/courseware-plan/`](docs/courseware-plan/)。

## 🧭 计划状态与验收

- 学段战略已选定 **方案 B（差异化）**：记录在 [`docs/courseware-plan/README.md`](docs/courseware-plan/README.md)；初中物理产品语言与试点路径见 [`docs/courseware-plan/junior-physics.md`](docs/courseware-plan/junior-physics.md)。
- 小学课件计划的已完成/未实现状态集中维护在 [`docs/courseware-plan/status.md`](docs/courseware-plan/status.md)。
- 每次完成规划课件后,必须同步更新状态清单、必要的学科规划文档和本 README 的内置课件列表;Agent 规约见 [`AGENTS.md`](AGENTS.md)。
- 当前最低自动校验是 `npm run build`;更完整的交互验收缺口记录在状态清单的验收矩阵中。

## License

双许可结构：

- **代码**（构建脚本、主站框架、课件程序逻辑）：[MIT](LICENSE)
- **课件内容**（教学设计、文案、图形等创作素材）：[CC BY 4.0](LICENSE-CONTENT.md) — 自由使用与传播，惟须署名

> Code is [MIT](LICENSE) licensed. Courseware content (lesson designs, copy, artwork) is licensed under [CC BY 4.0](LICENSE-CONTENT.md) — free to use and share with attribution.
