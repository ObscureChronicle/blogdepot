import { CHEST_TABLE, EXP_BY_RARITY, GOLD_PACK_MILESTONE, LEVEL_EXP } from '../data/gacha-config.ts';
import { recordChestOpen } from './gacha-stats.ts';
import type { GachaCard, GachaSave, PackKey, Rarity } from './gacha-types.ts';

export interface ExpResult {
    save: GachaSave;
    /** 本次结算获得的经验 */
    expGained: number;
    levelsGained: number;
    chestsGained: number;
    goldGained: number;
    levelBefore: number;
    levelAfter: number;
}

/** 单张卡给的经验 */
export function expForRarity(rarity: Rarity): number {
    return EXP_BY_RARITY[rarity] ?? 0;
}

/** 一组卡（含重复卡）给的经验 */
export function expFromCards(cards: GachaCard[]): number {
    return cards.reduce((sum, card) => sum + expForRarity(card.rarity), 0);
}

/** 下一份黄金包所在的等级 */
export function nextGoldLevel(level: number): number {
    return (Math.floor(level / GOLD_PACK_MILESTONE) + 1) * GOLD_PACK_MILESTONE;
}

/**
 * 结算经验：每满 LEVEL_EXP 升 1 级并掉 1 个清议；
 * 每跨过 GOLD_PACK_MILESTONE 的倍数再送 1 个黄金包。
 */
export function applyExp(save: GachaSave, exp: number): ExpResult {
    const expGained = Math.max(0, Math.floor(exp));
    const levelBefore = save.level.lv;
    let lv = levelBefore;
    let progress = save.level.exp + expGained;
    let levelsGained = 0;
    let goldGained = 0;

    while (progress >= LEVEL_EXP) {
        progress -= LEVEL_EXP;
        lv += 1;
        levelsGained += 1;
        if (lv % GOLD_PACK_MILESTONE === 0) goldGained += 1;
    }

    const packs = goldGained > 0 ? { ...save.packs, 'gold:1': (save.packs['gold:1'] ?? 0) + goldGained } : save.packs;

    return {
        save: {
            ...save,
            level: { lv, exp: progress },
            chests: save.chests + levelsGained,
            packs
        },
        expGained,
        levelsGained,
        chestsGained: levelsGained,
        goldGained,
        levelBefore,
        levelAfter: lv
    };
}

/** 按清议掉落表抽一个包裹；rng 返回 [0, 1) */
export function rollChest(rng: () => number = Math.random): PackKey {
    const total = CHEST_TABLE.reduce((sum, row) => sum + row.weight, 0);
    let roll = rng() * total;
    for (const row of CHEST_TABLE) {
        roll -= row.weight;
        if (roll < 0) return row.pack;
    }
    return CHEST_TABLE[CHEST_TABLE.length - 1].pack;
}

export interface ChestResult {
    save: GachaSave;
    pack: PackKey;
}

/** 开 1 个清议；没有清议时返回 null */
export function openChest(save: GachaSave, rng: () => number = Math.random): ChestResult | null {
    if (save.chests <= 0) return null;
    const pack = rollChest(rng);
    return {
        save: recordChestOpen(
            {
                ...save,
                chests: save.chests - 1,
                packs: { ...save.packs, [pack]: (save.packs[pack] ?? 0) + 1 }
            },
            1
        ),
        pack
    };
}

export interface ChestBatchResult {
    save: GachaSave;
    count: number;
    /** 各类包裹开出的数量 */
    gained: Partial<Record<PackKey, number>>;
}

/** 一次开完所有清议 */
export function openAllChests(save: GachaSave, rng: () => number = Math.random): ChestBatchResult {
    let current = save;
    let count = 0;
    const gained: Partial<Record<PackKey, number>> = {};
    while (current.chests > 0) {
        const result = openChest(current, rng);
        if (!result) break;
        current = result.save;
        count += 1;
        gained[result.pack] = (gained[result.pack] ?? 0) + 1;
    }
    return { save: current, count, gained };
}
