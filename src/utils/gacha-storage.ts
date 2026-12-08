import { GACHA_SAVE_KEY, GACHA_SAVE_VERSION } from '../data/gacha-config.ts';
import type { GachaSave } from './gacha-types.ts';

export interface StorageLike {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}

export function emptySave(): GachaSave {
    return { version: GACHA_SAVE_VERSION, owned: {}, jade: 0, draws: 0 };
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 解析并校验存档；格式不对时抛错，由调用方决定回退 */
export function parseSave(raw: string): GachaSave {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data)) throw new Error('存档不是对象');
    if (data.version !== GACHA_SAVE_VERSION) throw new Error('存档版本不支持');

    if (!isRecord(data.owned)) throw new Error('存档缺少收藏数据');
    const owned: Record<string, number> = {};
    for (const [id, count] of Object.entries(data.owned)) {
        if (typeof count !== 'number' || !Number.isInteger(count) || count <= 0) throw new Error(`收藏数量不合法：${id}`);
        owned[id] = count;
    }

    const jade = data.jade;
    const draws = data.draws;
    if (typeof jade !== 'number' || !Number.isFinite(jade) || jade < 0) throw new Error('玉璧数量不合法');
    if (typeof draws !== 'number' || !Number.isFinite(draws) || draws < 0) throw new Error('抽卡次数不合法');

    return { version: GACHA_SAVE_VERSION, owned, jade, draws };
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

export function loadSave(storage: StorageLike | null = defaultStorage()): GachaSave {
    if (!storage) return emptySave();
    try {
        const raw = storage.getItem(GACHA_SAVE_KEY);
        return raw ? parseSave(raw) : emptySave();
    } catch {
        return emptySave();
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
