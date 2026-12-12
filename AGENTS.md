# AGENTS.md

本文件是给 AI 编程助手（Claude Code、Trae、Cursor、Codex 等）的项目说明，也是团队约定的唯一来源。修改约定时只改这里；`CLAUDE.md` 和 `.trae/rules/` 只是指向本文件的入口。

## 项目概览

基于 Dante Astro 主题的个人博客 + 《后汉稽异录》游戏百科站。Astro 7 + MDX + React islands + Tailwind CSS 4，纯静态输出。绝大部分 commit 是内容（百科词条）变更，代码改动相对少。

## 常用命令

```bash
npm run dev              # 本地开发
npm run build            # 静态构建到 dist/
npm run typecheck        # astro check
npm test                 # 纯逻辑单测：Node 内置 test runner，跑 tests/*.test.ts
npm run test:components  # Vitest + Astro Container API，只跑 tests/components/**
npm run test:e2e         # Playwright：先 build 再用 astro preview（端口 4324）测真实产物
npm run check:content    # 内容校验：frontmatter + 正文站内链接（scripts/validate-content.ts）
npm run check:links      # 扫描 dist/ 的站内链接（需先 build）：缺结尾斜杠报错、目标不存在警告
```

- 单个文件：`node --test tests/sort-by-pinyin.test.ts`、`npx vitest run tests/components/pagination.test.ts`、`npx playwright test tests/e2e/smoke.spec.ts`
- 更新组件快照：`npx vitest run -u`
- Node 24 直接运行 `.ts`（type stripping），因此 `tests/*.test.ts` 和 `scripts/validate-content.ts` 不需要编译；导入本地 TS 文件时要写 `.ts` 后缀。
- CI（`.github/workflows/ci.yml`）阻塞项：typecheck、`npm test` + `test:components`、`check:content`、build + `check:links`；e2e 为非阻塞。提交前至少跑这几项。
- 站内地址统一带结尾斜杠（`astro.config.mjs` 设了 `trailingSlash: 'always'`）：代码里生成的链接要写成 `/projects/bio/caocao/` 这样；本地 dev 打开不带斜杠的地址会显示提醒页而不是自动跳转。

## 架构要点

### 内容集合

`src/content.config.ts` 定义三个集合：`blog`、`pages`、`projects`。schema 统一放在 `src/content-schemas.ts`，并且**必须从 `astro/zod` 导入 `z`**（不能用 `astro:content` 或裸 `zod`）：这份 schema 同时给 Astro 构建和纯 Node 的 `scripts/validate-content.ts` 使用，虚拟模块在 Node 下无法解析，裸 zod v3 又会和 Astro 内部的 zod v4 冲突。

### `projects` = 游戏百科

`src/content/projects/<类别>/` 下有约 1000 个 `.mdx` 词条：`bio`（人物）、`trait`（特性）、`treasure`（宝物）、`class`（兵种）、`stage`（关卡）、`equipment`（装备）、`wiki`（杂项）。

- 每个词条的 MDX 正文基本只是导入一个布局组件并传入大量 props，例如 `bio/*.mdx` → `BiographyLayout.astro`，其余类别 → `Layout_*.astro` 系列。修改词条展示时要改组件，不是逐个改 MDX。
- 人物的本传数据写在 `baseForms` 数组里，每个元素是一个形态：`{ name, data, data2, traits, figure }`（`data` 为五维、`data2` 为胆识/冷静、`figure` 为各属性上限加成，可省略；不要再写顶层 `AttributeFigure`，`check:content` 会报错）。只有一个形态时可省略 `name`；多个形态时 `name` 是能力区切换按钮的文字，每个形态的 `data`/`data2`/`traits` 都要写全（不做回退）。排行榜按形态生成「本传」「本传2」「本传3」…，特性持有人汇总所有形态的 `traits`。这些构建时数据直接读 MDX 原文，解析规则在 `src/utils/bio-forms-parser.ts`。星命诀仍用 `dlcData`/`dlcData2`/`traitsDLC`。
- 人物的「剧中别称」表（`Table_CharacterName.jsx`）读 `nameTableData`：`other` 可写成单个对象（旧写法）或对象数组，一个别称一行，每项写 `{ label?, simplified, traditional, japanese, english }`；`label` 是别称种类（小字、封号……），显示为简化字格里的夹注前缀。四种语言都空的项不显示，一项都没有时「其它」行整行隐藏，多项时「其它」表头合并。处理逻辑在 `src/utils/character-names.ts`，`other` 里写了这五个以外的字段 `check:content` 会报错。
- 人物的特性是特性数据的唯一来源：总特质表（`Table_TraitOwners.astro`）和特性词条的「持有人」都在构建时由 `src/utils/wiki-owners.ts` 从人物的 `baseForms[].traits`、`traitsDLC` 汇总。特性词条按页面 slug 反查 `src/data/trait-meta.ts` 的 `TRAIT_MAP`，合并所有链接到该词条的名字（如「关中」「关陇」）。特性词条不要再写 `baseOwner`/`dlcOwner`，`check:content` 会报错；人物在本传/星命诀里的显示名不同时，登记在 `wiki-owners-parser.ts` 的 `OWNER_DISPLAY_NAMES`。
- 人物的 `baseclass` / `dlcclass` 同样是兵种持有人的唯一来源：兵种总表（`Table_ClassOwners.astro`）和兵种词条（`Layout_Classes` / `Layout_ClassesPlus`）的「持有人」都在构建时由 `wiki-owners.ts` 汇总，兵种词条按页面 slug 反查 `wiki-links.ts` 的 `CLASS_MAP`。兵种词条不要再写 `baseOwner`/`dlcOwner`，`check:content` 会报错；人物数据里没有联动兵种，联动持有人 `collabOwner` 仍在兵种词条里手写。
- 宝物（`Layout_Equipments.astro`）同名有多首附诗、各自效果不同时，用 `baseVariants` / `dlcVariants` 数组代替 `baseDescription` / `baseEquipment`，每个元素是 `{ label?, description, equipment, owner?, materials? }`。「说明」上方会出现「其一 / 其二」切换按钮（`label` 可覆盖），说明、效果、正主、素材一起切换；`owner` / `materials` 省略时沿用顶层的 `baseOwner` / `baseMaterials`。同一版本混写两种写法时 `check:content` 会报错。合成素材 `baseMaterials` / `dlcMaterials`（及形态的 `materials`）按工程文件的配方照录：数量多于 1 时写 `{ name, count }`，同一物品有多种配方时写成二维数组（如离、引秋、燕云），页面上分「配方一 / 配方二」显示；格式解析在 `src/utils/materials.ts`。
- 物品词条（宝物、配饰 `equipment/`、兵装 `weapon/`，都用 `Layout_Equipments.astro`）是人物与物品关联的唯一来源：正主写 `baseOwner` / `dlcOwner`（多首附诗时也可写在各形态的 `owner`），正主以外的关联人物写 `relatedPeople`（不分版本，物品页显示为「关联人物」）。人物页的「关联装备」在构建时由 `src/utils/item-relations.ts` 按页面地址反查生成：正主在前，标注「（正主）」或「（正主·本传）」「（正主·星命诀）」，其余按拼音排序；解析不到人物词条的名字（如势力「孙吴」）不出现在人物页。人物词条不要再写 `equipments`，同一人不要同时写进正主和 `relatedPeople`，两者 `check:content` 都会报错。
- 本传队友的「军略」（领悟顺序与各技能等级的所需等级）和「特质习得」（特质的习得等级）写在人物词条的 `growthRoutes` 数组里，**以词条为准**。每个元素是一条路线 `{ route?, form?, arts, traits }`：`arts` 按领悟顺序写 `{ name, levels, note? }`，`levels` 按技能等级 Ⅰ、Ⅱ… 排列，取值为数字、`'初始'`、`'剧情'`、`'仅剧情'`、`'33/剧情'`（33 级或剧情），没有这一级写 `null`；霸道 / 王道 / 帝道这类三选一写成 `name: ['霸道', '王道', '帝道']`。`note` 不为空时在该路线的军略表下方出附注（「军略名：附注」），三选一的判定方式等说明也写在这里，组件不自动补。`traits` 写 `{ name, level, replaces? }`，强化版与 `baseForms` 一样写成「豪桀*」。只有一条路线时省略 `route`，多条时 `route` 是切换按钮文字（如廖豪的武勇 / 智略路线）。多条路线对应不同形态时写 `form`（`baseForms` 的形态名）：路线按钮与能力区的形态按钮双向联动（没有对应路线的形态，如廖豪「初始设定」，不改变当前路线），页面默认显示第一个形态对应的路线，特质也按该形态校验；联动靠 `src/utils/bio-form-events.ts` 的页面事件。军略数值以军略词条的 `baseLevels` 为准，不写在这里。军略词条本传部分的「习得人物」在构建时从各人物的 `growthRoutes` 反查（解析规则在 `src/utils/art-of-war-growth.ts`）。`check:content` 会对格式错误、军略名没有词条、`form` 不是形态名或重复报 error，对特质与形态（或 `baseForms`）不一致、多路线多形态却没写 `form` 报 warning。拿到新版队友军略成长表（xlsx，放在已 gitignore 的 `data-src/`）时，运行 `node scripts/compare-art-of-war-growth.ts` 列出表格与词条的差异，再人工更新词条；表格人名、特质名写法不同时在脚本的 `NAME_ALIASES` / `TRAIT_ALIASES` 登记。人物词条不要再写 `artsOfWar`，`check:content` 会报错。
- 附诗的本地化文本写在词条自身，每首附诗各带一组 `hant` / `ja` / `en`（`Layout_Equipments.astro` 不渲染它）：单首附诗用 `baseLocalization` / `dlcLocalization`，与 `baseDescription` / `dlcDescription` 一一对应；多首附诗写在 `baseVariants` / `dlcVariants` 每个形态的 `localization` 里。配饰类型页的「附诗一览」表（`Table_TreasurePoems.astro`）在构建时扫描写了本地化的词条自动生成，每首附诗单独成行、本地化跟行不跟词条，缺省语言显示「—」。本传与星命诀里名称不同的配饰（如丈八蛇矛 / 蛇矛）在词条里写 `baseName` / `dlcName`（两项都写，`Layout_Equipments` 不渲染），表格按版本拆行、各写各的名称，两版共用的附诗合并单元格；只写一项 `check:content` 会报错。不要再使用顶层 `poemLocalization` 或维护 `src/data/treasure-poems.ts` 集中清单，`check:content` 会报错。
- frontmatter 只需要 `title` 和 `tags`（百科词条没有发布日期、摘要；`isFeatured`、`publishDate`、`excerpt` 已从 schema 删除，写了会被 `check:content` 提示为多余字段）。
- tags 约定：一个分类标签（如 `biography`）+ 一个 `wiki-<拼音首字母>` 标签。`src/pages/projects/[...id].astro` 用"第一个非 `wiki-` 标签"分组，组内按标题拼音（`pinyin-pro`，`src/utils/sort-by-pinyin.ts`）排序，生成上一篇/下一篇。关卡（`stage`）例外：上一关/下一关按流程总览 `00_stage.mdx`、`00_stage_DLC.mdx` 里链接的书写顺序串联（总览 → 本传各关 → 星命诀总览 → 星命诀各关，`sortProjectsForNeighbors`），新增关卡要同时写进对应总览，`tests/stage-order.test.ts` 会检查每个关卡正好列出一次。
- 分类总览页（如兵种、特性、总人物属性表）同样只打所属分类标签，不再有「列表」标签。总览按文件名识别：`00_` 开头或 `-type` 结尾（`isOverviewPage`），新建总览要按此命名。总览常驻在分类标签页每一页的顶部、在上一篇/下一篇中排在组首（`sortProjectsOverviewFirst`，`src/utils/neighbor-utils.ts`），也不参与名称 → 链接映射。
- 标签显示名与 slug 的映射在 `src/utils/data-utils.ts` 的 `TAG_SLUG_MAP`；未登记的标签会被 `check:content` 报 warning。新增分类标签时要同步这里。
- 重名词条（如人物「陈到」与同名特殊护卫）：在 `disambiguation/` 下建同名消歧义页（tags 为 `disambiguation` + `wiki-<首字母>`），正文链接到各个词条；被消歧义的原词条去掉 `wiki-` 音序标签，只保留分类标签，音序索引里只列消歧义页。`check:content` 会对缺消歧义页、原词条残留音序标签报 warning。

### 本传兵种树

兵种总览页和兵种词条的「兵种树」由 `ClassTreeDiagram.astro` 画成卡片图（每个基础兵种一张）。卡片的节点顺序和连线是按游戏内兵种树手工转录的，登记在 `src/data/class-tree.ts`；转职条件表读取兵种词条本传部分的 `condition`（`src/utils/class-conditions.ts`）。

- 改动兵种的 `parents` / `upgrades` 时要同步 `class-tree.ts`，反之亦然；`check:content` 会对两边不一致、词条关系没画出、图上多画的线报 warning。
- 条件表里的红字补充说明（如贼兵）登记在 `class-tree.ts` 的 `classConditionNotes`。

### 名称 → 链接映射（构建时生成）

布局组件用 `src/utils/wiki-links.ts` 的 `getWikiLink(kind, name)` 把人物、物品、兵种名自动变成词条链接。映射在构建时由 `import.meta.glob` 扫描 `bio/`、`treasure/`、`equipment/`、`class/` 的 frontmatter title 生成（规则在 `wiki-link-parser.ts`），新增或改名词条无需手动运行脚本。

- 人物标题写成「本名（别名）」时两个名字都能链接；物品的别名要在 `ITEM_ALIASES` 里登记（物品括号里可能是注者等，不自动拆）。
- `wiki-links.ts` 只能在服务端渲染的组件里导入；被 `client:*` 水合的组件导入会把全部词条原文打进浏览器 JS。

### 数据批处理脚本

`scripts/*.cjs` 是批量改写词条 MDX 的 CommonJS 脚本，**会直接覆盖文件**，运行前先确认不会冲掉手工编辑的内容：

- `add-class-links.cjs`：给兵种描述里的兵种名加链接

### 字体

- 中文用 `global.css` 里的 `'Huiwen'` 字体族：常规字重显示汇文明朝，字重 600 及以上（`font-semibold`、`font-bold`、`strong`、表头）自动换成汇文正楷，以楷体代替加粗；文存版式用只含正楷的 `'Huiwen ZhengKai'`。缺字回退到思源宋体（`@fontsource-variable/noto-serif-sc`），英文 `font-serif` 仍用 Newsreader。不想显示楷体的地方用 `font-medium`，不要用 `font-semibold`/`font-bold`。
- 汇文字形很精细，按整个字库切片时每页要下载数 MB，所以 `src/assets/fonts/` 下只放**站内用到的字**，按页面字频分片（每片 30 字），产物提交进仓库。新内容出现子集之外的字时会显示成思源宋体，需要重新生成：`npm run build && node scripts/split-fonts.ts && npm run build`。
- 中文字体族统一经 `global.css` 的 `--cjk-font` 引用，不要在别处直接写 `'Huiwen'`：顶栏的「系统字体」开关（`FontToggle.astro`，首屏读取在 `BaseLayout.astro` 的 `is:inline` 脚本）给 `<html>` 加 `.font-system`，把它（及文存的 `--wenyan-font`）换成设备自带字体，从而完全不下载中文字体分片。
- 原始 TTF 放在 `fonts-src/`（已 gitignore，不进仓库）。切片依赖开发依赖 `cn-font-split`；它的 `subsetRemainChars: false` 不生效，脚本会自行删掉子集之外的分片。

### 抽卡小游戏（`/gacha/`）

- `src/pages/gacha/index.astro` 用 `client:only="react"` 挂载 `src/components/gacha/GachaGame.tsx`；卡池由 `src/pages/gacha/cards.json.ts` 在构建时从 `bio/`、`class/` 词条生成。
- 定档看「胆识+冷静」与「特质分」（`src/data/gacha-config.ts` 的 `BASE_RARITY_RULES`、`TRAIT_SCORE_BY_LEVEL`）：特质分按特性词条的 level 累加（顶级 5 / 专属 3 / 负面 0.5 / 普通 1，带 `*` 的强化名按专属 3 分计）；多形态人物各形态分别定档，只有四维之和最高的形态能算奇，其余形态算成奇时降到英、其他档位不变；无属性人物为 R，兵种词条为 N。概率、重复返还与兑换价格也在该文件，人工覆盖表 `CARD_RARITY_OVERRIDES` 最后生效。卡面的特性按同一配色上色（`TraitChips.tsx`，强化名用 `trait-meta` 的 Super 配色）。兵种概念页（`class/01_*.md`）与总览页不进入卡池；兵种「长虫」「城门」按约定不计入卡池（`EXCLUDED_CLASS_SLUGS`）。
- 经济系统（Phase 1）是「包裹库存」：抽卡消耗对应包裹（下品 `base:3` 3 张、中品 `rare:3` 3 张、上品 `elite:3` 3 张、逸群 `gold:1` 1 张；显示名不带「求贤令」），包裹类型与概率在 `PACK_TYPES`。举孝廉每 5 分钟 1 个下品、上限 6；每日可领 1 个中品；货架每 30 分钟刷新 3 个包裹（权重在 `SHELF_WEIGHTS`）；兑换页可用 100 玉璧买中品，指定卡价格为 N10 / R25 / SR80 / SSR250 / UR800。旧存档里的 `base:1` / `base:10` 在读取时按数量折算成 `base:3` / `rare:3`（`gacha-storage.ts` 的 `LEGACY_PACK_KEYS`），包裹统计、抽卡记录与货架同步折算。
- 保底跨包裹累计：SR 10 抽、SSR 50 抽、UR 首张 50 抽之后 80 抽。包裹没有对应档位时保底等待，不降档兑现。
- 客户端只拿精简卡片 JSON 和构建时生成好的 `href`、`sortKey`；不要在 React 组件里导入 `wiki-links.ts` 或 `pinyin-pro`。站内链接照常带结尾斜杠。
- 等级与经验（Phase 2）：开包按卡面稀有度给经验（N 1 / R 2 / SR 5 / SSR 10 / UR 50，重复卡同样计算），升到下一级所需经验 = 当前等级 × 2（1 级 2 点、2 级 4 点，依次递增，`expToNextLevel`）；等级不改变抽卡概率。每升 1 级得 1 个清议，每 10 级另送 1 个逸群；清议掉落为下品 80%、中品 10%、上品 5%、逸群 5%。直接兑换指定卡不给经验。旧存档按「每级固定 10 点」记录的经验在读取时由 `normalizeLevel` 折算成等级并补发清议、逸群。相关纯逻辑在 `src/utils/gacha-level.ts`。
- 奖杯（Phase 3）：`src/data/gacha-trophies.ts` 定义开包、收藏、等级、稀有度、特性/兵种、三张/逸群包、双黄、连红、时段、连续天数、领取、兑换、玉璧、清议、收藏等阶梯；`src/utils/gacha-trophies.ts` 从卡池与存档汇总统计并结算新阶梯，按白 1 / 蓝 2 / 紫 5 / 橙 10 / 彩 50 的经验走现有 `applyExp`，可能继续触发升级弹窗。档位说明由 `describe(goal)` 生成，改阶梯数值即可。收藏类轨道（稀有度、本传/星命诀、兵种、特性、多形态、五维极值等）的最后一阶要可达，不能超过卡池里的对应数量（`tests/gacha-parser.test.ts` 会按真实卡池检查稀有度轨道）。奖杯进度存在存档 `trophies`。
- 收藏、记录与图鉴检索：`favorites` 保存收藏卡号；`history` 只留最近 100 条抽卡记录，`stats` 保存开包、稀有度、双黄、连红、时段、连续天数、领取/兑换/玉璧/清议等历史计数。图鉴支持特性、兵种、收集状态、收藏筛选与稀有度排序，搜索框会把构建时的 `sortKey` 一并匹配（因此可输拼音，客户端仍不引入 `pinyin-pro`）。抽卡页逐张翻牌，可跳过；SSR/UR 有光效。规则说明在 `src/components/gacha/HelpDialog.tsx`。
- 存档在 `localStorage`（`hohan-gacha-save`，版本 4，含 `stats`、`favorites`、`history`、`trophies`；旧版本直接回退为空存档）；纯逻辑在 `src/utils/gacha-parser.ts`、`gacha-rarity.ts`、`gacha-logic.ts`、`gacha-economy.ts`、`gacha-level.ts`、`gacha-stats.ts`、`gacha-trophies.ts`、`gacha-storage.ts`，单测在 `tests/gacha-*.test.ts`。

### 测试分层

- `tests/*.test.ts`：纯函数（utils），零依赖 `node:test`。
- `tests/components/`：用 `experimental_AstroContainer` 渲染组件。整页渲染因 Container API 的 `Astro.site` 局限无法使用，所以只给关键组件做快照；快照里机器相关的绝对路径会先被 normalize。
- `tests/e2e/`：针对 `dist/` 的预览服务，覆盖 desktop 和 mobile（Pixel 5）两个 project。
- 共用 helper：`tests/helpers/fixtures.ts`（`blogEntry` / `projectEntry` 构造带类型的条目）；组件测试的 `setupFiles` 统一把 `astro:content` 的 `getCollection` mock 成读磁盘（Vitest 下真实的 getCollection 在全新 checkout 会静默返回空数组）；`tests/e2e/helpers.ts` 提供 `onlyOn(project, reason)` 和 `expectNoNavigation(page, action)`，后者用来断言"不应跳转"，不要再用 `waitForTimeout`。

### 其他

- 地形总览（`projects/terrain/00_terrain.mdx`）的两张表由 `Table_Terrain.astro` 渲染，数据在 `src/data/terrain.ts`（从游戏工程文件的地形数据库整理，以「地形标识」图块组为准，例外写在文件头注释里）；改数值时改这个文件，不要在 MDX 里手写表格。
- 关卡词条的页头题签（版本、章节、第几关）由 `StageMeta.astro` 显示，数据从流程总览解析（`src/utils/stage-outline.ts`），所以总览的章节要写成版本标题、主线写成有序列表、分支写成主线下方的 ` - ` 列表项。正文由 `StageArticle.astro` 在服务端对渲染结果做后处理（`src/utils/stage-content.ts`；satteri 处理器不支持 rehype 插件）：段首的「【强制出击】【助战军】【无法出击】」合并成出阵名单并给人名加链接，「获得…【X】」的物品名链到物品或道具词条。正文里的人名也自动链到人物词条，每个区块（h2 分区、每条攻略注解）只链第一次出现；标题、注解折叠行、墨钉、【…】里的人名不链，着阵营色的人名链接沿用阵营色。人名出现在别的词里造成误判（「无法正面」的「法正」）时，把上下文登记在 `src/data/stage-name-false-hits.ts`；新增关卡后可运行 `node scripts/review-stage-character-links.ts` 核对。这些都不需要改 MDX，照原来的写法写即可。剧情选项写成两栏 Markdown 表格「| 选项 | 效果 |」；强调、旁注、隐藏彩蛋分别用 `<span class="zhupi">`、`<span class="jiazhu">`、`<span class="moding" tabindex="0">`（整段可用 `p` / `div`），不要用 `<font>`，`check:content` 会报错。两篇流程总览只能写章节标题和关卡列表，页面按「刻本目录」重排（`StageCatalog.astro`），其余内容不会显示（`tests/stage-outline.test.ts` 检查）；结局一览从关卡正文里 `BE1：赤壁业炎` 这类分区标题汇总。本传总览在结局一览之前另有「野心走势」三线图（`AmbitionChart.astro`，数据在 `src/data/ambition-routes.ts`，整理自 zgzilmm 攻略注解的「当前野心：N」记录）；`tests/ambition-routes.test.ts` 会逐一核对关卡 MDX 里的这些数值，改注解里的野心值时要同步改数据文件。「X、Y作为敌军登场」这类说法会自动按阵营着色（本传与星命诀配色不同，规则在 `src/data/sides.ts`），人名要写成人物词条的标题才认得出。
- 关卡词条「战场」下的胜败条件表由 `StageObjectives.astro` 渲染（`<StageObjectives stage="stage_xx" />`），数据在 `src/data/stage-objectives.ts`（照录本传与星命诀工程文件的地图胜败条件与「变更条件」事件，含难度分支）；`tests/stage-objectives.test.ts` 要求每个有战斗的关卡词条都登记并放置一次（「星命之夜」与「官渡之战（袁绍方）」导览页除外）。
- 道具词条（`projects/item/`，分类标签「道具」`consumable`）的正文只有 `<Layout_Items item="<文件名>" />`，数据在 `src/data/items.ts`（照录本传与星命诀工程文件，同名道具合并为一个词条，`base` / `dlc` 分版本存放）；「出售」表由 `src/utils/item-shops.ts` 从 `src/data/shops.ts` 反查生成：本传 `SHOPS` 记录据点设施的货品与出现地图（地图编号 → 关卡词条登记在 `BATTLE_MAPS`），星命诀 `DLC_SHOPS` 的设施随条件分档开放、不按地图出现，记录各档货品；按人物好感度分档的记录写 `affinity`（好感度变量编号与区间），页面显示物品开始出售的那一档「好感度 N」，变量对应的人物登记在 `DLC_AFFINITY_PERSONS`。新增道具要同时登记 `ITEMS` 并建同名词条，`tests/item-shops.test.ts` 会检查两边一致。
- 人物姓氏一览（`projects/rank/00_surname.mdx`，`Table_BioSurnames.astro`）在构建时从人物词条的 `nameTableData` 识别姓氏（`src/utils/surname-parser.ts`）：`name.english` 按空格切出的第一段是姓的拼写，再用 pinyin-pro 的姓氏模式与 `name.simplified` 的前缀比对定出姓的字数，所以英文名要写成「姓 名」（复姓连写，如 `Xiahou Dun`）。英文名不分姓名的异族人物归入「无姓氏」；能切出姓、实为诨号的人物（青牛角、左髭丈八）登记在 `NO_SURNAME`。`tests/surname-parser.test.ts` 会检查每个人物词条都能识别。
- 站点配置（导航、Hero 等）在 `src/data/site-config.ts`。
- GA4、Algolia、Waline 的 ID 和地址集中在 `site-config.ts` 的具名导出 `thirdParty`（都是公开的客户端配置，项目不依赖 `.env`）。客户端 `<script>` 只导入 `thirdParty`，不要导入默认的 `siteConfig`，否则整份站点配置会被打进浏览器 JS。
- 评论（`WalineComments.astro`）、搜索框（`AlgoliaSearch.astro`，只在 `/tags/` 使用）、回到顶部按钮都是普通 Astro `<script>`，在 `astro:page-load` 里初始化以兼容 ClientRouter 换页；React 只用于人物页、blog 里的图表和 `/gacha/` 抽卡页。
- 更新日志（`blog/changelog*.mdx`）每个版本是一个 `<ChangelogEntry version date items />`，文首放一个 `<ChangelogToolbar />`（类别筛选、搜索、全部展开、年份分隔、默认展开最新版）。`items` 的书写格式由 `src/utils/changelog-parser.ts` 解析：`【类别】正文`（可叠加如 `【修正】【本地化】`）；Tab 开头为上一条的补充（`·` 开头是子项，其余是备注）；顶格 `*` 开头是上一条的备注，位于版本首行时是版本说明；无标签的行是上一条的子项。新增主要类别时同步 `CHANGELOG_CATEGORIES` 及其配色。
- 文存（`blog/wenyan-*.md`，标签 `wen-yan`）在文章页自动套用刻本版式（汇文正楷、题解、朱印，样式在 `src/styles/wenyan.css`，判断逻辑在 `src/utils/wenyan.ts`）。书信、檄文在 frontmatter 加 `form: letter`，叠加尺牍笺纸；笺纸的行线按行高对齐，正文段落之间不留空行间距，靠首行缩进分段。抬头、落款写成 `<p class="wenyan-salute">…</p>`（顶格）、`<p class="wenyan-sign">…</p>`（右对齐）。
- Waline 的 JS 和样式来自 npm 包 `@waline/client`（版本由 package-lock 锁定），只在有评论区的页面加载；本站对官方样式的覆盖在 `src/styles/waline.css`，升级 Waline 后要确认这几条覆盖的选择器仍然存在。

## 约定

- Commit message 用中文 Conventional Commits：内容变更用 `docs:`，组件/脚本用 `feat:` / `refactor:` 等，可带 scope（如 `refactor(bio):`）。
- 视觉风格（配色 token、字体、线条、组件模式、动效）的规范在 `docs/design-system.md`：改样式或新增组件前先查它，改了 token 或模式要同步更新该文档。
- 标题分两级，统一用语义类，配色与 `src/data/editions.ts` 保持一致，不要另写 Tailwind 字号、字重或颜色：
  - 版本标题（底色框线）：本传写 `<h2 class="edition-title edition-title--base">本传</h2>`，星命诀写 `<h2 class="edition-title edition-title--dlc">星命诀</h2>`；组件内用 `<SectionTitle edition="base">` / `<SectionTitle edition="dlc">`。
  - 分区标题（文武线，版本标题之下的战前、说明、兵种参数等）：写 `<h2 class="section-title">…</h2>`，需要按版本着色时加 `section-title--base` / `--dlc`；组件内用 `<SectionTitle>` / `<SectionTitle tone="dlc">`。
  - `check:content` 会拦截用 `section-title` 写的版本标题，以及含本传 / 星命诀字样却缺对应变体类的标题。
- 兵种词条的术语性说明写进对应版本的 `terms` 字段（`ClassData.terms`，字符串数组，逐段渲染在 `description` 摘要之后），不要再单开「术语（本传）」「术语（星命诀）」h2 分区；`check:content` 会拦截这类回流。
- 个人特性的颜色与排序由特性词条的 `level` 派生（1 顶级带发光、2 专属、3 负面、不设=普通），`src/data/trait-meta.ts` 不登记普通特性的颜色；唯一例外是名字以 `*` 结尾的强化别名（登记 `Super` 配色，且其对应词条不设 `level`）。带 `*` 的名字在聚合层归一化为去星后的词条、合并成同一行，星号只标在「持有人」的人名后（上标）；人物词条仍写带 `*` 的名字，链接用去星后的干净名字。`level` 由 `src/utils/trait-levels.ts` 构建期扫描词条生成，经 `BiographyLayout` 以 props 下发给浏览器端的 `Table_Traits`，服务端总特质表复用同一映射。`tests/trait-meta.test.ts` 会检查带 `*` 的名字必为 `Super` 且对应词条不设 `level`，不带 `*` 的名字不得硬编码颜色。
- 个人特性的谱系写在特性词条的 `lineage` + `rank`（本传）、`dlcLineage` + `dlcRank`（星命诀），两个属性必须成对出现；`rank` 从 1 起、族内唯一（1 最弱），族名统一取「最低档特质名 + 系」，登记在 `src/data/trait-lineages.ts`（总个人特性表按登记顺序排列各族）。星命诀效果与本传梯度不一致或没有对应效果的词条不写 `dlcLineage` / `dlcRank`，落入「未归类」。构建期索引在 `trait-levels.ts` 的 `TRAIT_LINEAGES` / `TRAIT_DLC_LINEAGES`（别名自动继承同一词条的族与档位），`Layout_Traits` 只补类型、不渲染；总个人特性表默认按谱系分组、可切到拼音（切换按钮按根节点 `data-*` 绑定，不用全局 id，因为同页还有地域表），谱系不进入抽卡卡池、卡面与 `trait-sort.ts`。`check:content` 校验成对出现、族未登记、地域特性写了谱系、同族档位缺号或重复、单成员族与登记未使用的族，并用人物 `growthRoutes` 的 `replaces` 校验同族且新档高于旧档。
- Prettier：4 空格缩进、单引号、printWidth 160、无尾逗号；`md`/`mdx`/`yaml` 为 2 空格。

## 改动守则

- 修改词条展示时改布局组件，不要逐个改 `src/content/` 下的 MDX。
- 新代码用 TypeScript，避免 `any`；确需使用时注释说明原因。
- 不擅自引入新依赖；确实需要时先说明理由和替代方案，与团队确认后再装。
- 不要随手运行 `scripts/*.cjs`（见上文"数据批处理脚本"）。
- 只改与任务相关的文件，不顺手格式化或"统一"无关代码。
- 纯函数改动补 `tests/*.test.ts`；关键组件改动在 `tests/components/` 补测试或更新快照（并说明快照为什么变化）。
- 提交前至少跑一遍 CI 阻塞项：`npm run typecheck`、`npm test`、`npm run test:components`、`npm run check:content`、`npm run build && npm run check:links`。
