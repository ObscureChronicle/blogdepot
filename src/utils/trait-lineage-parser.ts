/**
 * 特性词条谱系的解析逻辑（纯函数）
 *
 * 谱系写在特性词条 MDX 的布局标签上（如 `<TraitWiki lineage={'出车系'} rank={1} />`），
 * 本传用 lineage / rank，星命诀用 dlcLineage / dlcRank。构建期索引在 trait-levels.ts；
 * 这里不依赖 import.meta.glob，可以直接用 node:test 测试。
 */
import type { TraitLineage } from '../data/trait-lineages.ts';

export type TraitLineageProps = {
    /** 是否写了 lineage / dlcLineage 属性（值是否合法另算） */
    hasLineage: boolean;
    /** 是否写了 rank / dlcRank 属性 */
    hasRank: boolean;
    lineage?: string;
    rank?: number;
};

/** 从词条原文抽出某一版的谱系；两个属性各自判断是否写了 */
export function extractTraitLineage(raw: string, edition: 'base' | 'dlc' = 'base'): TraitLineageProps {
    const lineageKey = edition === 'dlc' ? 'dlcLineage' : 'lineage';
    const rankKey = edition === 'dlc' ? 'dlcRank' : 'rank';
    const lineageMatch = raw.match(new RegExp(`\\b${lineageKey}\\s*=\\s*(?:\\{\\s*)?(['"])(.*?)\\1(?:\\s*\\})?`));
    const rankMatch = raw.match(new RegExp(`\\b${rankKey}\\s*=\\s*\\{\\s*(\\d+)\\s*\\}`));
    return {
        hasLineage: lineageMatch !== null,
        hasRank: rankMatch !== null,
        lineage: lineageMatch?.[2].trim() || undefined,
        rank: rankMatch ? Number(rankMatch[1]) : undefined
    };
}

/**
 * 建立「特性名 → 谱系」映射：链接到同一词条的别名自动继承（如「豪桀*」跟「豪桀」同族同档）。
 * @param entries 词条文件名 slug 与原文
 * @param links 特性名（含别名）→ 词条地址，如 '/projects/trait/haojie/'
 */
export function buildTraitLineageMaps(
    entries: ReadonlyArray<{ slug: string; raw: string }>,
    links: Readonly<Record<string, string>>
): { base: Record<string, TraitLineage>; dlc: Record<string, TraitLineage> } {
    const bySlug: { base: Record<string, TraitLineage>; dlc: Record<string, TraitLineage> } = { base: {}, dlc: {} };
    for (const { slug, raw } of entries) {
        for (const edition of ['base', 'dlc'] as const) {
            const { lineage, rank } = extractTraitLineage(raw, edition);
            if (lineage && rank !== undefined) bySlug[edition][slug] = { lineage, rank };
        }
    }

    const maps: { base: Record<string, TraitLineage>; dlc: Record<string, TraitLineage> } = { base: {}, dlc: {} };
    for (const [name, link] of Object.entries(links)) {
        const slug = link.match(/\/projects\/trait\/([^/]+)\/$/)?.[1];
        if (!slug) continue;
        for (const edition of ['base', 'dlc'] as const) {
            const info = bySlug[edition][slug];
            if (info) maps[edition][name] = info;
        }
    }
    return maps;
}
