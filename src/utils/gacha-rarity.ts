import { BASE_RARITY_THRESHOLDS, CARD_RARITY_OVERRIDES, SCORE_STAT_INDEXES } from '../data/gacha-config.ts';
import { RARITY_ORDER, type Rarity } from './gacha-types.ts';

/** 四维之和：统御 + 武勇 + 智略 + 魅力，气运不参与 */
export function scoreFourStats(data: number[]): number {
    return SCORE_STAT_INDEXES.reduce<number>((sum, index) => sum + (data[index] ?? 0), 0);
}

/** 单个形态的基础档位（未做多形态升降） */
export function baseRarity(score: number): Rarity {
    if (score >= BASE_RARITY_THRESHOLDS.ur) return 'UR';
    if (score >= BASE_RARITY_THRESHOLDS.ssr) return 'SSR';
    return 'SR';
}

function shiftRarity(rarity: Rarity, delta: number): Rarity {
    const min = RARITY_ORDER.indexOf('SR');
    const max = RARITY_ORDER.indexOf('UR');
    const index = Math.min(max, Math.max(min, RARITY_ORDER.indexOf(rarity) + delta));
    return RARITY_ORDER[index];
}

/**
 * 一个有多形态人物的各形态档位：
 * 数值最高的第一个形态提一档（封顶 UR），其余形态降一档（下限 SR）。
 * 只有一个形态时保持基础档位。
 */
export function adjustFormRarities(scores: number[]): Rarity[] {
    const base = scores.map(baseRarity);
    if (scores.length <= 1) return base;

    const highest = Math.max(...scores);
    const highestIndex = scores.indexOf(highest);
    return base.map((rarity, index) => shiftRarity(rarity, index === highestIndex ? 1 : -1));
}

/** 应用人工覆盖；首版 CARD_RARITY_OVERRIDES 为空 */
export function applyRarityOverride(cardId: string, rarity: Rarity, overrides: Record<string, Rarity> = CARD_RARITY_OVERRIDES): Rarity {
    return overrides[cardId] ?? rarity;
}
