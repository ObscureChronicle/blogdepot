/**
 * 特质排序：地域 → 顶级 → 专属 → 一般 → 负面
 *
 * 地域特性由 trait-meta.ts 的 region 识别；其余按词条 level 分级（1 顶级、2 专属、3 负面、不设为一般），
 * 带 * 的强化别名按专属处理。同档内保持传入顺序（稳定排序），不引入拼音。
 * 只依赖 trait-meta.ts，浏览器端组件（Table_Traits.jsx、TraitChips.tsx）可以直接导入。
 */
import { TRAIT_MAP } from '../data/trait-meta.ts';

/** 档次，数值越小越靠前 */
export const TRAIT_TIER = {
    region: 0,
    top: 1,
    special: 2,
    ordinary: 3,
    bad: 4
} as const;

export type TraitTier = (typeof TRAIT_TIER)[keyof typeof TRAIT_TIER];

/** 单个特质的档次；levels 是特性名 → 词条 level 的映射（见 trait-levels.ts） */
export function traitTier(trait: string, levels: Record<string, number> = {}): TraitTier {
    if (TRAIT_MAP[trait]?.region) return TRAIT_TIER.region;
    if (trait.endsWith('*')) return TRAIT_TIER.special;
    const level = levels[trait];
    if (level === 1) return TRAIT_TIER.top;
    if (level === 2) return TRAIT_TIER.special;
    if (level === 3) return TRAIT_TIER.bad;
    return TRAIT_TIER.ordinary;
}

/** 按档次稳定排序，返回新数组；同档内保持原下标顺序 */
export function sortTraits<T extends string>(traits: readonly T[], levels: Record<string, number> = {}): T[] {
    return traits
        .map((trait, index) => ({ trait, index, tier: traitTier(trait, levels) }))
        .sort((a, b) => a.tier - b.tier || a.index - b.index)
        .map(({ trait }) => trait);
}
