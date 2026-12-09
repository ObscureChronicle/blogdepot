import { GACHA_SAVE_KEY, GACHA_SAVE_VERSION, LEVEL_EXP, PACK_ORDER } from '../data/gacha-config.ts';
import { dayKey } from './gacha-economy.ts';
import type { GachaSave, LevelState, PackKey, TimersState } from './gacha-types.ts';

export interface StorageLike {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}

/** 新存档：送 10 个基础包，其余包裹为 0；每日十连当天未领 */
export function emptySave(now: number = Date.now()): GachaSave {
    return {
        version: GACHA_SAVE_VERSION,
        owned: {},
        jade: 0,
        draws: 0,
        packs: {
            'base:1': 10,
            'base:3': 0,
            'base:10': 0,
            'rare:3': 0,
            'elite:3': 0,
            'gold:1': 0
        },
        pity: { sr: 0, ssr: 0, ur: 0, urSeen: false },
        timers: {
            baseAt: now,
            shelfSlot: -1,
            shelf: [],
            shelfClaimed: [],
            daily: dayKey(now),
            dailyClaimed: false
        },
        level: { lv: 1, exp: 0 },
        chests: 0
    };
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function parsePacks(raw: unknown): Record<PackKey, number> {
    if (!isRecord(raw)) throw new Error('存档缺少包裹数据');
    const packs = {} as Record<PackKey, number>;
    for (const key of PACK_ORDER) {
        const value = raw[key] ?? 0;
        if (!isNonNegativeInteger(value)) throw new Error(`包裹数量不合法：${key}`);
        packs[key] = value;
    }
    return packs;
}

function parseLevel(raw: unknown): LevelState {
    if (!isRecord(raw)) throw new Error('存档缺少等级数据');
    const { lv, exp } = raw;
    if (!Number.isInteger(lv) || (lv as number) < 1) throw new Error('等级不合法');
    if (!isNonNegativeInteger(exp) || exp >= LEVEL_EXP) throw new Error('经验不合法');
    return { lv: lv as number, exp };
}

function parseTimers(raw: unknown): TimersState {
    if (!isRecord(raw)) throw new Error('存档缺少计时数据');
    const { baseAt, shelfSlot, shelf, shelfClaimed, daily, dailyClaimed } = raw;
    if (typeof baseAt !== 'number' || !Number.isFinite(baseAt)) throw new Error('基础补给计时不合法');
    if (!Number.isInteger(shelfSlot) || (shelfSlot as number) < -1) throw new Error('货架时间片不合法');
    if (!Array.isArray(shelf) || !shelf.every((key) => PACK_ORDER.includes(key as PackKey))) throw new Error('货架包裹不合法');
    if (!Array.isArray(shelfClaimed) || !shelfClaimed.every(isNonNegativeInteger)) throw new Error('货架领取记录不合法');
    if (typeof daily !== 'string' || typeof dailyClaimed !== 'boolean') throw new Error('每日十连状态不合法');
    return {
        baseAt,
        shelfSlot: shelfSlot as number,
        shelf: shelf as PackKey[],
        shelfClaimed: shelfClaimed as number[],
        daily,
        dailyClaimed
    };
}

/** 解析并校验存档；格式不对时抛错，由调用方决定回退 */
export function parseSave(raw: string): GachaSave {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data)) throw new Error('存档不是对象');
    if (data.version !== GACHA_SAVE_VERSION) throw new Error('存档版本不支持');

    if (!isRecord(data.owned)) throw new Error('存档缺少收藏数据');
    const owned: Record<string, number> = {};
    for (const [id, count] of Object.entries(data.owned)) {
        if (!isNonNegativeInteger(count) || count <= 0) throw new Error(`收藏数量不合法：${id}`);
        owned[id] = count;
    }

    const jade = data.jade;
    const draws = data.draws;
    if (typeof jade !== 'number' || !Number.isFinite(jade) || jade < 0) throw new Error('玉璧数量不合法');
    if (typeof draws !== 'number' || !Number.isFinite(draws) || draws < 0) throw new Error('抽卡次数不合法');

    const packs = parsePacks(data.packs);

    if (!isRecord(data.pity)) throw new Error('存档缺少保底数据');
    const { sr, ssr, ur, urSeen } = data.pity;
    if (!isNonNegativeInteger(sr) || !isNonNegativeInteger(ssr) || !isNonNegativeInteger(ur)) throw new Error('保底计数不合法');
    if (typeof urSeen !== 'boolean') throw new Error('UR 保底状态不合法');

    if (!isNonNegativeInteger(data.chests)) throw new Error('宝箱数量不合法');

    return {
        version: GACHA_SAVE_VERSION,
        owned,
        jade,
        draws,
        packs,
        pity: { sr, ssr, ur, urSeen },
        timers: parseTimers(data.timers),
        level: parseLevel(data.level),
        chests: data.chests
    };
}

export function serializeSave(save: GachaSave): string {
    return JSON.stringify(save);
}

function defaultStorage(): StorageLike | null {
    if (typeof window === 'undefined') return null;
    try {
        return window.localStorage;
    } catch {
        return null;
    }
}

export function loadSave(storage: StorageLike | null = defaultStorage(), now: number = Date.now()): GachaSave {
    if (!storage) return emptySave(now);
    try {
        const raw = storage.getItem(GACHA_SAVE_KEY);
        return raw ? parseSave(raw) : emptySave(now);
    } catch {
        return emptySave(now);
    }
}

export function saveSave(save: GachaSave, storage: StorageLike | null = defaultStorage()): void {
    if (!storage) return;
    try {
        storage.setItem(GACHA_SAVE_KEY, serializeSave(save));
    } catch {
        // 隐私模式或配额不足时放弃写入，游戏仍可继续
    }
}

export function clearSave(storage: StorageLike | null = defaultStorage()): void {
    if (!storage) return;
    try {
        storage.removeItem(GACHA_SAVE_KEY);
    } catch {
        // 同上
    }
}

export function importSave(raw: string): GachaSave {
    return parseSave(raw);
}

export function exportSave(save: GachaSave): string {
    return JSON.stringify(save, null, 2);
}
