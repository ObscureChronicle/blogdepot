import { GACHA_SAVE_KEY, GACHA_SAVE_VERSION, HISTORY_LIMIT, PACK_ORDER } from '../data/gacha-config.ts';
import { TROPHY_TRACKS } from '../data/gacha-trophies.ts';
import { dayKey } from './gacha-date.ts';
import { expToNextLevel, normalizeLevel } from './gacha-level.ts';
import { emptyStats } from './gacha-stats.ts';
import {
    RARITY_ORDER,
    type DrawHistoryEntry,
    type GachaSave,
    type GachaStats,
    type LevelState,
    type PackKey,
    type Rarity,
    type TimersState
} from './gacha-types.ts';

export interface StorageLike {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}

/** 新存档：送 10 个下品，其余包裹为 0；品中正当天未领 */
export function emptySave(now: number = Date.now()): GachaSave {
    return {
        version: GACHA_SAVE_VERSION,
        owned: {},
        jade: 0,
        draws: 0,
        packs: {
            'base:3': 10,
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
        chests: 0,
        stats: emptyStats(),
        favorites: [],
        history: [],
        trophies: {}
    };
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/**
 * 旧存档里的包裹键与新类型的对应关系：
 * `base:1` 并入 `base:3`、`base:10` 并入 `rare:3`，数量照搬。
 */
const LEGACY_PACK_KEYS: Record<string, PackKey> = {
    'base:1': 'base:3',
    'base:10': 'rare:3'
};

/** 把存档里的包裹键折算成当前类型；未知键返回 null */
function normalizePackKey(key: string): PackKey | null {
    if (PACK_ORDER.includes(key as PackKey)) return key as PackKey;
    return LEGACY_PACK_KEYS[key] ?? null;
}

function parsePacks(raw: unknown): Record<PackKey, number> {
    if (!isRecord(raw)) throw new Error('存档缺少包裹数据');
    const packs = {} as Record<PackKey, number>;
    for (const key of PACK_ORDER) packs[key] = 0;
    for (const [rawKey, value] of Object.entries(raw)) {
        const key = normalizePackKey(rawKey);
        if (!key) continue;
        if (!isNonNegativeInteger(value)) throw new Error(`包裹数量不合法：${rawKey}`);
        packs[key] += value;
    }
    return packs;
}

/** 旧存档的每级经验上限（每级固定 10 点），读取时允许经验停在这个范围内 */
const LEGACY_LEVEL_EXP = 10;

function parseLevel(raw: unknown): LevelState {
    if (!isRecord(raw)) throw new Error('存档缺少等级数据');
    const { lv, exp } = raw;
    if (!Number.isInteger(lv) || (lv as number) < 1) throw new Error('等级不合法');
    if (!isNonNegativeInteger(exp)) throw new Error('经验不合法');
    // 旧存档的经验按旧曲线可以留到 10 点以下，可能超出新曲线的上限，交给 normalizeLevel 折算
    if (exp >= expToNextLevel(lv as number) && exp >= LEGACY_LEVEL_EXP) throw new Error('经验不合法');
    return { lv: lv as number, exp };
}

function requireCount(value: unknown, label: string): number {
    if (!isNonNegativeInteger(value)) throw new Error(`${label}不合法`);
    return value;
}

function parseStats(raw: unknown): GachaStats {
    if (!isRecord(raw)) throw new Error('存档缺少统计数据');
    if (!isRecord(raw.packCounts)) throw new Error('包裹统计不合法');
    if (!isRecord(raw.rarityPulls)) throw new Error('稀有度统计不合法');
    if (typeof raw.lastPackDay !== 'string') throw new Error('连续开包日期不合法');

    const packCounts = {} as Record<PackKey, number>;
    for (const key of PACK_ORDER) packCounts[key] = 0;
    for (const [rawKey, value] of Object.entries(raw.packCounts)) {
        const key = normalizePackKey(rawKey);
        if (!key) continue;
        packCounts[key] += requireCount(value, `包裹统计：${rawKey}`);
    }

    const rarityPulls = {} as Record<Rarity, number>;
    for (const rarity of RARITY_ORDER) rarityPulls[rarity] = requireCount(raw.rarityPulls[rarity] ?? 0, `稀有度统计：${rarity}`);

    return {
        packsOpened: requireCount(raw.packsOpened, '开包统计'),
        packCounts,
        rarityPulls,
        tenPulls: requireCount(raw.tenPulls, '三连统计'),
        goldPacks: requireCount(raw.goldPacks, '黄金包统计'),
        rarePacks: requireCount(raw.rarePacks, '稀有包统计'),
        twin: requireCount(raw.twin, '双黄统计'),
        hot: requireCount(raw.hot, '连红统计'),
        hotMax: requireCount(raw.hotMax, '最高连红统计'),
        nightPacks: requireCount(raw.nightPacks, '夜间开包统计'),
        dawnPacks: requireCount(raw.dawnPacks, '清晨开包统计'),
        streak: requireCount(raw.streak, '连续开包统计'),
        lastPackDay: raw.lastPackDay,
        shelfClaims: requireCount(raw.shelfClaims, '货架领取统计'),
        dailyClaims: requireCount(raw.dailyClaims, '每日领取统计'),
        giftPacks: requireCount(raw.giftPacks, '补给领取统计'),
        exchanges: requireCount(raw.exchanges, '兑换统计'),
        jadeEarned: requireCount(raw.jadeEarned, '玉璧获得统计'),
        chestsOpened: requireCount(raw.chestsOpened, '清议开启统计')
    };
}

function parseFavorites(raw: unknown): string[] {
    if (!Array.isArray(raw)) throw new Error('收藏列表不合法');
    const favorites: string[] = [];
    for (const item of raw) {
        if (typeof item !== 'string' || item.length === 0) throw new Error('收藏卡号不合法');
        if (!favorites.includes(item)) favorites.push(item);
    }
    return favorites;
}

function parseHistory(raw: unknown): DrawHistoryEntry[] {
    if (!Array.isArray(raw)) throw new Error('抽卡记录不合法');
    const history: DrawHistoryEntry[] = [];
    for (const item of raw) {
        if (!isRecord(item)) throw new Error('抽卡记录不合法');
        const { cardId, rarity, pack, at } = item;
        if (typeof cardId !== 'string' || cardId.length === 0) throw new Error('抽卡记录卡号不合法');
        if (!RARITY_ORDER.includes(rarity as Rarity)) throw new Error('抽卡记录稀有度不合法');
        const packKey = typeof pack === 'string' ? normalizePackKey(pack) : null;
        if (!packKey) throw new Error('抽卡记录包裹不合法');
        if (typeof at !== 'number' || !Number.isFinite(at)) throw new Error('抽卡记录时间不合法');
        history.push({ cardId, rarity: rarity as Rarity, pack: packKey, at });
    }
    return history.slice(-HISTORY_LIMIT);
}

function parseTrophies(raw: unknown): Record<string, number> {
    if (!isRecord(raw)) throw new Error('里程进度不合法');
    const seen: Record<string, number> = {};
    for (const [id, count] of Object.entries(raw)) {
        const track = TROPHY_TRACKS.find((item) => item.id === id);
        if (!track) throw new Error(`未知里程轨道：${id}`);
        if (!isNonNegativeInteger(count)) throw new Error(`里程进度不合法：${id}`);
        // 轨道阶梯变少时（如包裹类型合并）按当前阶梯数截断，不让旧存档整份失效
        seen[id] = Math.min(count, track.steps.length);
    }
    return seen;
}

function parseTimers(raw: unknown): TimersState {
    if (!isRecord(raw)) throw new Error('存档缺少计时数据');
    const { baseAt, shelfSlot, shelf, shelfClaimed, daily, dailyClaimed } = raw;
    if (typeof baseAt !== 'number' || !Number.isFinite(baseAt)) throw new Error('举孝廉计时不合法');
    if (!Number.isInteger(shelfSlot) || (shelfSlot as number) < -1) throw new Error('货架时间片不合法');
    if (!Array.isArray(shelf)) throw new Error('货架包裹不合法');
    const shelfKeys: PackKey[] = [];
    for (const key of shelf) {
        const normalized = typeof key === 'string' ? normalizePackKey(key) : null;
        if (!normalized) throw new Error('货架包裹不合法');
        shelfKeys.push(normalized);
    }
    if (!Array.isArray(shelfClaimed) || !shelfClaimed.every(isNonNegativeInteger)) throw new Error('货架领取记录不合法');
    if (typeof daily !== 'string' || typeof dailyClaimed !== 'boolean') throw new Error('每日求贤令状态不合法');
    return {
        baseAt,
        shelfSlot: shelfSlot as number,
        shelf: shelfKeys,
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

    if (!isNonNegativeInteger(data.chests)) throw new Error('清议数量不合法');

    const save: GachaSave = {
        version: GACHA_SAVE_VERSION,
        owned,
        jade,
        draws,
        packs,
        pity: { sr, ssr, ur, urSeen },
        timers: parseTimers(data.timers),
        level: parseLevel(data.level),
        chests: data.chests,
        stats: parseStats(data.stats),
        favorites: parseFavorites(data.favorites),
        history: parseHistory(data.history),
        trophies: parseTrophies(data.trophies)
    };
    // 旧存档的溢满经验在新曲线下可能凑满多级，这里折算并补发清议、逸群
    return normalizeLevel(save);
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
