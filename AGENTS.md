# AGENTS.md — KidsLab

给编码代理的仓库合同。本项目是纯静态的 K12 互动课件平台，无后端、无框架运行时，由 GitHub Pages 与 Cloudflare Pages 双渠道托管。

文件名必须是 `AGENTS.md`（不是 `AGENT.md`）。改课件前先读本文件和 `docs/courseware-plan/status.md`。

## 常用命令

```bash
npm ci            # 安装依赖(esbuild、three)
npm run build     # 构建:校验 course.json + 压缩 js/css → courseware/ + 生成 index.json
npm run test:unit # 知识断言格式与覆盖门禁
npm run preview   # 本地预览 http://localhost:8080
npm run test:e2e  # Playwright smoke:主站交互 + 全课件桌面/手机加载验收
npm run vendor    # 更新 three.js 到 src/welcome/vendor/
npm run icons     # logo.svg 变更后重新生成 PWA 图标(assets/icons/)
```

没有 lint;改动后必须运行 `npm run build` 与 `npm run test:e2e` 并确保通过(退出码 0)。`npm run test:e2e` 是提交前必须在本地跑过的强制自检项,不在 GitHub Actions 中运行(见下方「部署」)。课件改动提交前,还必须逐项过一遍下方「提交前自检清单」。

## 目录结构与所有权

```
index.html          # 主站入口
manifest.webmanifest # PWA manifest(fullscreen 壳 + 图标)
sw.js               # ⛔ Service Worker 构建产物 —— 由 build 从 scripts/sw.js 生成,不要手改
assets/             # 主站 css/js/字体/logo(手写,非构建产物;icons/ 由 npm run icons 生成)
src/<id>/           # ✏️ 课件源码 —— 在这里开发
  course.json       #    元数据(必需,构建时校验)
  index.html        #    课件入口(必需)
  *.css / *.js      #    课件资源
courseware/         # ⛔ 构建产物(minify) + index.json —— 不要手改,由 build 生成
docs/courseware-plan/status.md # 计划状态清单:已完成/未实现/待对齐
scripts/build.mjs   # 构建/校验逻辑(分类、学段白名单在此;末尾生成 index.html 指纹与 sw.js)
scripts/sw.js       # Service Worker 源码模板(缓存策略在此)
scripts/icons.mjs   # PWA 图标生成:logo.svg 变更后运行 npm run icons 并提交 assets/icons/
scripts/serve.mjs   # 预览服务器
scripts/sdk/core.js # 平台 SDK:偏好、声明式 i18n、analytics 兼容入口
scripts/track.js    # 埋点脚本源码,构建时内联注入课件(见 docs/analytics.md)
scripts/report.mjs  # 行为分析终端报表: npm run report
tests/e2e/          # Playwright smoke:主站筛选与全部清单课件 + PWA/离线验收
playwright.config.js # 桌面 1280×800 + 手机 375×667 两档配置
cloudflare/analytics/  # 埋点接收 Worker(push 时经 deploy-analytics.yml 自动部署)
.github/workflows/deploy.yml  # push main → 自动构建发布 GitHub Pages + Cloudflare Pages
.github/workflows/deploy-analytics.yml  # cloudflare/analytics 变更 → 自动部署 Worker
```

**关键规则:改课件只改 `src/`,然后 `npm run build` 重新生成 `courseware/`,两者一起提交。改主站 assets 或 scripts/sw.js 后同样要重新 build(index.html 指纹与 sw.js 会更新),产物一起提交。**

## PWA 与离线缓存

主站是可安装 PWA(`manifest.webmanifest`,`display: fullscreen`)。缓存分层见 `scripts/sw.js` 模板注释:

- **主站壳**(index.html + assets + 课件清单)按预缓存内容整体 hash 版本化预缓存,发版自动换代清理
- **课件** network-first + cache-on-visit(`kidslab-courseware` 运行时缓存):在线永远最新(发版不"粘死"),玩过的课件断网可重玩;主站卡片据 Cache API 显示「可离线」角标
- **更新保守**:不 `skipWaiting`,新 SW 等所有页面关闭后接管,避免孩子玩到一半被刷新
- SW 只拦截同源 GET;analytics 上报离线时自然丢弃(尽力而为语义,无离线队列)
- 触控:主站 CSS 与注入式 SDK 均设 `touch-action: manipulation`,消除双击缩放手势仲裁延迟;课件内 `touch-action: none` 的拖拽画布不受影响
- 本地离线验证:`npm run preview` 访问主站与某课件后停掉服务器,重开页面应能从缓存加载;e2e 由 `tests/e2e/pwa.spec.js` 覆盖

## 添加新课件

1. 从模板起步:把 `docs/courseware-template/` 整目录复制到 `src/<courseware-id>/`(含 3D 场景、参数面板、BGM、vendor),删掉其中的 README。以后所有新课件都做观测/调试/实验,不做考试型。用法见 `docs/courseware-template/README.md`
2. 编写 `index.html` + 样式脚本
3. 添加 `course.json`(schema 见下)与 `facts.md`(格式见下),运行 `npm run build` 校验

`course.json` 字段(由 `scripts/build.mjs` 强校验):

| 字段 | 要求 |
|---|---|
| `id` | 必须与目录名一致 |
| `title` / `description` | 必须是 `{ "zh": "...", "en": "..." }` 双语对 |
| `category` | `featured` `math` `physics` `chemistry` `programming` `science` `logic` 之一 |
| `levels` | `primary` `junior` `senior` 的非空子集 |
| `grades` | 可选,`g1`–`g12` 的数组,年级筛选与搜索用 |
| `tags` | 数组,必须使用 `src/taxonomy.json` 里的 canonical 标签(中文键);英文与同义词通过词表 aliases 自动展开为搜索关键词 |
| `icon` | 必填,emoji |
| `order` | 可选,数字小的在前 |
| `pinned` | 可选,全站唯一,已被 `welcome` 占用 |
| `badge` | 可选,`"new"` 显示新品角标 |

### 知识断言

每个新课件必须有 `src/<id>/facts.md`。它是审核知识正确性的靶子，不会复制到运行时 `courseware/` 产物。格式固定为:

```markdown
# <id> 知识断言

## 适用范围
- 覆盖范围与明确不覆盖的情况

## 知识断言
- [F1] 一条可独立核对、且课件实际教授或依赖的事实/公式/规则。[S1]

## 来源
- [S1] 权威来源名称、章节或页码；官方链接（如有）
```

- 每条断言必须引用至少一个已定义的 `[S编号]`;有争议的表述要给精确章节或页码
- 公式要写单位、变量范围和适用条件;不要把近似值写成精确相等
- 不列课件没有教授或依赖的背景知识,不以 AI 生成内容代替人工核对来源
- `scripts/facts-legacy.json` 是存量债务清单:修改存量课件的知识内容时,必须补 `facts.md` 并移出该清单
- 构建会拒绝既无 `facts.md`、也未登记为存量债务的课件;已有断言的课件不能继续留在债务清单

## 计划清单维护规约

`docs/courseware-plan/status.md` 是当前计划进度的单一入口,负责区分已完成、未实现和已上线但未对齐规划 ID 的课件。

开始开发前:

- 先阅读 `docs/courseware-plan/status.md` 和对应学科清单 `docs/courseware-plan/<subject>.md`
- 选择未实现项时,以 `status.md` 的未勾选条目为准
- 如果发现源码已存在但规划 ID 不一致,不要直接勾选;先放入或更新 `status.md` 的"待对齐"说明

完成一个计划项后,同一轮必须同步:

- 将 `status.md` 中对应条目从未实现移动到已完成,并更新汇总计数
- 如新增或下线课件,同步更新 `README.md` 的内置课件列表
- 如课程 ID、玩法、优先级或替代关系变了,同步更新对应 `docs/courseware-plan/<subject>.md`
- 运行 `npm run build`,并提交 `src/` 与重新生成的 `courseware/`

验收矩阵硬性规定:

1. 每个一级功能至少有一条 Happy Path E2E
2. 每个高风险功能至少覆盖一条失败路径
3. 每个涉及权限的功能至少验证两种角色
4. 每个会修改系统状态的操作至少验证一次失败后的恢复或回滚
5. 每次新增一级业务功能,必须同步新增对应 E2E 并更新 `docs/courseware-plan/status.md` 的验收矩阵

当前 smoke 层由 `tests/e2e/smoke.spec.js` 覆盖主站搜索/分类筛选、知识星图、课件卡片状态和分数披萨店近似换算，并由 `tests/e2e/all-courseware.spec.js` 遍历 `courseware/index.json` 全部 111 个课件，在桌面与手机视口检查页面 200、无控制台错误/pageerror/资源失败、关键容器可见和标题正确。玩法逻辑、知识正确性、拖拽手感、视觉质量与纵向首屏布局仍需人工验收，不能写成已由 E2E 验证。

## 课件编写约定

- **完全独立**:每个课件自带全部资源,只用相对路径,不引用其他课件或主站 assets
- **无构建依赖**:源码即浏览器可运行的原生 HTML/CSS/JS(ES Module 可用);第三方库以本地 vendor 文件引入(参考 `src/magic-cube/vendor/`),不用 CDN
- **中英双语**:界面文案提供 zh/en,使用 `window.cool.bindI18n()` 与 `window.cool.preferences` 同步语言偏好
- **主题适配**:使用 `window.cool.preferences` 切换深浅主题;主站配色变量见 `assets/css/app.css`
- **面向 K12**:交互直观、文案友好,适合小学到高中学生;质量底线见下方「质量规约」
- **观测实验,禁止考试型**:新课件必须是观测 / 调试 / 实验。孩子调参数、看 3D 变化、读仪器。禁止选择题、填空通关、开局预测再评分、把知识点做成试卷。对错反馈只服务实验(接线错了、超量程),不是考卷
- **布局**:全屏 Three.js 场景 + 右侧可展开收拢的参数面板(手机改为底部抽屉)。对齐 `src/magic-cube/`、`src/huarong-dao/` 与 `docs/courseware-template/`
- **3D 必做**:场景必须 three.js,精细模型(灯光、阴影、Standard/Physical 材质),禁止默认灰盒;WebGL 失败要有 `#nogl`
- **BGM 必做**:本地可循环背景音乐 + 独立音乐/音效开关;首次用户手势后才播放
- **BGM 多样化**:优先使用共享曲库 `assets/audio/bgm/` 的 10 首原创主题,在 `scripts/bgm/catalog.json` 的 `courses` 中按学科与场景指定主题,避免千篇一律;默认由 SDK `window.cool.bgm` 托管,自带播放器的课件登记到 `nativePlayer`;详见根目录 `README.md`「多样化共享 BGM 曲库」与 `docs/sdk.md`
- **引导演示**:有一定难度的精致 3D 课件必须内置完整演示,分步用「这是什么 / 怎么玩」标签引导(`#demoBtn` + `#demoCard`);软件 WebGL 下的降级做法见 `README.md`「复杂 3D 课件引导演示与 WebGL 性能规约」
- **每轮即提交**:每完成一轮迭代或单个课件翻新,立即完成构建、单测与 E2E 自检,提交并推送到 `origin/main`,不积压未提交或未推送的改动
- **逻辑必须可单测**:玩法抽成无 DOM 的 `*-model.js`,在 `tests/unit/<id>.test.mjs` 覆盖恒等式、边界、非法拒绝、失败恢复
- **进度与行为埋点**:`window.cool?.stage('level2')` 始终把课件记为“玩过”;在最终通关边界调用 `window.cool?.complete?.()`,可无限复玩的课件则在首个完整成功闭环调用;`window.cool?.track('flip')` 仅在配置 analytics 时上报核心动作。给"孩子做了什么"起名而非"点了哪个按钮",每课件 5~10 个即可,详见 `docs/sdk.md` 与 `docs/analytics.md`

## 初高中实验课壳（强制）

参考实现：`src/magic-cube/`、`src/huarong-dao/`、`src/mass-conservation-lab/`。新课不要发明第三种壳。

1. **观测调试，禁止考试型。** 孩子打开就能拧旋钮、倒液体、拖视角。不要用预测题、选择题或「答对才能继续」锁住仪器。规律由现场、读数和对照表自己长出来。
2. **界面：全屏 3D + 右侧可收拢面板。** 底层铺满 canvas；顶栏返回/静音/主题/语言；左上 HUD 读数；中间一句 coach；右侧 `panel` 可展开/收拢（手机改底部抽屉）。禁止三栏说明书把舞台挤没。
3. **必须用本地 three.js。** 复制 `src/welcome/vendor/three.module.min.js`、`src/magic-cube/vendor/RoomEnvironment.js`（及需要的 `RoundedBoxGeometry.js`）到本课件 `vendor/`。`importmap` 映射 `"three"`。标配：ACES、软阴影、`MeshStandardMaterial` / `MeshPhysicalMaterial`、环境反射。禁止 CDN。
4. **仪器必须像真的。** 天平要有不锈钢秤盘，被称的烧杯/砝码必须放在盘上，正面 LCD 写质量和单位；不要做成旁边一个闹钟盒子。孩子 1 秒内要认出「这是什么仪器」。
5. **Canvas 必须真的全屏。** `<canvas>` 是 replaced element，只写 `position:fixed; inset:0` 会卡在默认 **300×150**，场景等于没画。必须同时 `width:100%; height:100%; z-index:1`，并用 `innerWidth/innerHeight` 调用 `renderer.setSize`；resize 要记住上次宽高，避免 ResizeObserver 死循环把按钮点不了。
6. **BGM + 音效。** 本地音频，首次用户手势后播放循环 BGM；一个静音键关掉全部声音并写入 `localStorage`。Web Audio 失败时静默降级。

## 质量规约(每个课件必须达标)

用户是孩子。验收标准只有一条:孩子打开就想玩、30 秒内上手,玩的过程中不被粗糙的细节劝退。

1. **场景要有真实感,拒绝粗糙**
   - 场景/模型不能停留在"能看出是什么",要让孩子觉得可信、想伸手摸。动手前先想想真实物体长什么样:披萨要像披萨,桥要像桥,天平要像天平
   - three.js 场景标配:环境光+方向光、阴影、`antialias: true`、`MeshStandardMaterial`(不用 Basic 材质糊弄);比例、圆角、细节装饰都要打磨
   - 打开课件必须立刻看见可玩的 3D 舞台,不能是空白画布或 300×150 小块
   - 2D/Canvas 场景:用渐变、投影、动效点缀,禁止"默认灰盒子+黑描边"的程序员美术

2. **文案说人话，而且要克制**
   - 按目标学段写:小学低年级用短句+图标+演示动画,零阅读门槛;不堆术语,不写"请配置参数以初始化仿真"这类话
   - 术语必须出现时,先用孩子的语言解释一遍(如"pH 就是水的'脾气值'"),术语最后才轻轻出现
   - zh/en 两套文案都要用"这个年龄的孩子能看懂吗"过一遍
   - 好课件的第一印象是想伸手玩,不是先看说明书;文字密度过大就是失败

3. **零逻辑错误**
   - 知识本身必须正确:公式、单位、方向、比例、因果关系,拿不准就查证,宁可删功能不可教错
   - 游戏逻辑自洽:计分、胜负判定、状态流转逐一走查;边界值(0、负数、最大值、连点、中途重开)都要试
   - 任何操作序列都不能把课件玩"死"(卡住、NaN、无法继续),控制台零报错

4. **文字清晰可读（儿童优先，不可妥协）**
   - **默认正文、题干、线索、操作提示、表单标签 ≥ 16px**；紧凑的辅助说明 ≥ 14px。12–13px 仅可用于纯装饰性微标签，绝不能承载玩法说明、答案、按钮文案或关键信息
   - 按钮、关键数值、可点击文字 ≥ 16px，交互命中区 ≥ 44×44px；不要靠缩小字号、`transform: scale()` 或 `zoom` 去塞进布局
   - 375px 手机下空间不够时，优先换行、分步、折叠或横向滚动；**不得把核心文字降到 14px 以下**
   - 正文行高建议 ≥ 1.45，短提示也要有足够的上下留白；以孩子正常坐姿、非放大浏览为基准检查，不让孩子眯眼找字
   - 文字与背景对比度 ≥ 4.5:1,深浅两套主题分别检查;文字别压在花哨背景上,必要时加底衬
   - 关键信息不能只靠颜色区分(照顾色弱),配合图标/文字/形状

5. **布局合理,少滚动,舞台优先**
   - 核心玩法区+控制区一屏放下,不出现纵向滚动条;桌面 1280×800 和手机竖屏 375×667 两档都要验证
   - 用 flex/grid 自适应,不写死高度;信息多时用标签页/折叠/分步,不靠滚动堆叠
   - 首屏必须看见能玩的东西;说明文字默认收进轻提示或交互后揭示,别把玩法区挤成说明书附录

6. **拖拽必须平滑友好**
   - 用 Pointer Events + `setPointerCapture`,拖拽全程跟手:不跳变、不丢失、快速甩动不脱手
   - 可拖元素命中区 ≥ 40×40px;拖起有抬起/阴影/高亮反馈,松手有吸附或回弹动画,不生硬瞬移
   - 拖到有效落点时高亮提示"可以放这里";放错可撤销或自动归位,不惩罚手滑

7. **先玩后说,提示克制**
   - 同时可见的说明最多 1 句动作邀请(十几个字就够),禁止把「任务说明 + 状态复述 + 规则卡 + 知识点 + 公式」叠在首屏
   - 规则、原理、公式、图例默认收起;靠第一次操作、第一次对/错、轻提示按钮、或卡住约 30 秒再出现
   - 知识点是玩出来的奖励,不是进门考卷;禁止在开局文案里写出答案或完整公式
   - 首次进入不弹长篇教程;引导可跳过、随进度自动消失、不遮挡玩法区
   - 每步关键操作有即时反馈(动画/音效/文案);提示是"递台阶"不是"报答案":先提醒看哪里,再给方向,最后才演示

8. **交互音效有语义,默认可控,必须有 BGM**
   - 每个课件必须有本地可循环背景音乐,足够吸引孩子但不要盖过音效;音乐开关与音效开关分开,均可持久化
   - 核心玩法必须有交互音效;按玩法中实际存在的状态,至少覆盖直接操作确认(如拿起、落位、切换、发射)、正确/成功、错误/无效操作、关卡或完整闭环通关。普通导航按钮不要求逐个发声,不要为了凑数量制造噪音
   - 同一类声音要表达稳定语义:成功与失败能听出区别,通关反馈明显但不过长;音效不能是唯一反馈,必须同时有动画、文字、图标或形状变化
   - 每个有声音的课件必须提供用户可见的静音开关,命中区 ≥44×44px,并提供随语言变化的 `aria-label` 与正确的 `aria-pressed`;静音后要同时阻止后续一次性音效和循环/环境音,建议用 `localStorage` 持久化偏好
   - 不得在首次用户手势前自动播放。`AudioContext` 创建或 `resume()` 失败、浏览器不支持音频时要静默降级,不能影响玩法或产生控制台错误;音频资源必须本地存放,不得依赖 CDN
   - 拖拽只在拾起、进入有效落点、吸附成功、错误回弹等状态边界发声,禁止每个 `pointermove` 创建音源;碰撞和连续仿真必须做进入边界判定或节流/冷却,禁止在 `requestAnimationFrame` 或物理帧里持续堆叠音源
   - 用 `GainNode` 和短包络控制响度、消除爆音,避免多个音效叠加削波;循环或环境音在静音、页面隐藏、离开课件时应停止或将增益降为零

## 提交前自检清单

改完课件,逐项确认后再提交;有一项不过就回去修,不要跳过。

- [ ] `npm run build` 通过(退出码 0),`src/` 与 `courseware/` 一起提交
- [ ] `npm run test:e2e` 在本地通过(退出码 0),新增课件已自动纳入桌面/手机 smoke;这是提交前强制自检项,GitHub Actions 不再运行它
- [ ] 以目标学段孩子的身份完整玩一遍:打开就想玩,30 秒内上手,全程无需说明书
- [ ] 首屏不是说明书:规则/公式/知识点需交互或轻提示才出现,开局文案不报答案
- [ ] 场景经得起看:光影/材质/比例不粗糙,无默认灰盒、无穿模、无明显违和;3D 画布铺满舞台,仪器一眼能认,被测物在正确位置(如烧杯在秤盘上)
- [ ] 初高中实验课是观测台不是考卷:全屏 3D + 可收拢面板,没有答题锁仪器;有 BGM 与静音键
- [ ] 文案全部说人话,zh/en 双语齐全,切换语言即时生效且无漏翻
- [ ] `facts.md` 仅包含课件实际教授/依赖的知识,每条断言已按所引权威来源人工核对
- [ ] 知识点、公式、单位、方向零错误
- [ ] 边界情况玩不死:0/负数/最大值/连点/中途重开都正常,控制台零报错
- [ ] 儿童字号达标：正文/题干/线索/操作提示 ≥16px，辅助说明 ≥14px，按钮与关键数值 ≥16px；375px 下核心文字不缩小
- [ ] 1280×800 与 375×667 下核心区域一屏放下,无纵向滚动条
- [ ] 拖拽跟手平滑:指针捕获、有反馈、有吸附/归位,触屏可用(`touch-action: none`)
- [ ] 首次引导 + 操作反馈 + 卡住轻提示齐备,不遮挡玩法区
- [ ] 有本地 BGM(可循环、手势后播放、可单独关闭);核心操作、成功、错误与通关(按玩法实际状态)有语义明确的音效;静音开关可见可访问且能关闭全部声音,连续拖拽/物理循环不会高频堆叠音源,音频失败时可静默降级
- [ ] 形态是观测/调试/实验,不是考试卷;左侧 3D 场景 + 右侧可收拢参数面板
- [ ] 玩法模型有单测:恒等式、边界、非法输入拒绝、失败后可恢复
- [ ] 深浅主题切换即时生效(含 Canvas/three.js 重绘),无硬编码颜色
- [ ] 若完成或新增计划项,已同步更新 `docs/courseware-plan/status.md`、必要的学科规划文档和 README

## 部署

push 到 `main` 自动触发 workflow:`npm ci` → `npm run test:unit` → `npm run build`(快速门禁,仅校验构建是否通过)→ 按仓库变量重新生成发布产物 → 组装同一份 `_site`(index.html + manifest.webmanifest + sw.js + assets + courseware)→ 分别发布 GitHub Pages 与 Cloudflare Pages。`npm run test:e2e`(Playwright 桌面+手机 smoke)不再在 GitHub Actions 中运行,改为提交前必须在本地跑过的强制自检项,不阻塞/参与发布流程;详见上方「常用命令」与「提交前自检清单」。Cloudflare Pages 项目名固定为 `kidslab-app`（`kidslab` 已被他人占用），自定义入口为 `https://kidslab.talkincode.net/`；首次启用需在 Cloudflare 创建 Pages 项目，Production branch 设为 `main`，配置 `CLOUDFLARE_PAGES_API_TOKEN`（需 Account → Cloudflare Pages → Edit；不要复用仅有 Worker 权限的 analytics token；多账号时同时配置 `CLOUDFLARE_ACCOUNT_ID`），在 Pages 项目 Custom domains 绑定 `kidslab.talkincode.net`，并确认 DNS 记录 `kidslab CNAME kidslab-app.pages.dev` 已生效。国内可达性必须依据多地区/多运营商实测记录更新 README，实测通过前不得承诺“国内稳定访问”。无需手动操作。

## 注意事项

- `.min.js` / `.min.css` 文件构建时跳过压缩,直接复制
- `.DS_Store` 会被构建忽略,但不要提交(已在 `.gitignore`)
- 提交信息用中文或英文均可,保持简洁
