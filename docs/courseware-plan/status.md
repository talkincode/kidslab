# KidsLab 计划状态清单

最后核验：2026-09-16

事实来源：`src/*/course.json`、`docs/courseware-plan/*.md`、`README.md`、`AGENTS.md`。本文件负责回答“哪些已完成、哪些未实现、后续 Agent 完成计划后要更新哪里”。

## 项目概述

KidsLab 是纯静态 K12 互动课件平台。主站从 `courseware/index.json` 读取课件清单，提供学段、年级、分类、搜索、双语、主题和强调色过滤；每个课件在 `src/<id>/` 下独立开发，再由 `npm run build` 生成 `courseware/<id>/`。

```text
src/<id>/course.json + html/css/js
          |
          v
scripts/build.mjs 校验、压缩、生成 manifest
          |
          v
courseware/<id>/ + courseware/index.json
          |
          v
index.html + assets/js/app.js 静态展示
```

## 项目画像（目标状态）

KidsLab 应该是一组孩子打开就想玩的交互课件，而不是题库或文档站。每个课件都要把知识点做进玩法机制里，30 秒内能上手，并在移动端、桌面端、深浅主题和中英双语下保持可用。

当“快速上新”和“儿童可玩质量”冲突时，优先保证知识正确、交互不卡死、文字可读和核心玩法闭环；宁可少做一个功能，也不要上线一个会教错或无法完成的课件。

## 当前能力清单

- 主站课程浏览：`index.html`、`assets/js/app.js` 支持学段、年级、分类、搜索、双语、主题、强调色与置顶课件。
- 静态构建发布：`scripts/build.mjs` 校验 `course.json`、压缩资源、生成 `courseware/index.json`；`Deploy site` workflow 在 `main` 推送后构建，并同步发布到 GitHub Pages 与 Cloudflare Pages（<https://kidslab.talkincode.net/>）。
- 课件源码库：当前 `src/` 下有 111 个课件目录，其中小学规划内按 ID 直接完成 82 个，初高中两轮规划内已上线 16 个。
- 小学课件规划：`docs/courseware-plan/` 覆盖数学、编程、逻辑、科学 82 个小学目标课件（`pattern-caterpillar`、`magnet-hockey` 已于 2026-12 作为过时粗糙课件下线并移出规划）。
- 学段战略（方案 B）：初高中入口保持可见，产品语言与小学游戏叙事分开；决策记录在 [`README.md`](./README.md)，初中物理试点路径见 [`junior-physics.md`](./junior-physics.md)。
- 课件模板：`docs/courseware-template/` 提供双语、主题、静态独立课件起点。
- Three.js 3D 化（2026-12-31 实查）：111 个课件中 111 个为 Three.js 3D（物理 10/10、化学 3/3、科学 24/24、逻辑 17/17、数学 35/35、编程 21/21、精选 1/1），全站 111/111 都是 3D；Three.js 及附加模块全部放在各课件本地 `vendor/`，零 CDN。
- 引导演示（2026-12-31 实查）：77 个 3D 课件内置 `#demoCard` 分步演示卡，用「这是什么 / 怎么玩」标签引导；有难度的精致 3D 课件翻新时应补齐。
- 共享 BGM（2026-12-24 实查）：`assets/audio/bgm/` 10 首原创无缝循环 OGG，由 `scripts/bgm/catalog.json` 分配；90 个课件由 SDK `window.cool.bgm` 托管，18 个课件自管播放器播放共享主题，`welcome`、`huarong-dao`、`venn-port` 保留专属配乐。
- 知识断言（2026-12-24 实查）：109 个课件有 `facts.md`，`scripts/facts-legacy.json` 存量债务剩 2 个（`magic-cube`、`welcome`）。
- 自动化测试（2026-12-24 实查）：`npm run test:unit` 604 项全部通过；`tests/e2e/` 有 98 个 Playwright spec 文件，桌面与手机两档，在本地提交前运行。
- 交互音效：当前游戏课件含语义交互音效与静音控制（含新建 `cpu-lab` 与 `mini-pyramid`）；`huarong-dao` 与 `venn-port` 使用 ScoreKit 循环配乐和通关短曲；存量改进优先级见 `docs/courseware-audio-audit.md`。
- 行为分析：`docs/analytics.md`、`scripts/track.js`、`cloudflare/analytics/` 提供可选埋点链路。

## 非目标（铁律）

- 不把 KidsLab 改成需要后端登录、数据库或服务端渲染的系统。
- 不让课件依赖其他课件目录、主站运行时或 CDN；课件必须能作为独立静态目录工作。
- 不手工修改 `courseware/` 作为源码；任何课件变更都应先改 `src/`，再运行构建生成产物。
- 不用“已经写了代码”替代完成判定；只有源码、构建产物、构建校验和本清单同步完成，才可勾选。
- 不因为实现了相似主题就自动勾选规划项；如果 `id` 或目标玩法不一致，先放入“待对齐”。

## 状态维护规约

状态含义：

- `[x]` 已完成：`src/<id>/course.json` 存在且通过构建校验，`courseware/<id>/` 已重新生成，必要时 README 内置课件列表已同步。
- `[ ]` 未实现：规划中有该 `id`，但 `src/<id>/course.json` 不存在。
- `待对齐`：已有可运行课件，但它不在当前小学规划 ID 中，或可能对应某个规划项但命名/目标不一致。

Agent 每次完成计划项后必须同步更新：

1. 勾选本文件对应条目，并更新“汇总”计数。
2. 如新增或下线课程，同步更新 `README.md` 的内置课件列表。
3. 如规划 ID、玩法或优先级发生变化，同步更新对应 `docs/courseware-plan/<subject>.md`。
4. 运行 `npm run build`，将 `src/` 与重新生成的 `courseware/` 一起提交。
5. 如果完成项没有自动化或人工验收证据，在“验收矩阵”里保持 `缺口`，不要把它写成已验证。

## 汇总

小学规划口径：数学 31 个规划项 + 1 个既有课件，编程 14 个规划项 + 1 个既有课件，逻辑 13 个规划项 + 2 个既有课件，科学 21 个规划项 + 1 个既有课件，共 84 个目标课件。

| 学科 | 目标数 | 已完成（按规划 ID） | 未实现 | 备注 |
| --- | ---: | ---: | ---: | --- |
| 数学 | 32 | 32 | 0 | P0 已完成；规划项已全部完成 |
| 编程 | 15 | 15 | 0 | P0 已完成；规划项已全部完成 |
| 逻辑 | 14 | 14 | 0 | P0 已完成；规划项已全部完成；`magic-cube`、`huarong-dao` 为规划外补充；`pattern-caterpillar` 已下线并移出规划 |
| 科学 | 21 | 21 | 0 | `magnet-hockey` 已下线并移出规划；`plant-xray`、`creature-workshop`、`eco-island`、`mini-pyramid` 与 `air-garage` 已按规划 ID 上线；`plant-lab` 仍是规划外养成实验 |
| 合计 | 82 | 82 | 0 | 另有 11 个规划外已上线课件 |

初高中采用独立规划口径，不计入上方小学汇总。第一轮 26 个见 [`secondary-labs.md`](./secondary-labs.md)；第二轮 20 个见 [`secondary-labs-wave2.md`](./secondary-labs-wave2.md)；合计 46 个目标。

小学数学另有探究深度口径，详见 [`primary-math-inquiry.md`](./primary-math-inquiry.md)：定义 A/B/C/D 四类探究模型与 M1–M4 分级，并记录 26 个 `g3-g6` 数学课件的实测等级基线（M1 二十个 / M2 六个 / M3 零个）。该文件只评判「孩子是否自己发现规律」，与上表的上线完成计数是两个正交维度，不改变上表数字。

| 初高中实验规划 | 目标数 | 源码已存在 | 新增待实现 | 备注 |
| --- | ---: | ---: | ---: | --- |
| 第一轮数学 | 4 | 3 | 1 | 函数变形记、平方根、抽样统计已完成；余动态几何 |
| 第一轮物理 | 12 | 8 | 4 | `electric-mouse` 当前分类为 `science`，但纳入初中物理学习路径；`density-detective-lab`、`motion-tracker-lab`、`ohms-law-lab`、`projectile-motion-lab` 已完成 |
| 第一轮化学 | 7 | 2 | 5 | `mass-conservation-lab` 已完成；`ph-lab` 已完成全屏 3D 观测壳，L3 稀释/中和/滴定仍待做 |
| 第一轮生物/科学 | 3 | 2 | 1 | 暂沿用 `science` 分类；`microscope-cell-lab` 已完成 |
| 第一轮小计 | 26 | 15 | 11 | 存量存在不等于已通过新实验合同复核 |
| 第二轮数学 | 6 | 0 | 6 | 一次函数、二次函数、单位圆、相似测高、数列、导数 |
| 第二轮物理 | 5 | 1 | 4 | `circular-orbit-lab` 已上线；余比热容、动量、变压器、光电效应 |
| 第二轮化学 | 4 | 1 | 3 | `organic-builder-lab` 已上线；余原子周期律、反应热、氧化还原账本 |
| 第二轮生物/科学 | 5 | 1 | 4 | `dna-replication-lab` 已上线；余光合、孟德尔、细胞呼吸、生态能量；满 6 个生物课时升 `biology` 分类 |
| 第二轮小计 | 20 | 3 | 17 | 不替换第一轮 ID；已上线三项均为 three.js 3D 课件 |
| 合计 | 46 | 18 | 28 | 两轮独立勾选 |

## 已完成（规划内）

### 数学

勾选表示课件已上线并通过构建校验。后缀 `M1`–`M4` 是探究深度实测等级，`A`/`B`/`C`/`D` 是探究类型，判据与改造批次见 [`primary-math-inquiry.md`](./primary-math-inquiry.md)。**上线完成与探究深度是两个正交维度：勾选不代表探究达标。** `g1-g2` 课件本轮未评级。

- [x] 分数披萨店 `fraction-lab` · M1 · D
- [x] 数字萤火虫 `number-fireflies`（2026-12 升级为全屏 Three.js 3D 夜晚森林：带脸的萤火虫、灯笼目标与地面画圈；保留加法、减法放走、凑十光爆和萤火虫雨；5 步双语引导演示；BGM 改为星空航行；随后精修：萤火虫改为小身体、透明翅膀和会呼吸闪烁的黄绿发光尾部，数字放在侧边小牌上，补月亮、星空、雾、蘑菇、花和石头，凑十用光晕与火花光爆，软件 WebGL 不用后处理泛光）
- [x] 百数地铁 `hundred-metro`（2026-12 升级为全屏 Three.js 3D 百数站台：10×10 编号站牌、蓝色列车与带脸乘客；保留 ±10 快车、±1 慢车、行尾不绕行、最短步数与星级；5 步双语引导演示，退出恢复原状态；BGM 改为星空航行；随后精修：圆润车厢带车灯、车窗、车门和受电弓，逐站平滑行驶并减速到站；橙色横向慢车与青色纵向快车轨道、铺砖站台、彩色已走线路及城市建筑）
- [x] 时钟小镇 `clock-town`
- [x] 进位工厂 `carry-factory` · M1 · D
- [x] 立体影子剧场 `shadow-theater`
- [x] 果园订单 `orchard-orders`（2026-12 升级为全屏 Three.js 3D 苹果园：格子田、行列编号、客人与订单木牌、播种浇水与旋转魔法；保留长方形阵列、质数 23 与拼田订单；5 步双语引导演示，退出恢复原状态；桌面全景整块田与行列编号落在右侧面板左侧，兔子、货摊和订单牌移到田地前侧；手机竖屏全景改为更高更近的机位）
- [x] 搭配衣橱 `combo-closet` · M1 · B
- [x] 找零售货机 `change-vending`（2026-12 升级为全屏 Three.js 3D 街角售货站：玻璃售货机、带面值的商品与价签、带脸顾客；投币、出货和找零硬币滚入托盘；保留三关找零、库存限制与 1 元换 10 个 1 角；错误找零时指示灯变红；5 步双语引导演示，退出恢复原状态；BGM 仍为巧手工坊）
- [x] 方块摄影棚 `voxel-studio` · M1 · B
- [x] 仓鼠围栏 `hamster-fence` · M1 · B（2026-12 升级为全屏 Three.js 3D 草地围栏：木栅栏、金色手柄与带脸仓鼠；保留周长预算、靠墙、L 形和反向省栅栏；失败时栅栏变红；5 步双语引导演示；BGM 改为港湾圆舞；随后精修：补小屋、草堆、花丛、小路和远处篱笆，镜头拉近，围栏边显示随拖动变化的长宽尺寸牌和标尺线，格子加淡序号，柱顶加圆帽，仓鼠会转头和轻跳）
- [x] 数字宇宙 `zoom-ten` · M1 · D
- [x] 体积水族馆 `volume-aquarium` · M1 · A
- [x] 滚轮乐园 `rolling-park` · M3 · A（2026-12 升级为全屏 Three.js 3D 乐园跑道：带脸车轮、颜料线与直径色块、扇形拼成的面积长条；保留滚一圈实测、猜想后才揭示 π、方轮对比和算路程；5 步双语引导演示，退出恢复原状态；BGM 改为晶莹魔药；随后精修：放大车轮并增加轮辐、轮胎纹和颜料滴；颜料线按 1d、2d、3d、+0.14d 分段；标签限制在可视区域内，整理对称乐园前景并适配竖屏）
- [x] 冰淇淋几何 `icecream-geometry` · M3 · B
- [x] 格子大厦 `grid-tower` · M1 · B
- [x] 角度高尔夫 `angle-golf` · M1 · A（2026-12 升级为全屏 Three.js 3D 高尔夫球场：带脸球手、球杆挥动、量角器与实时角度弧、击球轨迹；保留 0° 直推、锐角穿门和三墙反弹；偏大或偏小时给出角度差；5 步双语引导演示，退出恢复原状态；BGM 仍为活力跃动；桌面镜头略向右看，旗杆和球洞离开右侧面板边缘）
- [x] 墨迹怪物 `inkblot-monsters` · M2 · B
- [x] 分数节拍屋 `fraction-beats` · M2 · B
- [x] 煎饼老板 `pancake-boss` · M1 · D
- [x] 数据演播室 `data-studio` · M1 · C
- [x] 三角形实验室 `triangle-lab` · M1 · B
- [x] 外星农场 `alien-farm` · M1 · B
- [x] 平衡马戏团 `balance-circus` · M2 · D（2026-12 升级为全屏 Three.js 3D 马戏棚跷跷板，五步引导演示，BGM 活力跃动）
- [x] 因数水晶洞 `crystal-cave` · M2 · B（2026-12 升级为全屏 Three.js 3D 水晶洞因数树与倍数矿墙，五步引导演示，BGM 晶莹魔药）
- [x] 魔药比例坊 `potion-ratio` · M1 · B
- [x] 上下世界 `updown-world` · M1 · D
- [x] 折扣侦探 `sale-detective` · M1 · B
- [x] 无人机邮局 `drone-post` · M1 · D
- [x] 游园会真相 `carnival-truth` · M2 · C
- [x] 灯笼街 `lantern-lane` · M1 · B
- [x] 图形裁缝铺 `shape-tailor` · M1 · B

### 编程

- [x] 海龟画室 `turtle-studio`
- [x] 机器人早餐 `robot-breakfast`
- [x] 循环乐队 `loop-band`
- [x] 如果动物园 `iffy-zoo`
- [x] 排序运动会 `sort-olympics`
- [x] 虫虫医院 `bug-hospital`
- [x] 巫师的罐子 `wizard-jars`
- [x] 惊喜鬼屋 `haunted-events`
- [x] 函数厨房 `function-kitchen`
- [x] 二进制灯塔 `binary-lighthouse`
- [x] 像素邮局 `pixel-post`
- [x] 扫地机器人研究所 `vacuum-lab`（2026-12 升级为全屏 Three.js 3D 智能客厅激光雷达与路径规划实验台：标准客厅/餐桌迷宫/双房隔断 3 套户型、360° 青色激光雷达扫描光扇与碰撞光点、覆盖热力图与微尘吸入、随机碰撞/沿墙贴边/弓字规律/智能建图 BFS+自动回充 4 种算法、成绩横向对比 + 5 步双语引导演示 + `facts.md` + 单测/E2E）
- [x] 密码社 `cipher-club`
- [x] 机器宠物学校 `robo-pet-school`
- [x] 数据包骑士 `packet-knights`

### 逻辑

- [x] 汉诺塔挑战 `hanoi-tower`
- [x] 数独动物园 `sudoku-zoo`
- [x] 维恩太空港 `venn-port`
- [x] 侦探线索板 `detective-board`
- [x] 狐狸的石子 `fox-stones`（2026-12 翻新为全屏 Three.js 3D 林间石阵博弈台：苔藓古树桩棋台、程序化小狐狸对手、可点击 3D 鹅卵石、必胜石碑与 k+1 分组光环；保留经典/变体/反转/谁先拿/教兔子五种原玩法，新增规律透视·模数实验室与自由规则·双人对战 + 5 步双语引导演示 + `facts.md` + 单测/E2E）
- [x] 七巧板皮影戏 `tangram-theater`（2026-12 升级为全屏 Three.js 3D 皮影戏台：红幕、月亮、灯笼与有厚度的七块木片；保留拖动、每次 45° 旋转、翻面、吸附判定、灯笼提示和桥/狐狸/大雁三幕；5 步双语引导演示，退出恢复原状态；BGM 仍为古阁清韵；剪影改为深色填充加金色描边，浅色和深色主题都更醒目）
- [x] 摆渡奇遇 `ferry-tales`（2026-12 升级为全屏 Three.js 3D 渡河：船帆背面改为自发光奶油色，角色标签缩小并按屏幕横坐标对准角色，故事岸牌子后移以免压住「狼」；2026-12-31 重做操作体验：点 3D 角色或面板按钮上船，醒目开船按钮，动画时锁定输入，撤销和重来，违规小剧场自动倒回；新增有桨木船、水波、芦苇、码头和石头，竖屏优化，5 步引导演示，完成后解锁最短航线；2026-12-31 再修：航行中持续显示船上乘客，竖屏白菜避开桅杆并保留庆典岸路牌，缩短码头避免与船身重叠，横屏载客文字单行且提高禁用开船按钮对比度，竖屏全景镜头轻跟随）
- [x] 真话岛 `truth-island`
- [x] 折纸打孔妙妙屋 `punch-origami`（2026-12 升级为全屏 Three.js 3D 纸艺桌：有厚度的方格纸按折痕真实立起再铺平，旁边是可点击的 4×4 预测格；保留四间预测、镜像判定、纸带展开与 2/4/8/16 孔；5 步双语引导演示，退出恢复原状态；BGM 改为林间微风）
- [x] 激光镜屋 `laser-mirrors`
- [x] 七桥滑冰 `ice-bridges`（已翻新为 Three.js 全屏 3D 哥尼斯堡冬日冰河小镇与欧拉图论实验台 + 5 步双语引导演示 + `facts.md` + 单测/E2E）
- [x] 四色王国 `four-color-kingdom`（2026-12 升级为全屏 Three.js 3D 王国岛：挤出的领地与颜料桶；可直接点 3D 地图涂色，相邻同色立即提示并描边；保留预算、领主锁定色和四张地图；5 步双语引导演示，退出恢复原状态；BGM 改为手工小屋）
- [x] 海盗验金室 `pirate-scales`（2026-12 升级为全屏 Three.js 3D 船舱验金室：黄铜等臂天平、编号金币与左右托盘；保留 9 枚自由称、9 枚限两次、27 枚限三次、12 枚不知轻重四张货单与三分法；5 步双语引导演示，退出恢复原状态；BGM 改为静谧琴房；「等臂天平」标签移到立柱中段，不再压在底座上）
- [x] 打赌派对 `bet-party`（2026-12 升级为全屏 Three.js 3D 派对桌：魔法师与可点击的立体抽屉，客人落进抽屉；保留 13 位月份最坏情况、袜子与字母稳赢数、错误赌注重开；5 步双语引导演示；BGM 改为活力跃动）

### 科学

- [x] 神秘盒子 `mystery-box`
- [x] 变形旅馆 `metamorph-hotel`
- [x] 太阳系漫游 `solar-explorer`（2026-12 升级为全屏 Three.js 3D 太阳系仪：程序化纹理太阳/八大行星/月球、土星与天王星光环、小行星带与银河星空；开普勒第三定律公转、观赏/真实大小比例、行星聚焦跟随与科学档案、探索记录本 3 颗闭环；`facts.md` 已按 NASA 事实表重写；2026-12-24 补齐顶部「▶ 完整演示」与 5 步中英双语引导演示卡：全景认识八大行星 → 近探地球 → 飞往土星光环 → 真实大小与俯瞰轨道 → 交给你驾驶，双帧绘制后 7.5s 自动推进、手动/交互即暂停接管、退出无痕恢复且不写入记录本与设置；2026-12-24 精修整体运动：八大行星按 JPL 根数加入真实轨道倾角、升交点黄经与偏心率，可开关半透明黄道参考面、真实 1×/立体放大 3× 倾角、侧视倾角机位与档案/HUD 倾角数值；太阳自转（轴倾 7.25°）与绕太阳系质心的微摆，可显示质心标记与太阳绕质心轨迹；新增「日心视图 ↔ 银河前进 · 螺旋」参考系切换，银河前进中太阳带整个太阳系前进、黄道面倾斜约 60°、行星拖出 3D 螺旋尾迹并有流动星尘与前进方向标注，新增银河螺旋与太阳近景机位；5 步引导演示改为立体倾角、太阳与质心、银河前进螺旋
- [x] 小小港湾 `tiny-harbor`（2026-12 升级为全屏 Three.js 3D 阳光海岸港湾与透明浮力水槽：18 t 实心钢块 vs 窄底快艇 vs 宽体货轮对比、左/中/右集装箱配平与横倾稳性、淡水/海水载重线、力学透视箭头与排开水体积盒 + 5 步双语引导演示 + `facts.md` + 单测/E2E）
- [x] 云朵工厂 `cloud-factory`
- [x] 分子迪斯科 `molecule-disco`（已升级 Three.js 3D 分子恒温恒压实验舱 + 5 步流程引导演示 + `facts.md` + 单测/E2E）
- [x] 消化道漂流记 `body-rafting`
- [x] 月相狼历 `wolf-calendar`
- [x] 电工鼠实验室 `electric-mouse`
- [x] 地球调度员 `earth-dj`
- [x] 星海水手 `star-sailor`
- [x] 声波乐团 `wave-band`（已翻新为 Three.js 3D 声学与声波可视化舞台 + Web Audio + 5 步双语引导演示）
- [x] 彩虹舞台 `rainbow-stage`
- [x] 垃圾变形记 `trash-transform`
- [x] 荒岛净水师 `island-water`
- [x] 地层挖掘队 `strata-dig`
- [x] 植物透视园 `plant-xray`（已重做为 Three.js 3D 植物解剖与微循环透视实验室 + 5 步双语引导演示）
- [x] 造兽工坊 `creature-workshop`
- [x] 生态小岛 `eco-island`（已升级 Three.js 全屏 3D 生态孤岛食物链与种群平衡实验台 + 5 步双语引导演示 + `facts.md` + 单测/E2E）
- [x] 小小金字塔 `mini-pyramid`（`g5,g6`；斜面、杠杆、滑轮组的省力—距离取舍）
- [x] 空气车库 `air-garage`（`g3,g4`；杯子占位、气球天平和气球赛车证明空气占空间、有质量、压缩后能产生推力）

### 初高中实验型

- [x] 密度侦探实验室 `density-detective-lab`（物理 · `g8`；精细 3D 天平与量筒现场称重/排水，读数入表后由 m-V 斜率锁定铝；观测实验，无预测题）
- [x] 运动追踪实验室 `motion-tracker-lab`（物理 · `g8,g10`；逐帧打点、s-t/v-t 图、匀速与 30° 斜面匀加速，以及自选坡度核对 a = g sinθ）
- [x] 欧姆定律实验室 `ohms-law-lab`（物理 · `g9,g11`；Three.js 3D 木质电学实验台，可调直流稳压电源、3D 可点击刀闸开关、串联指针电流表与并联指针电压表、色环定值电阻/可拖动滑动变阻器/发光小灯泡三负载切换、沿导线流动的发光电流珠、实时 U-I 特性曲线与 5 步中英双语流程化引导演示）
- [x] 质量守恒实验室 `mass-conservation-lab`（化学 · `g9`；预测、敞口/密闭的二氧化碳逸出对照、两次天平记录与可修正结论构成 L3 闭环）
- [x] 有机分子工坊 `organic-builder-lab`（化学 · `g10,g12` · 第二轮 P0；现为单摆同款全屏观测壳。three.js 球棍拼装台按 VSEPR 布点，量角器读出 109.5°/120°，四瓶试剂填满 4×4 反应矩阵，L4 用连通性判定 C₂H₆O 与 C₄H₁₀ 的同分异构）
- [x] 圆周与卫星实验室 `circular-orbit-lab`（物理 · `g11` · 第二轮 P1；全屏 three.js 地球观测台 + 右侧可收拢面板，拧高度/水平速度看坠回、椭圆、圆轨、逃逸，读数入表并落在速度带上；同步轨道周期可现场读出，无预测题或通关锁）
- [x] DNA 复制实验室 `dna-replication-lab`（科学 · `g12` · 第二轮 P1；three.js 双螺旋沿复制叉解开，错配不成键，两条子代双链以颜色区分半保留，突变站追踪密码子→氨基酸，L4 找出同义突变）
- [x] 显微细胞实验室 `microscope-cell-lab`（科学 · `g7` · 第一轮 P0；three.js 复式显微镜，粗细准焦与物镜切换，视野直径随放大倍数反比缩小，洋葱表皮与口腔上皮对照构成 L3 闭环）
- [x] 抛体运动实验室 `projectile-motion-lab`（物理 · `g10` · 第一轮 P0；three.js 大炮靶场，平抛红球与同高自由落体黄球共用落地时钟，无阻力解析解对照数值轨迹，30°/8 m/s 穿过铁环构成 L4）
- [x] 抽样统计实验室 `statistics-sampling-lab`（数学 · `g10-g12` · 第一轮 P0；three.js 星河城四区，简单随机/分层/整群/便利抽样对照，便利样本稳定偏倚，普查线与 ±2 分钟分层命中构成 L3/L4）
- [x] 电磁感应实验室 `induction-lab`（物理 · `g11` · 第一轮 P0；three.js 铜绕组螺线管实验台，手动推拉/快速插入拔出、往复振荡与旋转磁铁交流发电机三种模式，磁感线与磁通管随磁铁移动和翻面变化，检流计与灯泡显示感应电流，Φ(t)/ε(t) 微型示波器；楞次定律方向与 ε = −N·ΔΦ/Δt 由模型单测验证）
- [x] 压强与浮力实验室 `pressure-buoyancy-lab`（物理 · `g8` · 第一轮 P1；three.js 溢水杯、弹簧测力计、接水烧杯与电子秤，5 种物块 × 4 种液体，悬挂升降验证 F_浮 = G − F_拉 = G_排，松手自由浮沉呈现漂浮/沉底，可拖动压强探头读 P = ρgh）

## 未实现（规划内）

### 数学

- 暂无

### 编程

- 暂无

### 逻辑

- 暂无

### 科学

- 暂无

### 初高中第一轮（规划内未实现）

清单与实验合同见 [`secondary-labs.md`](./secondary-labs.md)。存量六课已上线，不在此重复；下表只列尚未建 `src/<id>/` 的新增项。

- [ ] 反应速率与平衡实验室 `reaction-rate-equilibrium-lab`
- [ ] 滴定分析实验室 `titration-lab`
- [ ] 力与摩擦实验室 `force-friction-lab`
- [ ] 气体制备实验室 `gas-preparation-lab`
- [ ] 溶解与结晶实验室 `solubility-crystallization-lab`
- [ ] 动态几何实验室 `dynamic-geometry-lab`
- [ ] 机械能实验室 `energy-conservation-lab`
- [ ] 波与共振实验室 `wave-resonance-lab`
- [ ] 气体状态实验室 `gas-law-lab`
- [ ] 电化学实验室 `electrochemistry-lab`
- [ ] 酶活性实验室 `enzyme-kinetics-lab`

### 初高中第二轮（规划内未实现）

清单、与第一轮分工和课标锚点见 [`secondary-labs-wave2.md`](./secondary-labs-wave2.md)。已上线的 `organic-builder-lab`、`circular-orbit-lab`、`dna-replication-lab` 已移入上方「已完成（规划内）· 初高中实验型」，不在此重复。

- [ ] 一次函数实验室 `linear-function-lab`
- [ ] 二次函数喷泉 `quadratic-function-lab`
- [ ] 单位圆正弦实验室 `unit-circle-lab`
- [ ] 动量碰撞实验室 `momentum-collision-lab`
- [ ] 比热容实验室 `specific-heat-lab`
- [ ] 原子与周期律实验室 `atomic-periodic-lab`
- [ ] 光合作用实验室 `photosynthesis-lab`
- [ ] 孟德尔豌豆园 `mendel-garden-lab`
- [ ] 切线斜率实验室 `derivative-slope-lab`
- [ ] 相似测高实验室 `similar-measure-lab`
- [ ] 数列生长实验室 `sequence-growth-lab`
- [ ] 变压器实验室 `transformer-ac-lab`
- [ ] 光电效应实验室 `photoelectric-lab`
- [ ] 反应热实验室 `thermochemistry-lab`
- [ ] 氧化还原电子账本 `redox-electron-lab`
- [ ] 细胞呼吸实验室 `cell-respiration-lab`
- [ ] 生态能量金字塔 `ecology-energy-lab`

## 已上线但不在小学规划 ID 内

这些课件已在 `src/` 存在，但不是当前小学规划清单的直接 ID。部分已纳入初高中独立规划；不要用它们自动勾掉小学规划内条目，除非同步修改规划 ID 或明确记录替代关系。

| 课件 | 分类 | 学段 | 处理建议 |
| --- | --- | --- | --- |
| `welcome` 欢迎来到KidsLab · 从一盏灯到宇宙 | featured | primary/junior/senior | 保持置顶，不计入小学学科规划 |
| `plant-lab` 植物生长实验室 | science | primary/junior | 2026-12 已升级为全屏 Three.js 3D 温室植物生长与对照实验台（豌豆/向日葵/番茄独立 3D 形态、透明根土窗、浇水施肥粒子、实时生长曲线与 5 步双语引导演示），已补齐 `facts.md` 与单测/E2E；与专注解剖微循环的 `plant-xray` 错位互补 |
| `magic-cube` 魔方小达人 | logic | primary/junior/senior | 作为逻辑扩展课件，若纳入规划需补条目 |
| `pyramid-cube` 金属金字塔魔方 | logic | primary/junior/senior | 魔方小达人姊妹篇：三阶 Pyraminx，金属材质，三档难度，一步提示与还原演示 |
| `huarong-dao` 华容道 · 木关智局 | logic | primary/junior/senior | 作为空间规划与滑块算法扩展课件；含经典阵、十二步练习与求解演示 |
| `function-grapher` 函数变形记 | math | junior/senior · `g8-g11` | 已归属 [`secondary-labs.md`](./secondary-labs.md) 存量数学；2026-12 已升级为全屏 Three.js 3D 函数观测台（一次/二次/正弦三族、幽灵对照轨、探针滚珠读坐标与坡度、观测记录本），已补齐 `facts.md` 与单测/E2E；2026-12-24 补齐顶部「▶ 完整演示」与 5 步中英双语引导演示卡：认识 3D 观测台 → 调大斜率 k 与幽灵对照 → 改 b 平移 → 喷泉抛物线 → 海浪正弦交给你，双帧绘制后 7.5s 自动推进、手动/交互即暂停接管、退出无痕恢复且不写入参数与记录；反比例函数下线。第二轮一次/二次函数是专题加深，不替换它 |
| `square-root-lab` 平方根建筑师 | math | junior/senior | 已纳入初高中实验规划；按实验合同复核 |
| `pendulum-lab` 单摆实验室 | physics | junior/senior · `g8,g11` | 已归属 [`junior-physics.md`](./junior-physics.md) 试点第 1 课 + 第一轮存量；`grades` 已补。升级债：重复测量与拟合 |
| `optics-lab` 光学实验室 | physics | junior/senior | 已纳入初高中实验规划与初中物理路径；补记录与归纳闭环 |
| `ph-lab` 酸碱魔法水 | chemistry | junior/senior · `g8-g10` | 已归属 [`secondary-labs.md`](./secondary-labs.md) 存量化学；3D 观测壳已完成，L3 稀释/中和/滴定仍待做 |
| `ice-maker-lab` 制冰实验室 | physics | primary/junior | 已升级为全屏 three.js 观测实验：灌水/压缩机/开门对照，热账本 Q_h=Q_c+W；不计入小学 82 项规划 ID |
| `cpu-lab` 电脑原理实验室 | programming | primary/junior · `g4-g9` | 计算机组成/冯·诺依曼与取指-译码-执行扩展，不计入小学 82 项规划 ID；2026-12 已升级为全屏 Three.js 3D 微型电脑主板（16 格 RAM、CU+PC/IR+时钟晶振、ALU 棱镜、ACC/Z 寄存器胶囊、OUT 屏与地址/数据/控制三色总线光包），8 位示教指令集（LOAD/ADD/SUB/STORE/JMP/JZ/OUT/HALT），加法/倒计时循环/连加乘法 3 个程序可改内存输入，微步/整条指令/自动运行，实验记录本 3 条闭环；`facts.md` 已补齐。2026-12 主板改为深绿阻焊，背景改为木桌，台座改为防静电垫色，并加入插座边框与工作台道具。随后内存改为四根 DIMM，并加入塔式散热器、VRM 与双风扇显卡。CPU 顶盖改为镭雕「KIDSLAB VN-8 / 4 CORE」和二维码小方块，保留「控制单元」教学字样，总线丝印缩小。 |
| `esp32-lab` ESP32 原理实验室 | programming | primary/junior · `g4-g9` | 物联网与嵌入式微控制器原理扩展，不计入小学 82 项规划 ID；2026-12 新建全屏 Three.js 3D 物联网硬件工作台（ESP32-DevKit、可掀盖透视 ESP-WROOM-32 屏蔽罩、双核 Xtensa LX6、2.4 GHz Wi-Fi/BLE 射频、PCB 蛇形天线与电磁波环、30-pin GPIO 功能高亮、温光传感器 OLED、PWM 调光灯、温控智能风扇与云端节点），支持结构拆解、实时示波器信号实验、双核联网发包与 Deep Sleep（160 mA vs 10 µA）功耗对比，内置 5 步双语引导演示；`facts.md` 已补齐。2026-12 将开发板改为写实电路板外观（程序化阻焊/走线/丝印/沉金焊盘、FR4 板边、防静电垫与工作台道具、元件引线标签） 配件精修：云端改为笔记本仪表盘，路由器、传感器模块和杜邦线改为写实外观，标签使用上层引线。 |
| `raspberry-pi-lab` 树莓派原理实验室 | programming | primary/junior · `g4-g9` | 物联网与单板计算机原理扩展，不计入小学 82 项规划 ID；2026-12 新建全屏 Three.js 3D 创客单板机工作台（Raspberry Pi 5/4B 经典形态、可透视 Broadcom 四核 ARM SoC 与实时负载均衡发光柱、LPDDR4X 8 GB 内存、RP1 I/O 桥、Wi-Fi/BT 屏蔽罩、40-pin 彩色编码 3.3 V GPIO 排针、MicroSD 卡槽、双 Micro-HDMI 与实时 Canvas 渲染 Linux 桌面/启动日志显示器、CSI 摄像头模块、红绿灯传感小板与千兆以太网路由），支持结构拆解、四阶段 Linux 启动与四核多任务并行、树莓派（SBC）vs 单片机（ESP32）四场景对比，内置 5 步双语引导演示与 `craft-workshop` BGM；`facts.md` 已补齐。2026-12 将主板改为写实电路板外观（绿色阻焊、走线、丝印、安装孔、FR4 板边、防静电垫与工作台道具、元件引线标签） 配件精修：面包板增加孔阵、凹槽和电源轨，摄像头、显示器、数据线和选中描边进一步细化。 |
| `sensor-lab` 传感器原理实验室 | programming | primary/junior · `g4-g9` | 物联网传感与模数转换原理扩展，不计入小学 82 项规划 ID；2026-12 新建全屏 Three.js 3D 四级传感信号链实验台（物理激励区 → 中心传感器微距透视台 → 带实时 Canvas 示波器与 12 位二进制 LED 的 ADC 量化台 → MCU 决策与智能灯/蜂鸣警示灯/排风散热扇执行器联动区），支持光敏电阻（LDR）、NTC 热敏电阻、超声波测距（HC-SR04）、VOC 气体电子鼻（MOX）与 MEMS 倾角/加速度计（IMU）五大传感器切换与 X-Ray 拆壳透视，支持 4/8/12-bit ADC 量化与平滑滤波对比及智能阈值联动，内置 5 步双语引导演示与 `crystal-alchemy` BGM；`facts.md` 已补齐。2026-12 背景改为木桌，台面改为防静电垫，并加入工作台道具。随后按写实标准重做：五种传感器模块（LDR、NTC、HC-SR04、MQ-135、GY-521）使用程序化 PCB 贴图与真实比例元件，ADC 改为 ADS1115 模块加 0.96 寸 OLED，执行器改为金属小台灯、4010 风扇和轻触开关，激励台灯改为金属台灯与光锥，信号沿杜邦线流动，工位为丝印编号的亚克力底座。 |
| `neural-net-lab` 神经网络游乐场 | programming | primary/junior/senior · `g5-g12` | 现代 AI 方向新课件：全屏 Three.js 3D 决策地形，亲手训练 0–2 层隐藏层的小神经网络，对比 0 层与 1 层能否解开环岛/螺旋；2026-12 已补齐 5 步中英双语流程化引导演示（含「这是什么 / 怎么玩」标签、自动推进/手动暂停、交互平滑接管与退出无痕恢复）；规划外科创扩展，不计入小学 82 项或初高中 46 项规划 ID |
| `llm-next-word-lab` 大模型接龙实验室 | programming | primary/junior/senior · `g4-g12` | 现代 AI 方向新课件：全屏 Three.js 3D 概率发射台，带温度 Softmax、Top-K 截断、香农熵、按真实概率采样接龙（太空/森林/侦探三场景各 4 步分支）、幽灵对照快照与实验记录本；2026-12 已补齐 5 步中英双语流程化引导演示（含「这是什么 / 怎么玩」标签、低温幽灵对照演示、自动推进/手动暂停、交互平滑接管与退出无痕恢复）；规划外科创扩展，不计入小学 82 项或初高中 46 项规划 ID |

## 方向与意图

- 优先从未实现清单中选择 P1 或知识覆盖缺口明显的课件，保持数学、编程、逻辑、科学轮流上新。
- `plant-xray` 已按规划玩法单独上线；`plant-lab` 保留为规划外养成实验，不再用它顶替透视园条目。
- 为主站过滤、课件核心交互和构建发布补充可重复验收证据；当前主要依赖 `npm run build` 与人工走查。
- 按 `docs/courseware-audio-audit.md` 的 P0 → P1 → P2 顺序补齐交互音效；先消除高频堆叠音源，再统一静音控制，最后分批覆盖无音频课件。
- 初高中扩展按方案 B：产品语言与小学分开，入口不隐藏。清单仍按 `secondary-labs.md` 与 `secondary-labs-wave2.md` 独立维护，不混入小学 82 项状态。初中物理试点顺序见 `junior-physics.md`。优先完成第一轮剩余 P0；若要先补主站数学/生物空洞，可将第二轮 P0 的一次函数、二次函数、单位圆、光合、孟德尔与第一轮 P0 交错。第二轮 P1 的光电效应、DNA、导数不要插队。实现前同步扩充 taxonomy 与模型单测。

## 完成的样子

一个规划课件只有同时满足这些可观察结果，才算完成：

- `src/<id>/` 下有独立的 `course.json`、入口 HTML 和必要资源，且 `course.json.id` 与目录名一致。
- 课件能完成核心玩法闭环，不只是静态展示或半成品交互。
- zh/en 双语、深浅主题、移动端触屏、桌面端布局都按 `AGENTS.md` 的质量规约检查过。
- 核心交互音效、成功/错误/通关反馈和静音控制已按 `AGENTS.md` 检查；纯观察型玩法没有错误状态时不强造失败音。
- `npm run build` 通过，`courseware/<id>/` 和 `courseware/index.json` 已更新。
- 本文件已从未实现移动到已完成，汇总计数同步更新。
- README 内置课件列表、学科规划文档、验收矩阵在需要时同步更新。

## 验收矩阵（业务能力覆盖矩阵）

覆盖底线（硬性规定）：

1. 每个一级功能至少有一条 Happy Path E2E。
2. 每个高风险功能至少覆盖一条失败路径。
3. 每个涉及权限的功能至少验证两种角色。
4. 每个会修改系统状态的操作至少验证一次失败后的恢复或回滚。
5. 每次新增一级业务功能，必须同步新增对应的 E2E 并更新本矩阵。

当前 smoke 层已覆盖主站搜索/分类筛选（`tests/e2e/smoke.spec.js`），以及 `courseware/index.json` 全部 111 个课件在桌面与手机视口下的加载验收（`tests/e2e/all-courseware.spec.js`：页面 200、无控制台错误/pageerror、关键容器可见、标题正确；重型 WebGL 课件按源码中的 `WebGLRenderer` 自动识别并串行加载），新增一级业务功能时应继续补齐对应 E2E；无法补齐时必须在本矩阵和提交说明中明确保留缺口，缺口不得被解释为“已验证”。

| 一级功能 | 风险级别 | Happy Path E2E | 失败路径 | 权限角色覆盖 | 失败恢复/回滚 | 证据（测试路径/用例） |
| --- | --- | --- | --- | --- | --- | --- |
| 主站浏览与筛选 | 中 | 部分：学段切换 + 搜索/分类 | 缺口：非法筛选组合 | 不适用：纯静态无角色 | 不适用：只读 UI | `tests/e2e/smoke.spec.js`（搜索/分类）；`tests/e2e/stage-strategy.spec.js`（小学问候、初高中实验室问候、三课仍在货架、不标建设中） |
| 课件构建与 manifest 生成 | 中 | 部分：`npm run build` | 部分：`scripts/build.mjs` 校验非法 `course.json` | 不适用：本地构建无角色 | 部分：构建失败不应写入错误 manifest，需补回归验证 | `scripts/build.mjs`、`.github/workflows/deploy.yml` |
| PWA 壳与课件离线缓存 | 高 | 已覆盖：manifest 合法性 + SW 激活预缓存 + cache-on-visit 角标 | 已覆盖：杀死服务器后离线回放已玩课件与主站壳 | 不适用：纯静态无角色 | 已覆盖：断网时 SW 缓存兜底，联网 network-first 自动恢复最新内容 | `tests/e2e/pwa.spec.js` |
| 电工鼠开放电路实验室 | 高 | 已覆盖：桌面与触屏完成端口接线、合闸点亮、实时电流读数和触屏放置 | 已覆盖：制造短路并显示故障 | 不适用：纯静态无角色 | 已覆盖：撤销短路恢复通路；保存后清空并加载恢复作品 | `tests/e2e/electric-mouse.spec.js`；`tests/unit/electric-lab.test.mjs` |
| 密度侦探实验室 | 高 | 已覆盖：桌面与触屏完成三次天平/排水现场读数、数据入表、质量—体积图，并由斜率锁定铝 | 已覆盖：先浸没被拒绝后可称重并原地改正 | 不适用：纯静态无角色 | 已覆盖：静音选择重载后保持；非法操作不写入数据表 | `tests/e2e/density-detective-lab.spec.js`；`tests/unit/density-detective-lab.test.mjs` |
| 运动追踪实验室 | 高 | 已覆盖：桌面与触屏完成水平匀速打点、s-t / v-t 图生长、20° 斜面加速对照，以及直播播放让图自己长出来；中英与深浅主题切换无控制台错误 | 已覆盖：未点到小车被拒绝且不写入打点 | 不适用：纯静态无角色 | 已覆盖：打偏后可继续打点；音效静音选择重载后保持 | `tests/e2e/motion-tracker-lab.spec.js`；`tests/unit/motion-tracker-lab.test.mjs` |
| 欧姆定律实验室 | 高 | 已覆盖：桌面与触屏验证 I=U/R 与 P=U·I、3D 刀闸开合、5/10/20 Ω 定值电阻与滑动变阻器连续调阻、小灯泡非欧姆曲线、U-I 观测记录与 5 步中英双语引导演示；深浅主题、视角与移动端布局无控制台错误 | 已覆盖：刀闸断开、电流表/电压表超量程及小灯泡 >9 V 过载保护均拒绝记录并给出可恢复提示 | 不适用：纯静态无角色 | 已覆盖：调大量程或降压后自动恢复；实验记录重载保持、清空重置；演示期间用户接管自动退出且不污染记录本 | `tests/e2e/ohms-law-lab.spec.js`；`tests/unit/ohms-law-lab.test.mjs` |
| 大模型接龙实验室 | 中 | 已覆盖：桌面与触屏拖温度/Top-K 联动光柱与读数、锁定幽灵对照对比削峰填谷、采样接龙 4 步成句、点 3D 光柱查看得分并手选接龙、记录 3 条不同实验写入完成进度；中英/深浅主题与视角切换无控制台错误 | 已覆盖：Top-K 门外的词不能被选用、重复记录被拒绝 | 不适用：纯静态无角色 | 已覆盖：退一步/重新开始恢复接龙；设置、句子与记录本重载后恢复，脏 localStorage 数据由单测验证可容错恢复 | `tests/e2e/llm-next-word-lab.spec.js`；`tests/unit/llm-next-word-lab.test.mjs` |
| 电脑原理实验室 | 中 | 已覆盖：桌面与触屏微步走完取指→译码→执行、整条指令与自动运行跑完加法到停机并写回内存/记录本；切换倒计时与乘法程序、改内存输入后周期数与输出变化；点 3D 芯片查看职责与实时数值；3 条不同记录写入完成进度；中英/深浅主题与视角切换无控制台错误 | 已覆盖：停机后单步/整条指令被禁用、同组数据重复运行不重复记录、运行中改输入回到 PC=0 重新装载 | 不适用：纯静态无角色 | 已覆盖：重置恢复内存与寄存器；记录本与程序设置重载后保持；损坏的记录本存储自动清理 | `tests/e2e/cpu-lab.spec.js`；`tests/unit/cpu-lab.test.mjs` |
| 太阳系漫游 | 中 | 已覆盖：桌面与触屏点行星芯片与 3D 行星聚焦跟随并显示档案（日距/周期/开普勒周期/卫星数）、三种视角预设、时间流速四档（暂停时渲染循环停止重绘、飞快时日期推进）、真实大小下木星/地球半径比≈11.2、轨道线与标签开关、回到今天；记录本 3 颗不同行星解锁观测小问题并写入完成进度；中英/深浅主题切换无控制台错误 | 已覆盖：重复访问同一颗行星不重复记录、太阳与非法 id 不计入记录本（单测） | 不适用：纯静态无角色 | 已覆盖：清空记录本后恢复初始态；设置与记录本重载后保持；损坏的记录本/设置存储回退为默认值继续可玩 | `tests/e2e/solar-explorer.spec.js`；`tests/unit/solar-explorer.test.mjs` |
| 质量守恒实验室 | 高 | 已覆盖：桌面与触屏完成预测、敞口与密闭两次反应称量，并由对照完成质量守恒结论 | 已覆盖：未完成两个装置时结论按钮不可用；错误“质量消失”结论保留两条记录并可原地改正 | 不适用：纯静态无角色 | 已覆盖：实验中途重载恢复；重新实验清空本课状态和平台进度 | `tests/e2e/mass-conservation-lab.spec.js`；`tests/unit/mass-conservation-lab.test.mjs` |
| 显微细胞实验室 | 高 | 已覆盖：桌面与触屏完成低倍对焦、记下 4×/10× 洋葱视野，再换口腔上皮完成植物/动物对照 | 已覆盖：40× 时粗准焦被拒绝且载物台位置不变；模糊视野不能写入记录 | 不适用：纯静态无角色 | 已覆盖：中途重载恢复记录；重新观察清空本课状态；错误操作后可继续记录 | `tests/e2e/microscope-cell-lab.spec.js`；`tests/unit/microscope-cell-lab.test.mjs` |
| 抛体运动实验室 | 高 | 已覆盖：桌面与触屏完成平抛/自由落体对照记录，再以 30°、8 m/s 穿过铁环完成闭环；中英与深浅主题切换无控制台错误 | 已覆盖：未发射与飞行中记录均被拒绝且笔记本不被写入 | 不适用：纯静态无角色 | 已覆盖：中途重载恢复记录；重新实验清空本课状态；错误操作后可继续发射并记录 | `tests/e2e/projectile-motion-lab.spec.js`；`tests/unit/projectile-motion-lab.test.mjs` |
| 圆周与卫星实验室 | 高 | 已覆盖：桌面与触屏完成圆轨发射与 92.4 min 读数、三种结局入表、速度带落点，以及一天周期圆轨观测；无预测题；中英与深浅主题切换无控制台错误 | 已覆盖：未发射与飞行中记录均被拒绝且笔记本不被写入 | 不适用：纯静态无角色 | 已覆盖：坠回后可收回再发射；三种结局入表后重载恢复；重新实验清空本课状态 | `tests/e2e/circular-orbit-lab.spec.js`；`tests/unit/circular-orbit.test.mjs`；`tests/unit/circular-orbit-lab.test.mjs` |
| 抽样统计实验室 | 高 | 已覆盖：桌面与触屏完成便利抽样与分层抽样记录，再经全市普查完成闭环；中英与深浅主题切换无控制台错误 | 已覆盖：未抽样记录与重复记录均被拒绝且笔记本不被写入 | 不适用：纯静态无角色 | 已覆盖：中途重载恢复记录；重新实验清空本课状态；错误操作后可继续抽样并记录 | `tests/e2e/statistics-sampling-lab.spec.js`；`tests/unit/statistics-sampling-lab.test.mjs` |
| 小小金字塔 | 中 | 已覆盖：桌面与触屏依次用 6 米斜面、3 米施力臂与 4 股承重绳完成三项工程，并写入完成进度 | 已覆盖：3 米斜面超出力量上限，石块留在原地且可立即换方案；模型还拒绝无承重绳的滑轮 | 不适用：纯静态无角色 | 已覆盖：首关完成后的工地状态重载恢复；重新规划会清除进度并回到首关 | `tests/e2e/mini-pyramid.spec.js`；`tests/unit/mini-pyramid.test.mjs` |
| 空气车库 | 中 | 已覆盖：桌面与触屏完成竖直扣杯纸巾不湿、扎破一只气球后天平倾斜，以及打满 6 下气的气球赛车通关 | 已覆盖：斜扣浸湿纸巾、未扎破/两只都扎破天平仍平、空车发车、气不足跑不完和打气过满爆胎后均可原地重试 | 不适用：纯静态无角色 | 已覆盖：错误后可继续；首关完成后的车间状态重载恢复；当前工位重来不丢已完成关卡 | `tests/e2e/air-garage.spec.js`；`tests/unit/air-garage.test.mjs` |
| 三角形实验室 | 中 | 已覆盖：桌面与触屏完成货架稳定性、内角和与三边关系三项实验，并验证拖动顶点后内角和仍为 180° | 已覆盖：无斜撑加载导致货架变形、三边关系误判后保留原题重试，以及两边和等于第三边时不能成三角形 | 不适用：纯静态无角色 | 已覆盖：错误状态可原地修正；实验进度、完成状态可重载恢复并支持重新开始 | `tests/e2e/triangle-lab.spec.js` |
| 外星农场 | 中 | 已覆盖：桌面与触屏完成固定总数试调、假设法一次替换和眼腿双传感器反推三夜任务 | 已覆盖：错误腿数与错误眼腿组合保留原题和当前数量，可原地继续调整 | 不适用：纯静态无角色 | 已覆盖：任务状态、假设步骤和最终完成状态可重载恢复，并支持重新开始 | `tests/e2e/alien-farm.spec.js` |
| 平衡马戏团 | 中 | 已覆盖：桌面与触屏用等式两边同时减常数、减未知数和除以同一非零整数完成三场方程表演 | 已覆盖：只动一边触发倾翻反馈且原方程不变；不可执行的成对操作保持状态 | 不适用：纯静态无角色 | 已覆盖：倾翻后可原地继续；合法步骤、最终完成状态可重载恢复并支持重新开始 | `tests/e2e/balance-circus.spec.js` |
| 因数水晶洞 | 中 | 已覆盖：桌面与触屏把 12、18 沿合法因数裂缝分解为质数原石，并用 3 号音叉找全倍数墙 | 已覆盖：错误乘积不改变当前水晶；错选或漏选倍数会标红且保留选择，可原地调整 | 不适用：纯静态无角色 | 已覆盖：错误后可继续；分解步骤、偏好、通关状态可重载恢复并支持重新勘探 | `tests/e2e/crystal-cave.spec.js` |
| 魔药比例坊 | 中 | 已覆盖：桌面与触屏完成 3:2 配制 15 勺药水、等比放大到 500 勺和按 2:3:5 分配 100 枚金币 | 已覆盖：错误比例、未达目标总量和错误分红均给出副作用反馈且不丢失题目 | 不适用：纯静态无角色 | 已覆盖：错误后可原地换单；关卡、偏好和通关状态可重载恢复，并支持重新开坊 | `tests/e2e/potion-ratio.spec.js` |
| 数据包骑士 | 中 | 已覆盖：桌面与触屏完成拆包分路、最短路线选择和断桥后仅改道未送达数据包三项任务 | 已覆盖：整信过宽、单路拥挤、非最短路线、拥塞路线与重复选择断桥均保留任务状态，可原地修正 | 不适用：纯静态无角色 | 已覆盖：错误后可继续；任务、路线、偏好和通关状态可重载恢复，并支持重新巡逻 | `tests/e2e/packet-knights.spec.js` |
| 上下世界 | 中 | 已覆盖：桌面与触屏驾驶升降艇从 −3 到 +5、比较 −2°C 与 −7°C，并计算 7 + (−12) = −5 | 已覆盖：停错位置、选错较暖温度和选错结账余额均保留当前任务，可原地修正 | 不适用：纯静态无角色 | 已覆盖：错误后可继续；航程、偏好和通关状态可重载恢复，并支持重新航行 | `tests/e2e/updown-world.spec.js` |
| 折扣侦探 | 中 | 已覆盖：桌面与触屏用算式证据完成提价后打折、第二件半价和满减对比三宗促销案件 | 已覆盖：错误算式、错误结论和报告缺项均保留当前案件选择，可原地修正 | 不适用：纯静态无角色 | 已覆盖：错误后可继续；案件选择、偏好和通关状态可重载恢复，并支持重新巡街 | `tests/e2e/sale-detective.spec.js` |
| 无人机邮局 | 中 | 已覆盖：桌面与触屏完成相对方位数对投递、抵消风偏、比例尺换算和六航点正交邮路设计 | 已覆盖：数对次序颠倒、直接发送风偏目标、未选/误选比例尺航线和斜穿楼群均保留任务，可原地修正 | 不适用：纯静态无角色 | 已覆盖：错误后可重置或直接调整；航班、坐标、航线、航点、偏好与通关状态可重载恢复，并支持重新值夜班 | `tests/e2e/drone-post.spec.js` |
| 游园会真相 | 中 | 已覆盖：桌面与触屏完成 1/12 转盘查假、2/10 摸球机验真和 2/12 低中奖率转盘设计 | 已覆盖：未试验提交、错误公平性判断、错误大奖格数量和使用过期试验数据均保留当前调查，可原地修正 | 不适用：纯静态无角色 | 已覆盖：错误后可继续；调查、试验结果、设计、偏好和通关状态可重载恢复，并支持重新巡查 | `tests/e2e/carnival-truth.spec.js` |
| 单个课件核心玩法 | 中 | 部分：搭配衣橱、找零售货机、格子大厦、巫师的罐子、惊喜鬼屋、变形旅馆、七巧板皮影戏、狐狸的石子、摆渡奇遇、真话岛、平方根建筑师、小小港湾、函数厨房、角度高尔夫、二进制灯塔、墨迹怪物、分数节拍屋、像素邮局、光学实验室、华容道、维恩太空港、声波乐团、扫地机器人研究所、折纸打孔妙妙屋、煎饼老板、激光镜屋、彩虹舞台、垃圾变形记、数据演播室、密码社、七桥滑冰、机器宠物学校、因数水晶洞、魔药比例坊与数据包骑士、灯笼街、图形裁缝铺、四色王国与海盗验金室完整闭环、打赌派对完整闭环、电脑原理实验室完整闭环、荒岛净水师完整闭环、地层挖掘队完整闭环、植物透视园完整闭环、造兽工坊完整闭环、生态小岛核心玩法（经模型单测与 DOM 烟测验证，Playwright E2E 受限于本环境影响无法运行，缺口待补） | 部分：前七课件覆盖错误选择、重复搭配、错误找零、错误接线或错误放置后原地重试；狐狸的石子覆盖轮流拿取与必胜闭环；摆渡奇遇覆盖危险搭档违规、自动回退、撤销和重开后的状态恢复；真话岛覆盖错误身份、错误逻辑联结词判断、无效提问与错误道路选择后的原地重试；平方根建筑师覆盖负数输入和错答恢复；小小港湾覆盖超载进水、泥球下沉和错误预测后的原地恢复；函数厨房覆盖错误步骤、复制爆单和参数传错后的原地恢复；角度高尔夫覆盖报角偏差、轨迹反馈和原地重试；二进制灯塔覆盖错误数字、错误解码、错误字母编码和原地修正；墨迹怪物覆盖墨团不足、错误镜像点、错误嫌疑怪和原地重试；分数节拍屋覆盖超出一小节、等值分数不足、错误节拍顺序、未试听交付及撤回/清空后的原地恢复；像素邮局覆盖漏涂/多涂像素、错误数字还原和错误 RLE 编码后的原地修正；光学实验室覆盖实像对焦与虚像无法投屏状态；华容道覆盖无效方向、逐步提示、撤销恢复、十二步练习通关与演示时间线；维恩太空港覆盖错误泊位安全返航、五船完整任务、演示暂停/单步/跳转及退出后的进度恢复；声波乐团覆盖未拨弦检查、错误音高、错误振幅、空气未抽净和真空后未复验的原地恢复；扫地机器人研究所覆盖空芯片启动、三种错误策略及原地换芯重试；折纸打孔妙妙屋覆盖空预测、错误镜像孔位、清空后重试及四关逐层展开；煎饼老板覆盖铁板空位、同饼双面冲突、未启动并行任务和错误跨小时计算后的原地恢复；激光镜屋覆盖空路线、错误镜位、镜子上限、彩色光路不匹配后的原地调整及四关通关；彩虹舞台覆盖空灯光、缺色光、错误颜料组合、未开白光和错误棱镜角度后的原地调整及三幕通关；垃圾变形记覆盖错投材料舱后原地重试、三班分拣通关与图鉴点亮；数据演播室覆盖错记选票、错误图表匹配、错误最大值/总数/平均数播报后的原地重试及三场通关；密码社覆盖错钥匙、错解码、错频率字母和错映射后的原地修正及三关通关；七桥滑冰覆盖未观察度数、错误可行性判断、非相邻滑行与无效双桥施工后的原地恢复，并完成判断、欧拉回路和改桥三关；机器宠物学校覆盖错误标签、窄样本误判、纠正样本重训和重开后的原地恢复，并完成训练、偏差纠正与未见物测试三课；因数水晶洞覆盖错误因数、错选/漏选倍数后的原地修正及三厅通关；魔药比例坊覆盖错误配方、错误批量和错误分红后的原地修正及三张配方通关；数据包骑士覆盖整信过宽、单路拥挤、非最短路线、拥塞路线和断桥重试后的原地改道，并完成拆包重组、最短路与断线容错三关；灯笼街覆盖少领/多领后的原地加减货及五关间隔通关；图形裁缝铺覆盖裁剪拼合后错误报价原地修正及三单通关；四色王国覆盖相邻同色冲突、超预算开桶、领主锁定色与四图通关；海盗验金室覆盖不等重称量、错误指认后原地重试及三分法结案；打赌派对覆盖最坏月份构造、错误稳赢数后原地重算及袜子必然演示；电脑原理实验室覆盖错误零件、取指-译码-执行动画与当 CPU 动作选择通关；荒岛净水师覆盖浑汤误喝、滤瓶缺层、蒸汽逃逸后原地重试及沉淀-过滤-蒸馏三营通关；地层挖掘队覆盖未露出就收取、陶罐硬砸、错骨位、错断层配对和浅层更老误判后原地重试及下挖-拼装-断层三营通关；植物透视园覆盖未下种等待、干土等待、水淹腐烂后补种、对照田缺照顾/未作妖/错因，以及图鉴未齐或错点喝水器官后的原地重试及发芽-对照-图鉴三园通关；造兽工坊覆盖空零件放生、湿地套装在沙漠阵亡后换装、同一沙漠套装在暴风雪中失效，以及沙漠-暴风雪-湿地三站通关 | 不适用：纯静态无角色 | 部分：三十五课件支持重开、状态恢复或无损调参，其余课件需逐项确认 | `tests/e2e/combo-closet.spec.js`、`tests/e2e/change-vending.spec.js`、`tests/e2e/grid-tower.spec.js`、`tests/e2e/wizard-jars.spec.js`、`tests/e2e/haunted-events.spec.js`、`tests/e2e/metamorph-hotel.spec.js`、`tests/e2e/tangram-theater.spec.js`、`tests/e2e/fox-stones.spec.js`、`tests/e2e/ferry-tales.spec.js`、`tests/e2e/truth-island.spec.js`、`tests/e2e/square-root-lab.spec.js`、`tests/e2e/tiny-harbor.spec.js`、`tests/e2e/function-kitchen.spec.js`、`tests/e2e/angle-golf.spec.js`、`tests/e2e/binary-lighthouse.spec.js`、`tests/e2e/inkblot-monsters.spec.js`、`tests/e2e/fraction-beats.spec.js`、`tests/e2e/pixel-post.spec.js`、`tests/e2e/huarong-dao.spec.js`、`tests/e2e/venn-port.spec.js`、`tests/e2e/wave-band.spec.js`、`tests/e2e/vacuum-lab.spec.js`、`tests/e2e/punch-origami.spec.js`、`tests/e2e/pancake-boss.spec.js`、`tests/e2e/laser-mirrors.spec.js`、`tests/e2e/rainbow-stage.spec.js`、`tests/e2e/trash-transform.spec.js`、`tests/e2e/data-studio.spec.js`、`tests/e2e/cipher-club.spec.js`、`tests/e2e/ice-bridges.spec.js`、`tests/e2e/robo-pet-school.spec.js`、`tests/e2e/crystal-cave.spec.js`、`tests/e2e/potion-ratio.spec.js`、`tests/e2e/packet-knights.spec.js`、`tests/e2e/lantern-lane.spec.js`、`tests/e2e/shape-tailor.spec.js`、`tests/e2e/four-color-kingdom.spec.js`、`tests/e2e/pirate-scales.spec.js`、`tests/e2e/bet-party.spec.js`、`tests/e2e/cpu-lab.spec.js`、`tests/e2e/island-water.spec.js`、`tests/e2e/strata-dig.spec.js`、`tests/e2e/plant-xray.spec.js`、`tests/e2e/creature-workshop.spec.js`、`tests/e2e/smoke.spec.js`（光学实验室）；`AGENTS.md` 提交前自检；其余课件需补 E2E 或交互烟测 |
| 课件交互音效 | 中 | 缺口：静态扫描确认 66/80 个游戏存在音频实现，未验证全部存量课件的语义、响度和完整玩法覆盖 | 缺口：需验证错误/无效操作、AudioContext 失败和快速连续操作 | 不适用：纯静态无角色 | 缺口：需验证静音可关闭一次性与循环声音、页面隐藏后停止环境音 | `docs/courseware-audio-audit.md`；分数节拍屋、声波乐团、扫地机器人研究所、折纸打孔妙妙屋、煎饼老板、激光镜屋、彩虹舞台、垃圾变形记、数据演播室、密码社、七桥滑冰、机器宠物学校、外星农场、平衡马戏团、因数水晶洞、魔药比例坊、数据包骑士、无人机邮局、游园会真相、灯笼街、图形裁缝铺、四色王国、海盗验金室、打赌派对、电脑原理实验室、荒岛净水师、地层挖掘队、植物透视园与造兽工坊覆盖交互/正确/错误/通关语义音效与静音状态，华容道与维恩太空港覆盖独立 BGM/音效开关及页面隐藏暂停；静态和 E2E 检查仍不能替代人工听测 |
| 双语、主题、移动端适配 | 中 | 部分：华容道、维恩太空港、分数节拍屋、声波乐团、扫地机器人研究所、折纸打孔妙妙屋、煎饼老板、激光镜屋、彩虹舞台、垃圾变形记、数据演播室、密码社、七桥滑冰、机器宠物学校、外星农场、平衡马戏团、因数水晶洞、魔药比例坊、数据包骑士、无人机邮局、游园会真相、灯笼街、图形裁缝铺、四色王国、海盗验金室、打赌派对、电脑原理实验室、荒岛净水师、地层挖掘队、植物透视园与造兽工坊已覆盖中英切换、深浅主题和 1280×800/375×667 布局；生态小岛依据本环境可用能力做了中文演示烟测（DOM 环境，非真实浏览器，双语布局待补 E2E） | 部分：二十课件验证无横纵向溢出及可见按钮最小触控高度 | 不适用：纯静态无角色 | 部分：华容道与维恩太空港验证偏好写入 localStorage 并经重新加载恢复；分数节拍屋、声波乐团、扫地机器人研究所、折纸打孔妙妙屋、煎饼老板、激光镜屋、彩虹舞台、垃圾变形记、数据演播室、密码社、七桥滑冰、机器宠物学校、外星农场、平衡马戏团、因数水晶洞、魔药比例坊、数据包骑士、无人机邮局、游园会真相与灯笼街验证即时切换，无人机邮局等十七课件另验证进度重载恢复 | `tests/e2e/huarong-dao.spec.js`、`tests/e2e/venn-port.spec.js`、`tests/e2e/fraction-beats.spec.js`、`tests/e2e/wave-band.spec.js`、`tests/e2e/vacuum-lab.spec.js`、`tests/e2e/punch-origami.spec.js`、`tests/e2e/pancake-boss.spec.js`、`tests/e2e/laser-mirrors.spec.js`、`tests/e2e/rainbow-stage.spec.js`、`tests/e2e/trash-transform.spec.js`、`tests/e2e/data-studio.spec.js`、`tests/e2e/cipher-club.spec.js`、`tests/e2e/ice-bridges.spec.js`、`tests/e2e/robo-pet-school.spec.js`、`tests/e2e/alien-farm.spec.js`、`tests/e2e/balance-circus.spec.js`、`tests/e2e/crystal-cave.spec.js`、`tests/e2e/potion-ratio.spec.js`、`tests/e2e/packet-knights.spec.js`、`tests/e2e/drone-post.spec.js`、`tests/e2e/carnival-truth.spec.js`、`tests/e2e/lantern-lane.spec.js`、`tests/e2e/shape-tailor.spec.js`、`tests/e2e/four-color-kingdom.spec.js`、`tests/e2e/pirate-scales.spec.js`、`tests/e2e/bet-party.spec.js`、`tests/e2e/cpu-lab.spec.js`、`tests/e2e/island-water.spec.js`、`tests/e2e/strata-dig.spec.js`、`tests/e2e/plant-xray.spec.js`、`tests/e2e/creature-workshop.spec.js`；其余课件仍需补同口径证据 |
| 行为分析埋点 | 中 | 缺口 | 缺口 | 不适用：无用户身份 | 缺口：endpoint 缺失时应空操作 | `docs/analytics.md`、`scripts/track.js`、`cloudflare/analytics/` |
| GitHub Pages 发布 | 中 | 部分：workflow 运行 `npm run build` | 缺口 | 不适用：GitHub Actions 权限由仓库配置控制 | 缺口：发布失败回滚依赖 Pages 历史版本 | `.github/workflows/deploy.yml` |
