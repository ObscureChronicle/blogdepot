import { CHEST_TABLE, EXP_BY_RARITY, GOLD_PACK_MILESTONE, LEVEL_EXP_FACTOR } from '../data/gacha-config.ts';
import { recordChestOpen } from './gacha-stats.ts';
import type { GachaCard, GachaSave, LevelState, PackKey, Rarity } from './gacha-types.ts';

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

/** 升到下一级所需经验：当前等级 × 2（1 级 2 点、2 级 4 点，依次递增） */
export function expToNextLevel(lv: number): number {
    return lv * LEVEL_EXP_FACTOR;
}

interface LevelSettlement {
    level: LevelState;
    levelsGained: number;
    goldGained: number;
}

/** 把经验结算进等级，一次可连升多级；清议与逸群由调用方补发 */
function settleLevel(level: LevelState, extraExp: number): LevelSettlement {
    let lv = level.lv;
    let progress = level.exp + extraExp;
    let levelsGained = 0;
    let goldGained = 0;

    while (progress >= expToNextLevel(lv)) {
        progress -= expToNextLevel(lv);
        lv += 1;
        levelsGained += 1;
        if (lv % GOLD_PACK_MILESTONE === 0) goldGained += 1;
    }

    return { level: { lv, exp: progress }, levelsGained, goldGained };
}

function addGold(packs: Record<PackKey, number>, count: number): Record<PackKey, number> {
    return count > 0 ? { ...packs, 'gold:1': (packs['gold:1'] ?? 0) + count } : packs;
}

/**
 * 结算经验：按「当前等级 × 2」的曲线升级并掉 1 个清议；
 * 每跨过 GOLD_PACK_MILESTONE 的倍数再送 1 个黄金包。
 */
export function applyExp(save: GachaSave, exp: number): ExpResult {
    const expGained = Math.max(0, Math.floor(exp));
    const levelBefore = save.level.lv;
    const settled = settleLevel(save.level, expGained);

    return {
        save: {
            ...save,
            level: settled.level,
            chests: save.chests + settled.levelsGained,
            packs: addGold(save.packs, settled.goldGained)
        },
        expGained,
        levelsGained: settled.levelsGained,
        chestsGained: settled.levelsGained,
        goldGained: settled.goldGained,
        levelBefore,
        levelAfter: settled.level.lv
    };
}

/**
 * 旧存档按「每级固定 10 点」记录进度，经验可能超出新曲线（等级 × 2）的上限；
 * 读档时折算成等级，清议与逸群照常补发，既不丢经验也不报错。
 */
export function normalizeLevel(save: GachaSave): GachaSave {
    const settled = settleLevel(save.level, 0);
    if (settled.levelsGained === 0) return save;
    return {
        ...save,
        level: settled.level,
        chests: save.chests + settled.levelsGained,
        packs: addGold(save.packs, settled.goldGained)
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
