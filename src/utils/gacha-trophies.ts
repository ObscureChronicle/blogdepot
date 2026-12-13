import { PEAK_STAT_THRESHOLD } from '../data/gacha-config.ts';
import { TROPHY_EXP_BY_GRADE, TROPHY_TRACKS } from '../data/gacha-trophies.ts';
import { applyExp } from './gacha-level.ts';
import { effectiveStreak } from './gacha-stats.ts';
import { RARITY_ORDER, type GachaCard, type GachaSave, type TrophyGain, type TrophyStats, type TrophyTrack } from './gacha-types.ts';

/** 统计一条里程轨道当前已达成的里程碑数 */
export function countReached(track: TrophyTrack, stats: TrophyStats): number {
    return track.steps.filter((step) => stats[track.metric] >= step.goal).length;
}

/** 把存档与卡池汇总成奖杯统计 */
export function buildTrophyStats(cards: GachaCard[], save: GachaSave, now: number = Date.now()): TrophyStats {
    const ownedCards = cards.filter((card) => (save.owned[card.id] ?? 0) > 0);
    const rarity = { N: 0, R: 0, SR: 0, SSR: 0, UR: 0 };
    const traits = new Set<string>();
    const classNames = new Set<string>();
    const forms = new Map<string, number>();
    let baseChars = 0;
    let dlcChars = 0;
    let classCards = 0;
    let peak = 0;

    for (const card of ownedCards) {
        rarity[card.rarity] += 1;
        if (card.edition === 'base') baseChars += 1;
        if (card.edition === 'dlc') dlcChars += 1;
        if (card.kind === 'class') classCards += 1;
        if ((card.data ?? []).some((value) => value >= PEAK_STAT_THRESHOLD)) peak += 1;
        for (const trait of card.traits ?? []) traits.add(trait.replace(/\*$/, ''));
        for (const name of card.classNames ?? []) classNames.add(name);
        if (card.kind === 'character' && card.id.startsWith('bio:')) {
            const slug = card.id.split(':')[1];
            if (slug) forms.set(slug, (forms.get(slug) ?? 0) + 1);
        }
    }

    const stats: TrophyStats = {
        packsOpened: save.stats.packsOpened,
        cards: ownedCards.length,
        level: save.level.lv,
        n: rarity.N,
        r: rarity.R,
        sr: rarity.SR,
        ssr: rarity.SSR,
        ur: rarity.UR,
        rainbow: RARITY_ORDER.filter((item) => rarity[item] > 0).length,
        baseChars,
        dlcChars,
        classCards,
        traits: traits.size,
        multiform: [...forms.values()].filter((count) => count > 1).length,
        peak,
        tenPulls: save.stats.tenPulls,
        goldPacks: save.stats.goldPacks,
        rarePacks: save.stats.rarePacks,
        twin: save.stats.twin,
        hotMax: save.stats.hotMax,
        nightPacks: save.stats.nightPacks,
        dawnPacks: save.stats.dawnPacks,
        streak: effectiveStreak(save.stats, now),
        shelfClaims: save.stats.shelfClaims,
        dailyClaims: save.stats.dailyClaims,
        giftPacks: save.stats.giftPacks,
        exchanges: save.stats.exchanges,
        jadeEarned: save.stats.jadeEarned,
        chestsOpened: save.stats.chestsOpened,
        kinds: Object.values(save.stats.packCounts).filter((count) => count > 0).length,
        favorites: ownedCards.filter((card) => save.favorites.includes(card.id)).length,
        total: 0
    };

    stats.total = TROPHY_TRACKS.filter((track) => track.id !== 'total').reduce((sum, track) => sum + countReached(track, stats), 0);
    return stats;
}

/** 已领取的奖杯总数；「里程」轨道汇总的正是其它轨道，本身不计入总数 */
export function trophyCount(save: GachaSave): number {
    return Object.entries(save.trophies).reduce((sum, [trackId, count]) => (trackId === 'total' ? sum : sum + count), 0);
}

export interface TrophySettlement {
    save: GachaSave;
    gains: TrophyGain[];
    expGained: number;
    levelsGained: number;
    chestsGained: number;
    goldGained: number;
    levelBefore: number;
    levelAfter: number;
    stats: TrophyStats;
}

/**
 * 结算奖杯：对比各轨道已达成的阶梯与存档已领取的阶梯，
 * 新达成的阶梯按等级发放经验；经验可能继续触发等级奖杯，因此循环到稳定。
 */
export function settleTrophies(cards: GachaCard[], save: GachaSave): TrophySettlement {
    const levelBefore = save.level.lv;
    const chestsBefore = save.chests;
    const goldBefore = save.packs['gold:1'] ?? 0;
    const seen = { ...save.trophies };
    const gains: TrophyGain[] = [];
    let current = save;
    let expGained = 0;
    let levelsGained = 0;
    let changed = true;
    let guard = 0;

    while (changed && guard < 20) {
        guard += 1;
        changed = false;
        const stats = buildTrophyStats(cards, current);
        for (const track of TROPHY_TRACKS) {
            const reached = countReached(track, stats);
            const previous = seen[track.id] ?? 0;
            if (reached <= previous) continue;
            for (let index = previous; index < reached; index++) {
                const step = track.steps[index];
                if (!step) continue;
                const exp = TROPHY_EXP_BY_GRADE[step.grade];
                gains.push({ trackId: track.id, name: track.name, goal: step.goal, grade: step.grade, exp });
                expGained += exp;
                const applied = applyExp(current, exp);
                current = applied.save;
                levelsGained += applied.levelsGained;
            }
            seen[track.id] = reached;
            changed = true;
        }
    }

    current = { ...current, trophies: seen };
    return {
        save: current,
        gains,
        expGained,
        levelsGained,
        chestsGained: current.chests - chestsBefore,
        goldGained: (current.packs['gold:1'] ?? 0) - goldBefore,
        levelBefore,
        levelAfter: current.level.lv,
        stats: buildTrophyStats(cards, current)
    };
}
