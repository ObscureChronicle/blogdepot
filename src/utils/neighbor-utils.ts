// 详情页「上一篇 / 下一篇」相关的纯函数。不导入 astro:content 运行时，
// 因此可以直接用 node:test 测试。
import { isPinyinIndexTag, SLUG_TAG_MAP } from './data-utils.ts';
import { sortPostsByTitlePinyin } from './sort-by-pinyin.ts';
import { isOverviewPage } from './wiki-link-parser.ts';

export type WithNeighbors<T> = { item: T; prev: T | null; next: T | null };

/** 给已排好序的列表中每一项配上前后相邻项：prev 是列表中的前一项，next 是后一项 */
export function withNeighbors<T>(sorted: T[]): WithNeighbors<T>[] {
    return sorted.map((item, index) => ({
        item,
        prev: index > 0 ? sorted[index - 1] : null,
        next: index < sorted.length - 1 ? sorted[index + 1] : null
    }));
}

/** 按 keyFn 分组，组的顺序与组内顺序都保持输入时的先后 */
export function groupBy<T>(items: T[], keyFn: (item: T) => string): Map<string, T[]> {
    const groups = new Map<string, T[]>();
    for (const item of items) {
        const key = keyFn(item);
        const group = groups.get(key) ?? [];
        group.push(item);
        groups.set(key, group);
    }
    return groups;
}

/** 百科词条的分类：第一个非 wiki-X 拼音索引标签；没有分类标签时退回词条 id，自成一组 */
export function getProjectCategory(entry: { id: string; data: { tags: string[] } }): string {
    return entry.data.tags.find((tag) => !isPinyinIndexTag(tag)) ?? entry.id;
}

/** 词条分类的中文显示名（与 /tags/ 页一致，如 'biography' → '人物'）；分类标签未登记时返回 null */
export function getProjectCategoryName(entry: { id: string; data: { tags: string[] } }): string | null {
    return SLUG_TAG_MAP[getProjectCategory(entry)] ?? null;
}

/** 词条是不是分类的总览页：按 id 的最后一段（文件名）判断，规则见 isOverviewPage */
export function isOverviewProject(entry: { id: string }): boolean {
    return isOverviewPage(entry.id.split('/').pop() ?? '');
}

/**
 * 分类内的词条顺序：总览页排在最前，其余按标题拼音；总览有多篇时彼此也按拼音。
 * 分类标签页的列表和词条页的上一篇 / 下一篇共用，保证两处顺序一致。
 */
export function sortProjectsOverviewFirst<T extends { id: string; data: { title?: string } }>(entries: T[]): T[] {
    const sorted = sortPostsByTitlePinyin(entries);
    return [...sorted.filter(isOverviewProject), ...sorted.filter((entry) => !isOverviewProject(entry))];
}

/** 词条 id 的最后一段（文件名），转小写：构建时的 id 会被小写化，总览里的链接则保留原文件名的大小写 */
function entrySlug(entry: { id: string }): string {
    return (entry.id.split('/').pop() ?? '').toLowerCase();
}

/**
 * 总览正文里按书写顺序列出的同级词条：取 `href="../xxx/"` 或 `](../xxx/)` 的 xxx，转小写，去重保留首次出现。
 */
export function parseOverviewLinkOrder(body: string): string[] {
    const slugs = [...body.matchAll(/(?:href\s*=\s*["']|\]\()\.\.\/([^/"'()\s]+)\/?["')]/g)].map((m) => m[1].toLowerCase());
    return [...new Set(slugs)];
}

/**
 * 按总览页列出的顺序排列有先后的分类（如关卡按剧情顺序）：每篇总览后面紧跟它依次列出的词条，
 * 总览之间的先后同 sortProjectsOverviewFirst；同一词条被多篇总览列出时只取第一次，
 * 没被任何总览列出的词条按拼音排在最后。
 */
export function sortProjectsByOverviewOrder<T extends { id: string; body?: string; data: { title?: string } }>(entries: T[]): T[] {
    const sorted = sortProjectsOverviewFirst(entries);
    const bySlug = new Map(sorted.filter((entry) => !isOverviewProject(entry)).map((entry) => [entrySlug(entry), entry]));
    const result: T[] = [];
    for (const overview of sorted.filter(isOverviewProject)) {
        result.push(overview);
        for (const slug of parseOverviewLinkOrder(overview.body ?? '')) {
            const entry = bySlug.get(slug);
            if (!entry) continue;
            result.push(entry);
            bySlug.delete(slug);
        }
    }
    // Map 保持插入顺序，剩下的仍是拼音序
    return [...result, ...bySlug.values()];
}

/** 上一篇 / 下一篇按总览顺序（而非拼音）串起来的分类 */
const OVERVIEW_ORDERED_CATEGORIES = new Set(['stage']);

/** 词条页上一篇 / 下一篇用的分类内顺序：关卡按总览列出的剧情顺序，其余分类总览在前、按拼音 */
export function sortProjectsForNeighbors<T extends { id: string; body?: string; data: { title?: string } }>(category: string, entries: T[]): T[] {
    return OVERVIEW_ORDERED_CATEGORIES.has(category) ? sortProjectsByOverviewOrder(entries) : sortProjectsOverviewFirst(entries);
}

/**
 * 词条页 <title> 用的标题：带上分类以区分同名词条（如「陈到 · 人物」）。
 * 没有分类名、或分类名与标题相同（如「参考文献」词条的分类也叫参考文献）时保持原标题，避免重复。
 */
export function formatProjectTitle(title: string, categoryName: string | null): string {
    return categoryName && categoryName !== title ? `${title} · ${categoryName}` : title;
}

/** 按名单顺序取出重点词条；名单里有找不到的 id 时抛错，让构建失败而不是悄悄少显示一条 */
export function pickFeaturedProjects<T extends { id: string }>(ids: string[], entries: T[]): T[] {
    const byId = new Map(entries.map((entry) => [entry.id, entry]));
    const missing = ids.filter((id) => !byId.has(id));
    if (missing.length > 0) {
        throw new Error(`featuredProjects 中有不存在的词条：${missing.join('、')}（请检查 src/data/site-config.ts）`);
    }
    return ids.map((id) => byId.get(id) as T);
}
