import {
    BASE_RARITY_RULES,
    CARD_RARITY_OVERRIDES,
    SCORE_STAT_INDEXES,
    TRAIT_SCORE_BY_LEVEL,
    TRAIT_SCORE_DEFAULT,
    TRAIT_SCORE_ENHANCED
} from '../data/gacha-config.ts';
import type { Rarity } from './gacha-types.ts';

/** 四维之和：统御 + 武勇 + 智略 + 魅力，气运不参与；只用来挑多形态人物里数值最高的形态 */
export function scoreFourStats(data: number[]): number {
    return SCORE_STAT_INDEXES.reduce<number>((sum, index) => sum + (data[index] ?? 0), 0);
}

/** 胆识 + 冷静；没有 data2 的形态按 0 计 */
export function scoreSecondaryStats(data2?: number[]): number {
    return (data2 ?? []).reduce<number>((sum, value) => sum + value, 0);
}

/** 特性名归一化：去掉强化别名的星号 */
export function normalizeTraitName(name: string): string {
    return name.replace(/\*+$/, '');
}

/**
 * 特质分：按 trait-meta 的 level 加权，没有 level（或等级表里没有）的普通特性记 1 分；
 * 带 * 的强化别名按专属计分（对应词条不设 level，颜色由 trait-meta 的 Super 配色给出）。
 */
export function traitScore(traits: readonly string[], traitLevels: Record<string, number> = {}): number {
    return traits.reduce((sum, trait) => {
        if (trait.endsWith('*')) return sum + TRAIT_SCORE_ENHANCED;
        const level = traitLevels[trait];
        return sum + (level === undefined ? TRAIT_SCORE_DEFAULT : (TRAIT_SCORE_BY_LEVEL[level] ?? TRAIT_SCORE_DEFAULT));
    }, 0);
}

/** 单个形态的基础档位（未做多形态降档）：胆识+冷静与特质分按 BASE_RARITY_RULES 定档，都不满足为 R */
export function baseRarity(secondary: number, traits: number): Rarity {
    for (const rule of BASE_RARITY_RULES) {
        if (rule.conditions.some((condition) => secondary >= condition.secondary && traits >= condition.traits)) return rule.rarity;
    }
    return 'R';
}

/**
 * 一个有多形态人物的各形态档位：
 * 四维之和最高的第一个形态保持原档；其余形态只有算成 UR 时降到 SSR，其他档位原样保留。
 * 只有一个形态时保持基础档位。
 */
export function adjustFormRarities(rarities: Rarity[], scores: number[]): Rarity[] {
    if (rarities.length <= 1) return rarities;
    const highestIndex = scores.indexOf(Math.max(...scores));
    return rarities.map((rarity, index) => (index !== highestIndex && rarity === 'UR' ? 'SSR' : rarity));
}

/** 应用人工覆盖；首版 CARD_RARITY_OVERRIDES 为空 */
export function applyRarityOverride(cardId: string, rarity: Rarity, overrides: Record<string, Rarity> = CARD_RARITY_OVERRIDES): Rarity {
    return overrides[cardId] ?? rarity;
}
