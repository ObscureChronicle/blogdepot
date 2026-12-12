// 内容校验的检查逻辑（纯函数），由 validate-content.ts 调用，可直接用 node:test 测试
import type { ZodObject } from 'astro/zod';
import type { CollectionName } from '../src/content-schemas.ts';
import type { ClassRelations } from '../src/utils/class-relations.ts';
import { isPinyinIndexTag, resolveTag } from '../src/utils/data-utils.ts';
import { artNames, extractGrowthRoutes, plainTraitName } from '../src/utils/art-of-war-growth.ts';
import { extractBaseForms } from '../src/utils/bio-forms-parser.ts';
import { extractItemPeople } from '../src/utils/item-relations-parser.ts';
import { OTHER_NAME_KEYS } from '../src/utils/character-names.ts';
import { type TraitLineageProps } from '../src/utils/trait-lineage-parser.ts';
import type { TraitLineage } from '../src/data/trait-lineages.ts';

export type Finding = { level: 'error' | 'warning'; message: string };

/** frontmatter 检查：schema 校验、遗留的 tag 字段、tags 内容、schema 外的多余字段 */
export function checkFrontmatter(collection: CollectionName, schema: ZodObject, data: Record<string, unknown>): Finding[] {
    const findings: Finding[] = [];

    // A. 用真实 schema 校验（跟 Astro 构建时用的是同一份 schema 对象）
    const result = schema.safeParse(data);
    if (!result.success) {
        for (const issue of result.error.issues) {
            findings.push({ level: 'error', message: `[schema] ${issue.path.join('.') || '(root)'}: ${issue.message}` });
        }
    }

    // B-1. 遗留的单数 tag: 字段（schema 没开 strict，这种 typo 会被静默忽略）
    if ('tag' in data) {
        findings.push({ level: 'error', message: '发现遗留字段 "tag:"，应改为 "tags:"（数组）' });
    }

    // B-2 / B-3. tags 数组内容检查
    if (Array.isArray(data.tags)) {
        data.tags.forEach((tag: unknown, index: number) => {
            if (typeof tag !== 'string' || tag.trim() === '') {
                findings.push({ level: 'error', message: `tags[${index}] 是空字符串或非法值` });
                return;
            }
            if (resolveTag(tag).id === 'unknown') {
                findings.push({
                    level: 'warning',
                    message: `tags[${index}] "${tag}" 无法识别（既不是已知中文标签名，也不是已知英文 slug），会被归入 "unknown"`
                });
            }
        });
    }

    // C. schema 里没定义的多余字段
    const knownKeys = new Set(Object.keys(schema.shape));
    for (const key of Object.keys(data)) {
        if (!knownKeys.has(key) && key !== 'tag') {
            findings.push({ level: 'warning', message: `字段 "${key}" 不在 ${collection} schema 定义里，可能是拼写错误或已过时` });
        }
    }

    return findings;
}

/** 内容条目对应的页面路径（带结尾斜杠；Astro 生成的 id 是小写的） */
export function contentRoute(collection: CollectionName, id: string): string {
    const slug = id.toLowerCase();
    return collection === 'pages' ? `/${slug}/` : `/${collection}/${slug}/`;
}

/**
 * 版本标题与分区标题的 class：
 * - 文字恰好是「本传」「星命诀」「联动」的版本标题必须用 edition-title，不能用分区标题的 section-title；
 * - 文字含星命诀 / 本传的标题（无论版本标题还是分区标题）必须带对应的 --dlc / --base 变体类。
 */
const EDITION_HEADING_TEXTS = new Set(['本传', '星命诀', '联动']);

export function checkEditionSectionTitles(raw: string): Finding[] {
    const findings: Finding[] = [];
    for (const [, classList, inner] of raw.matchAll(/<h2\b[^>]*\bclass\s*=\s*['"]([^'"]*)['"][^>]*>([\s\S]*?)<\/h2>/g)) {
        const classes = classList.split(/\s+/).filter(Boolean);
        const family = classes.includes('edition-title') ? 'edition-title' : classes.includes('section-title') ? 'section-title' : null;
        if (!family) continue;
        const text = inner.replace(/<[^>]*>/g, '').trim();
        if (family === 'section-title' && EDITION_HEADING_TEXTS.has(text)) {
            findings.push({ level: 'error', message: `版本标题「${text}」应使用 edition-title，而不是 section-title` });
            continue;
        }
        if (text.includes('星命诀') && !classes.includes(`${family}--dlc`)) {
            findings.push({ level: 'error', message: `标题「${text}」缺少 ${family}--dlc` });
        }
        if (text.includes('本传') && !classes.includes(`${family}--base`)) {
            findings.push({ level: 'error', message: `标题「${text}」缺少 ${family}--base` });
        }
    }
    return findings;
}

/**
 * 正文不用 <font color>：颜色写死在内容里，暗色模式下会失效（白字会露出来）。
 * 红字强调改用 <span class="zhupi">（朱批），灰字旁注改用 <span class="jiazhu">（夹注），
 * 白字隐藏改用 <span class="moding" tabindex="0">（墨钉），样式见 StageArticle.astro / 设计规范 §6.12。
 */
export function checkFontTags(raw: string): Finding[] {
    const count = raw.match(/<font\b/gi)?.length ?? 0;
    return count > 0
        ? [{ level: 'error', message: `正文有 ${count} 处 <font>：红字改用 class="zhupi"、灰字改用 class="jiazhu"、白字改用 class="moding"` }]
        : [];
}

/**
 * 兵种词条不再用「术语（本传）」「术语（星命诀）」h2 分区：
 * 术语性说明应写进兵种条目的 terms 字段，由布局组件渲染在「说明」摘要之后。
 */
export function checkLegacyTermHeadings(raw: string): Finding[] {
    const findings: Finding[] = [];
    const banned = ['术语（本传）', '术语（星命诀）'];
    for (const [, inner] of raw.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)) {
        const text = inner.replace(/<[^>]*>/g, '').trim();
        if (banned.includes(text)) {
            findings.push({ level: 'error', message: `不再使用 h2「${text}」分区，请写入兵种条目的 terms 字段` });
        }
    }
    // 同时拦截 Markdown 写法的二级标题
    for (const [, text] of raw.matchAll(/^##\s+(.+?)\s*$/gm)) {
        if (banned.includes(text)) {
            findings.push({ level: 'error', message: `不再使用 h2「${text}」分区，请写入兵种条目的 terms 字段` });
        }
    }
    return findings;
}

/**
 * 人物词条不再用顶层 AttributeFigure：上限加成按形态写进 baseForms 每个元素的 figure 字段。
 * 布局组件已不接收顶层 AttributeFigure，写了也不会显示，所以按错误拦截。
 */
export function checkLegacyAttributeFigure(raw: string): Finding[] {
    return /^\s*AttributeFigure\s*=/m.test(raw) ? [{ level: 'error', message: '不再使用顶层 AttributeFigure，请写入 baseForms 各形态的 figure 字段' }] : [];
}

/**
 * 特性词条不再手写持有人：Layout_Traits.astro 按人物的 baseForms / traitsDLC 自动汇总。
 * 组件已不接收 baseOwner / dlcOwner，写了也不会显示，所以按错误拦截。
 */
export function checkLegacyTraitOwners(raw: string): Finding[] {
    return /^\s*(base|dlc)Owner\s*=/m.test(raw)
        ? [{ level: 'error', message: '特性词条不再写 baseOwner / dlcOwner，持有人由人物的 baseForms / traitsDLC 自动生成' }]
        : [];
}

/**
 * 兵种词条不再手写本传 / 星命诀持有人：Layout_Classes / Layout_ClassesPlus 按人物的 baseclass / dlcclass 自动汇总。
 * 组件已不接收 baseOwner / dlcOwner，写了也不会显示，所以按错误拦截。联动持有人 collabOwner 仍手写，不受影响。
 */
export function checkLegacyClassOwners(raw: string): Finding[] {
    return /^\s*(base|dlc)Owner\s*=/m.test(raw)
        ? [{ level: 'error', message: '兵种词条不再写 baseOwner / dlcOwner，持有人由人物的 baseclass / dlcclass 自动生成' }]
        : [];
}

/**
 * 人物页的「军略」「特质习得」写在人物词条的 growthRoutes 里，旧的 artsOfWar 组件已不接收，写了也不会显示，所以按错误拦截。
 */
export function checkLegacyBioArtsOfWar(raw: string): Finding[] {
    return /^\s*artsOfWar\s*=/m.test(raw) ? [{ level: 'error', message: '人物词条不再写 artsOfWar，军略与特质习得等级改写在 growthRoutes 里' }] : [];
}

/**
 * 人物词条的 growthRoutes（军略成长与特质习得等级）：
 * - 写法或格式有误、军略名没有对应的军略词条（页面上不会生成链接，军略词条也反查不到）→ error
 * - 路线的 form 不是 baseForms 里的形态名，或两条路线对应同一形态 → error
 * - 多条路线、多个形态时有路线没写 form（路线按钮不会跟随能力区的形态切换）→ warning
 * - 写了 form 的路线：特质与该形态的 traits 不一致（任一方向）→ warning；
 *   没写 form 的路线：特质不在 baseForms 任一形态的 traits 里（特性词条的「持有人」不会列出此人）→ warning
 * - 替代的特质不在同一路线 → warning
 * 强化版写成「豪桀*」，比较时去掉星号。
 */
export function checkBioGrowthRoutes(raw: string, artTitles: ReadonlySet<string>): Finding[] {
    let routes;
    try {
        routes = extractGrowthRoutes(raw);
    } catch (error) {
        return [{ level: 'error', message: `growthRoutes 解析失败：${(error as Error).message}` }];
    }
    if (!routes) return [];
    const findings: Finding[] = [];
    const forms = extractBaseForms(raw) ?? [];
    const formTraits = new Map(forms.map((form) => [form.name, new Set(form.traits.map(plainTraitName))]));
    const allFormTraits = new Set(forms.flatMap((form) => form.traits).map(plainTraitName));
    const usedForms = new Set<string>();
    for (const route of routes) {
        const where = route.route ? `growthRoutes［${route.route}］` : 'growthRoutes';
        for (const name of route.arts.flatMap(artNames)) {
            if (!artTitles.has(name)) findings.push({ level: 'error', message: `${where}：军略「${name}」没有对应的军略词条` });
        }

        let expected: ReadonlySet<string> = allFormTraits;
        let byForm = false;
        if (route.form !== undefined) {
            const traits = formTraits.get(route.form);
            if (!traits) findings.push({ level: 'error', message: `${where}：form「${route.form}」不是 baseForms 里的形态名` });
            else if (usedForms.has(route.form)) findings.push({ level: 'error', message: `${where}：form「${route.form}」已对应另一条路线` });
            else {
                expected = traits;
                byForm = true;
            }
            usedForms.add(route.form);
        } else if (routes.length > 1 && forms.length > 1) {
            findings.push({ level: 'warning', message: `${where}：多条路线、多个形态时应写 form，路线按钮才会跟随能力区的形态切换` });
        }

        const routeTraits = new Set(route.traits.map((t) => plainTraitName(t.name)));
        for (const trait of route.traits) {
            const name = plainTraitName(trait.name);
            if (!expected.has(name))
                findings.push({
                    level: 'warning',
                    message: byForm
                        ? `${where}：特质「${name}」不在形态「${route.form}」的 traits 里`
                        : `${where}：特质「${name}」不在 baseForms 的 traits 里，特性词条的持有人不会列出此人`
                });
            if (trait.replaces && !routeTraits.has(plainTraitName(trait.replaces)))
                findings.push({ level: 'warning', message: `${where}：「${name}」替代的「${trait.replaces}」不在同一路线的特质里` });
        }
        if (byForm) {
            for (const name of expected) {
                if (!routeTraits.has(name)) findings.push({ level: 'warning', message: `${where}：形态「${route.form}」的特质「${name}」没有写习得等级` });
            }
        }
    }
    return findings;
}

/**
 * 人物页的「关联装备」改由物品词条的正主（baseOwner / dlcOwner）和 relatedPeople 反查生成，
 * 布局组件已不接收 equipments，写了也不会显示，所以按错误拦截。
 */
export function checkLegacyBioEquipments(raw: string): Finding[] {
    return /^\s*equipments\s*=/m.test(raw)
        ? [{ level: 'error', message: '人物词条不再写 equipments，关联装备由物品词条的 baseOwner / dlcOwner 和 relatedPeople 自动生成' }]
        : [];
}

/** 从 start 处的开括号（{ 或 [）起找到配对的闭括号，跳过字符串；返回闭括号下标，找不到为 -1 */
function matchBracket(text: string, start: number): number {
    let depth = 0;
    for (let i = start; i < text.length; i++) {
        const ch = text[i];
        if (ch === "'" || ch === '"' || ch === '`') {
            const end = text.indexOf(ch, i + 1);
            if (end === -1) return -1;
            i = end;
        } else if (ch === '{' || ch === '[') depth++;
        else if (ch === '}' || ch === ']') {
            depth--;
            if (depth === 0) return i;
        }
    }
    return -1;
}

/** 对象字面量文本（含外层花括号）里第一层的键名 */
function topLevelKeys(objectText: string): string[] {
    const keys: string[] = [];
    let depth = 0;
    for (let i = 0; i < objectText.length; i++) {
        const ch = objectText[i];
        if (ch === "'" || ch === '"' || ch === '`') {
            const end = objectText.indexOf(ch, i + 1);
            if (end === -1) break;
            i = end;
        } else if (ch === '{' || ch === '[') depth++;
        else if (ch === '}' || ch === ']') depth--;
        else if (depth === 1 && /[A-Za-z_$]/.test(ch) && /[{,]\s*$/.test(objectText.slice(0, i))) {
            const key = /^[A-Za-z_$][\w$]*(?=\s*:)/.exec(objectText.slice(i));
            if (key) {
                keys.push(key[0]);
                i += key[0].length - 1;
            }
        }
    }
    return keys;
}

/**
 * 人物「剧中别称」表的 nameTableData.other 写成单个对象或对象数组，每项只认四种语言和 label；
 * 拼错的字段名不会显示，按错误拦截。
 */
export function checkBioOtherNames(raw: string): Finding[] {
    const tableStart = raw.indexOf('nameTableData={{');
    if (tableStart === -1) return [];
    const inner = tableStart + 'nameTableData={'.length;
    const innerEnd = matchBracket(raw, inner);
    if (innerEnd === -1) return [];
    const table = raw.slice(inner, innerEnd + 1);
    const otherKey = topLevelKeys(table).includes('other') ? /[{,]\s*other\s*:\s*/.exec(table) : null;
    if (!otherKey) return [];
    const valueStart = otherKey.index + otherKey[0].length;
    const opener = table[valueStart];
    if (opener !== '{' && opener !== '[') return [{ level: 'error', message: 'nameTableData.other 要写成对象或对象数组' }];
    const valueEnd = matchBracket(table, valueStart);
    if (valueEnd === -1) return [];
    const value = table.slice(valueStart, valueEnd + 1);

    // 数组时逐个取第一层的对象
    const items: string[] = [];
    if (opener === '{') items.push(value);
    else {
        for (let i = 1; i < value.length - 1; i++) {
            const ch = value[i];
            if (ch === "'" || ch === '"' || ch === '`') i = value.indexOf(ch, i + 1);
            else if (ch === '{') {
                const end = matchBracket(value, i);
                if (end === -1) break;
                items.push(value.slice(i, end + 1));
                i = end;
            }
        }
    }

    return items.flatMap((item, index) =>
        topLevelKeys(item)
            .filter((key) => !OTHER_NAME_KEYS.includes(key))
            .map((key): Finding => ({
                level: 'error',
                message: `nameTableData.other${opener === '[' ? `[${index}]` : ''} 的字段「${key}」无法识别，只能写 ${OTHER_NAME_KEYS.join(' / ')}`
            }))
    );
}

/**
 * 物品词条的 relatedPeople 只写正主以外的人物：同一人物同时是正主会在人物页重复，按错误拦截；
 * 解析不到人物词条的名字不会出现在任何人物页上，提示为警告。
 * @param characterMap 人名（含别名）→ 人物词条链接
 */
export function checkItemRelatedPeople(raw: string, characterMap: Record<string, string>): Finding[] {
    const { owner, related } = extractItemPeople(raw);
    const ownerKeys = new Set([...owner.base, ...owner.dlc].map((name) => characterMap[name] ?? name));
    return related.flatMap((name): Finding[] => {
        if (ownerKeys.has(characterMap[name] ?? name)) {
            return [{ level: 'error', message: `「${name}」已是正主，不要再写进 relatedPeople` }];
        }
        if (!characterMap[name]) {
            return [{ level: 'warning', message: `relatedPeople 里的「${name}」没有对应的人物词条，不会出现在人物页的关联装备里` }];
        }
        return [];
    });
}

/**
 * 宝物有多首附诗时用 baseVariants / dlcVariants，每首自带 description / equipment；
 * 同一版本再写非空的 Description / Equipment 不会显示，按错误拦截。空值（{''}、{{}}）不算混用。
 */
export function checkTreasureVariants(raw: string): Finding[] {
    return (['base', 'dlc'] as const).flatMap((edition): Finding[] => {
        if (!new RegExp(`^\\s*${edition}Variants\\s*=`, 'm').test(raw)) return [];
        const legacy = new RegExp(`^\\s*${edition}(Description|Equipment)\\s*=\\s*\\{(?!\\s*(''|""|\\{\\s*\\})\\s*\\})`, 'm');
        return legacy.test(raw)
            ? [
                  {
                      level: 'error',
                      message: `写了 ${edition}Variants 时不要再写 ${edition}Description / ${edition}Equipment，附诗和效果写进各首的 description / equipment`
                  }
              ]
            : [];
    });
}

/**
 * 两版名称不同的配饰写 baseName / dlcName，附诗总览表按版本拆行显示名称。
 * 只写一项不会生效，按错误拦截；两项相同时没有必要写，提示删除。
 */
export function checkTreasureEditionNames(raw: string): Finding[] {
    const written = (edition: 'base' | 'dlc') => new RegExp(`^\\s*${edition}Name\\s*=`, 'm').test(raw);
    const read = (edition: 'base' | 'dlc') => new RegExp(`^\\s*${edition}Name\\s*=\\s*\\{\\s*(['"\`])(.*?)\\1\\s*\\}`, 'm').exec(raw)?.[2].trim() ?? '';
    if (!written('base') && !written('dlc')) return [];
    const [base, dlc] = [read('base'), read('dlc')];
    if (!base || !dlc) return [{ level: 'error', message: 'baseName / dlcName 要两项都写、且为非空字符串，附诗总览表才会按版本拆行' }];
    if (base === dlc) return [{ level: 'warning', message: `baseName 与 dlcName 都是「${base}」，两版名称相同时不用写` }];
    return [];
}

/**
 * 附诗本地化已下沉到每首附诗：单首写 baseLocalization / dlcLocalization，
 * 多首写在各形态的 localization 里。顶层的 poemLocalization 不再使用。
 */
export function checkLegacyPoemLocalization(raw: string): Finding[] {
    return /^\s*poemLocalization\s*=/m.test(raw)
        ? [{ level: 'error', message: '附诗本地化已改为每首一组：单首写 baseLocalization / dlcLocalization，多首写在各自形态的 localization 里' }]
        : [];
}

/**
 * 正文里指向百科 / 日志页面的站内链接，目标页面必须存在。
 * 相对链接按带结尾斜杠的页面地址解析；比较时不区分大小写（线上会把大写地址重定向到小写）。
 * @param knownRoutes 全部内容页面的路径（contentRoute 的结果）
 */
export function checkInternalLinks(raw: string, pageRoute: string, knownRoutes: Set<string>): Finding[] {
    const findings: Finding[] = [];
    const base = new URL(pageRoute, 'https://site.invalid');
    // 同时匹配 MDX 里 JSX 属性字符串中转义的引号，如 introHtml={'<a href=\"../x\">'}
    for (const [, href] of raw.matchAll(/href=\\?["']([^"'\\{}]+)\\?["']/g)) {
        if (/^(https?:|mailto:|#)/.test(href)) continue;
        const path = decodeURIComponent(new URL(href, base).pathname);
        if (!/^\/(projects|blog)\//.test(path)) continue;
        const route = path.toLowerCase().replace(/\/?$/, '/');
        if (!knownRoutes.has(route)) findings.push({ level: 'warning', message: `链接 "${href}" 指向的页面 ${route} 不存在` });
    }
    return findings;
}

export type ProjectSummary = { id: string; title: unknown; tags: unknown };

/**
 * 重名词条的消歧义约定（只针对 projects）：
 * - 多个词条同名时，必须有一个 disambiguation/ 下的同名消歧义页
 * - 被消歧义的原词条不再带 wiki-X 音序标签，音序索引里只列消歧义页，避免出现几个一模一样的标题
 * - 消歧义页本身要带 disambiguation 分类标签
 * 返回的 finding 带上词条 id，由调用方映射回文件路径。
 */
export function checkDisambiguation(projects: ProjectSummary[]): Array<Finding & { id: string }> {
    const findings: Array<Finding & { id: string }> = [];
    const tagsOf = (p: ProjectSummary): string[] => (Array.isArray(p.tags) ? p.tags.filter((t): t is string => typeof t === 'string') : []);
    const isDisambiguation = (p: ProjectSummary) => p.id.startsWith('disambiguation/');

    const disambiguationTitles = new Set<string>();
    for (const p of projects.filter(isDisambiguation)) {
        if (typeof p.title === 'string') disambiguationTitles.add(p.title);
        if (!tagsOf(p).includes('disambiguation')) {
            findings.push({ id: p.id, level: 'warning', message: '消歧义页缺少分类标签 "disambiguation"' });
        }
    }

    const byTitle = new Map<string, ProjectSummary[]>();
    for (const p of projects) {
        if (isDisambiguation(p) || typeof p.title !== 'string') continue;
        byTitle.set(p.title, [...(byTitle.get(p.title) ?? []), p]);
    }

    for (const [title, group] of byTitle) {
        if (group.length < 2) continue;
        const ids = group.map((p) => p.id).join('、');
        for (const p of group) {
            if (!disambiguationTitles.has(title)) {
                findings.push({
                    id: p.id,
                    level: 'warning',
                    message: `标题「${title}」有多个同名词条（${ids}），需要在 disambiguation/ 下新建同名消歧义页`
                });
            }
            if (tagsOf(p).some(isPinyinIndexTag)) {
                findings.push({ id: p.id, level: 'warning', message: `重名词条「${title}」不应带 wiki-X 音序标签，音序索引只列消歧义页` });
            }
        }
    }
    return findings;
}

type ClassTreeCardShape = { root: string; mid: string[]; high: { name: string; col: number }[]; links: { from: string[]; to: string[] }[] };

/**
 * 兵种树卡片（src/data/class-tree.ts）与兵种词条数据的一致性：
 * - 词条 parents / upgrades 双向一致
 * - 图上每条线都是词条里的转职关系，词条里每条转职关系至少在一张卡片里画出
 * - 卡片自身结构合法（兵种存在、连线两端在对应行、列号不越界不重复）
 * @param classes 兵种词条标题 → 本传转职关系
 */
export function checkClassTree(cards: ClassTreeCardShape[], classes: Map<string, Pick<ClassRelations, 'parents' | 'upgrades'>>): Finding[] {
    const findings: Finding[] = [];
    const warn = (message: string) => findings.push({ level: 'warning', message });
    const key = (from: string, to: string) => `${from} → ${to}`;

    // 词条数据：两个方向各自登记，并检查是否对称
    const dataEdges = new Set<string>();
    for (const [name, { parents, upgrades }] of classes) {
        for (const p of parents) {
            dataEdges.add(key(p, name));
            if (classes.has(p) && !classes.get(p)!.upgrades.includes(name)) warn(`「${name}」的前置有「${p}」，但「${p}」的可转职兵种里没有「${name}」`);
        }
        for (const u of upgrades) {
            dataEdges.add(key(name, u));
            if (classes.has(u) && !classes.get(u)!.parents.includes(name)) warn(`「${name}」的可转职兵种有「${u}」，但「${u}」的前置里没有「${name}」`);
        }
    }

    const drawnEdges = new Set<string>();
    for (const card of cards) {
        const where = `兵种树「${card.root}」卡片`;
        const midSet = new Set(card.mid);
        const highNames = new Set(card.high.map((h) => h.name));
        for (const name of [card.root, ...card.mid, ...card.high.map((h) => h.name)]) {
            if (!classes.has(name)) warn(`${where}：「${name}」不是已有的兵种词条`);
        }
        if (midSet.size !== card.mid.length || highNames.size !== card.high.length) warn(`${where}：同一行里有重复的兵种`);
        const cols = card.high.map((h) => h.col);
        if (new Set(cols).size !== cols.length) warn(`${where}：第三行有重复的列号`);
        for (const h of card.high) {
            if (!Number.isInteger(h.col) || h.col < 0 || h.col >= card.mid.length) warn(`${where}：「${h.name}」的列号 ${h.col} 超出第二行范围`);
        }

        const cardEdges = card.mid.map((m) => [card.root, m] as const);
        const linkedHigh = new Set<string>();
        for (const link of card.links) {
            for (const from of link.from) {
                if (!midSet.has(from)) warn(`${where}：连线起点「${from}」不在第二行`);
                for (const to of link.to) {
                    if (!highNames.has(to)) warn(`${where}：连线终点「${to}」不在第三行`);
                    cardEdges.push([from, to]);
                    linkedHigh.add(to);
                }
            }
        }
        for (const h of card.high) {
            if (!linkedHigh.has(h.name)) warn(`${where}：「${h.name}」没有任何连线`);
        }
        for (const [from, to] of cardEdges) {
            const k = key(from, to);
            drawnEdges.add(k);
            if (!dataEdges.has(k)) warn(`${where}：画了「${k}」，但兵种词条里没有这条转职关系`);
        }
    }

    for (const k of dataEdges) {
        if (!drawnEdges.has(k)) warn(`兵种词条里有转职关系「${k}」，但兵种树（src/data/class-tree.ts）没有画出`);
    }
    return findings;
}

export type TraitLineageEntry = {
    file: string;
    title: string;
    base: TraitLineageProps;
    dlc: TraitLineageProps;
    /** 地域特性不参与个人特性谱系 */
    regional: boolean;
};

const LINEAGE_EDITIONS = [
    { key: 'base', label: '本传', lineageKey: 'lineage', rankKey: 'rank' },
    { key: 'dlc', label: '星命诀', lineageKey: 'dlcLineage', rankKey: 'dlcRank' }
] as const;

/**
 * 特性词条的谱系（lineage / rank、dlcLineage / dlcRank）：
 * - 两个属性要成对出现、档位从 1 起、族名在 src/data/trait-lineages.ts 登记过 → error
 * - 地域特性写了谱系 → error
 * - 同一版本、同一族里档位重复或缺号 → error
 * - 族只有一个成员、登记过的族没有任何词条使用 → warning
 */
export function checkTraitLineages(entries: readonly TraitLineageEntry[], registered: readonly string[]): Array<Finding & { file: string }> {
    const findings: Array<Finding & { file: string }> = [];
    const push = (file: string, level: Finding['level'], message: string) => findings.push({ file, level, message });
    const registeredSet = new Set(registered);
    /** 「版本 + 族」→ 档位 → 词条标题 */
    const familyRanks = new Map<string, Map<number, string[]>>();
    /** 族名 → 成员词条标题（本传与星命诀合并，用于单成员提示） */
    const familyTitles = new Map<string, Set<string>>();
    /** 族名 → 用于报错定位的文件 */
    const familyFile = new Map<string, string>();
    /** 「版本 + 族」→ 用于报错定位的文件 */
    const familyFiles = new Map<string, string>();

    for (const entry of entries) {
        for (const edition of LINEAGE_EDITIONS) {
            const props = entry[edition.key];
            const where = `${edition.label}谱系`;
            if (props.hasLineage !== props.hasRank) {
                push(entry.file, 'error', `${where}：${edition.lineageKey} 与 ${edition.rankKey} 要成对出现`);
                continue;
            }
            if (props.hasLineage && !props.lineage) push(entry.file, 'error', `${where}：${edition.lineageKey} 不能为空`);
            if (props.hasRank && (props.rank === undefined || !Number.isInteger(props.rank) || props.rank < 1))
                push(entry.file, 'error', `${where}：${edition.rankKey} 要从 1 开始的整数`);
            if (!props.lineage || props.rank === undefined || props.rank < 1) continue;

            if (!registeredSet.has(props.lineage)) push(entry.file, 'error', `${where}：族「${props.lineage}」未登记（见 src/data/trait-lineages.ts）`);
            if (entry.regional) push(entry.file, 'error', `地域特性「${entry.title}」不参与个人特性谱系`);

            const key = `${edition.key}\u0000${props.lineage}`;
            if (!familyFiles.has(key)) familyFiles.set(key, entry.file);
            const ranks = familyRanks.get(key) ?? new Map<number, string[]>();
            ranks.set(props.rank, [...(ranks.get(props.rank) ?? []), entry.title]);
            familyRanks.set(key, ranks);
            const titles = familyTitles.get(props.lineage) ?? new Set<string>();
            titles.add(entry.title);
            familyTitles.set(props.lineage, titles);
            if (!familyFile.has(props.lineage)) familyFile.set(props.lineage, entry.file);
        }
    }

    for (const [key, ranks] of familyRanks) {
        const [editionKey, family] = key.split('\u0000');
        const label = editionKey === 'base' ? '本传' : '星命诀';
        const file = familyFiles.get(key)!;
        for (const [rank, titles] of ranks) {
            if (titles.length > 1) push(file, 'error', `${label}谱系「${family}」的档位 ${rank} 重复：${titles.join('、')}`);
        }
        const max = Math.max(...ranks.keys());
        const missing: number[] = [];
        for (let rank = 1; rank <= max; rank++) if (!ranks.has(rank)) missing.push(rank);
        if (missing.length > 0) push(file, 'error', `${label}谱系「${family}」缺档位 ${missing.join('、')}`);
    }

    for (const [family, titles] of familyTitles) {
        if (titles.size === 1) push(familyFile.get(family)!, 'warning', `谱系「${family}」只有一个成员（${[...titles][0]}），确认是否需要补全档位`);
    }
    for (const name of registered) {
        if (!familyTitles.has(name)) push('src/data/trait-lineages.ts', 'warning', `谱系「${name}」已登记，但没有特性词条使用`);
    }
    return findings;
}

export type TraitReplaceEdge = {
    file: string;
    /** 人物词条标题，用于报错定位 */
    owner: string;
    name: string;
    replaces: string;
};

/**
 * 人物 growthRoutes 里的「特质习得」替代关系：同一族内、新档必须高于旧档。
 * 任何一侧没有本传谱系时无法校验（如「名士 → 玄音」），提示为 warning。
 */
export function checkTraitReplaces(edges: readonly TraitReplaceEdge[], lineages: Readonly<Record<string, TraitLineage>>): Array<Finding & { file: string }> {
    return edges.flatMap((edge): Array<Finding & { file: string }> => {
        const before = lineages[edge.replaces];
        const after = lineages[edge.name];
        const where = `人物「${edge.owner}」的 growthRoutes`;
        if (!before || !after) {
            const missing = [!before && `「${edge.replaces}」`, !after && `「${edge.name}」`].filter(Boolean).join('、');
            return [
                {
                    file: edge.file,
                    level: 'warning',
                    message: `${where}：「${edge.name}」替代「${edge.replaces}」，但${missing}没有本传谱系，无法校验同族与档位`
                }
            ];
        }
        if (before.lineage !== after.lineage) {
            return [
                {
                    file: edge.file,
                    level: 'error',
                    message: `${where}：「${edge.name}」（${after.lineage}）替代「${edge.replaces}」（${before.lineage}）时跨族，替代应在同族内进行`
                }
            ];
        }
        if (after.rank <= before.rank) {
            return [
                {
                    file: edge.file,
                    level: 'error',
                    message: `${where}：「${edge.name}」是${after.lineage}第 ${after.rank} 档，替代第 ${before.rank} 档的「${edge.replaces}」时档位没有提高`
                }
            ];
        }
        return [];
    });
}
