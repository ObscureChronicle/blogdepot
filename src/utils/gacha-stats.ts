import { HISTORY_LIMIT, PACK_TYPES } from '../data/gacha-config.ts';
import { dayKey } from './gacha-date.ts';
import { RARITY_ORDER, type DrawHistoryEntry, type DrawOutcome, type GachaSave, type GachaStats, type PackKey, type Rarity } from './gacha-types.ts';

/** 空的统计结构 */
export function emptyStats(): GachaStats {
    return {
        packsOpened: 0,
        packCounts: {
            'base:3': 0,
            'rare:3': 0,
            'elite:3': 0,
            'gold:1': 0
        },
        rarityPulls: { N: 0, R: 0, SR: 0, SSR: 0, UR: 0 },
        tenPulls: 0,
        goldPacks: 0,
        rarePacks: 0,
        twin: 0,
        hot: 0,
        hotMax: 0,
        nightPacks: 0,
        dawnPacks: 0,
        streak: 0,
        lastPackDay: '',
        shelfClaims: 0,
        dailyClaims: 0,
        giftPacks: 0,
        exchanges: 0,
        jadeEarned: 0,
        chestsOpened: 0
    };
}

function isAtLeastSr(rarity: Rarity): boolean {
    return RARITY_ORDER.indexOf(rarity) >= RARITY_ORDER.indexOf('SR');
}

/**
 * 有效连续天数：streak 只在开包时更新，隔了整天没开包也不会自动归零，
 * 所以展示与里程统计前要先按最后开包日期判断是否中断（只认今天或昨天）。
 */
export function effectiveStreak(stats: GachaStats, now: number = Date.now()): number {
    if (stats.streak <= 0) return 0;
    const today = dayKey(now);
    if (stats.lastPackDay === today) return stats.streak;
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    return stats.lastPackDay === dayKey(yesterday.getTime()) ? stats.streak : 0;
}

/** 记录一次开包：包裹计数、稀有度出货、双黄、连续 R+、时段、连续天数与抽卡记录 */
export function recordPack(save: GachaSave, packKey: PackKey, outcomes: DrawOutcome[], now: number): GachaSave {
    const stats: GachaStats = {
        ...save.stats,
        packCounts: { ...save.stats.packCounts, [packKey]: (save.stats.packCounts[packKey] ?? 0) + 1 },
        rarityPulls: { ...save.stats.rarityPulls }
    };
    stats.packsOpened += 1;
    if (PACK_TYPES[packKey].size === 3) stats.tenPulls += 1;
    if (packKey === 'gold:1') stats.goldPacks += 1;
    if (packKey === 'rare:3' || packKey === 'elite:3') stats.rarePacks += 1;

    const entries: DrawHistoryEntry[] = [];
    for (const outcome of outcomes) {
        stats.rarityPulls[outcome.card.rarity] += 1;
        stats.jadeEarned += outcome.jadeGained;
        entries.push({ cardId: outcome.card.id, rarity: outcome.card.rarity, pack: packKey, at: now });
    }

    if (outcomes.filter((outcome) => isAtLeastSr(outcome.card.rarity)).length >= 2) stats.twin += 1;

    if (outcomes.length > 0 && outcomes.every((outcome) => outcome.card.rarity === 'N')) {
        stats.hot = 0;
    } else if (outcomes.length > 0) {
        stats.hot += 1;
        stats.hotMax = Math.max(stats.hotMax, stats.hot);
    }

    const hour = new Date(now).getHours();
    if (hour < 5) stats.nightPacks += 1;
    else if (hour < 8) stats.dawnPacks += 1;

    const today = dayKey(now);
    if (stats.lastPackDay !== today) {
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        stats.streak = stats.lastPackDay === dayKey(yesterday.getTime()) ? stats.streak + 1 : 1;
        stats.lastPackDay = today;
    }

    return { ...save, stats, history: [...save.history, ...entries].slice(-HISTORY_LIMIT) };
}

export function recordChestOpen(save: GachaSave, count: number): GachaSave {
    if (count <= 0) return save;
    return { ...save, stats: { ...save.stats, chestsOpened: save.stats.chestsOpened + count } };
}

export function recordExchange(save: GachaSave): GachaSave {
    return { ...save, stats: { ...save.stats, exchanges: save.stats.exchanges + 1 } };
}

export function recordShelfClaim(save: GachaSave): GachaSave {
    return { ...save, stats: { ...save.stats, shelfClaims: save.stats.shelfClaims + 1 } };
}

export function recordDailyClaim(save: GachaSave): GachaSave {
    return { ...save, stats: { ...save.stats, dailyClaims: save.stats.dailyClaims + 1 } };
}

/** 举孝廉一次可能领到多个包，按包裹数累计 */
export function recordBaseSupply(save: GachaSave, count: number): GachaSave {
    if (count <= 0) return save;
    return { ...save, stats: { ...save.stats, giftPacks: save.stats.giftPacks + count } };
}
