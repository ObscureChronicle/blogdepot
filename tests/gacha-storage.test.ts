import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clearSave, emptySave, exportSave, importSave, loadSave, parseSave, saveSave, serializeSave, type StorageLike } from '../src/utils/gacha-storage.ts';

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
    const data = { ...initial };
    return {
        data,
        getItem: (key) => data[key] ?? null,
        setItem: (key, value) => {
            data[key] = value;
        },
        removeItem: (key) => {
            delete data[key];
        }
    };
}

test('emptySave: v4 初始结构，送 10 个基础包，等级 1', () => {
    const save = emptySave(0);
    assert.equal(save.version, 4);
    assert.equal(save.packs['base:1'], 10);
    assert.equal(save.packs['gold:1'], 0);
    assert.deepEqual(save.pity, { sr: 0, ssr: 0, ur: 0, urSeen: false });
    assert.deepEqual(save.level, { lv: 1, exp: 0 });
    assert.equal(save.chests, 0);
    assert.equal(save.stats.packsOpened, 0);
    assert.deepEqual(save.favorites, []);
    assert.deepEqual(save.history, []);
    assert.deepEqual(save.trophies, {});
    assert.equal(save.timers.baseAt, 0);
    assert.equal(save.timers.shelfSlot, -1);
    assert.deepEqual(save.timers.shelf, []);
    assert.equal(save.timers.dailyClaimed, false);
});

test('emptySave / serialize / parse: 往返一致', () => {
    const base = emptySave(0);
    const save = {
        ...base,
        owned: { 'bio:caocao:base:0': 1 },
        jade: 12,
        draws: 3,
        packs: { ...base.packs, 'base:1': 4, 'rare:3': 2 },
        pity: { sr: 3, ssr: 12, ur: 7, urSeen: true },
        timers: { ...base.timers, shelfSlot: 8, shelf: ['gold:1' as const], shelfClaimed: [0] },
        level: { lv: 12, exp: 7 },
        chests: 3,
        stats: {
            ...base.stats,
            packsOpened: 4,
            rarityPulls: { ...base.stats.rarityPulls, SR: 2 },
            streak: 3,
            lastPackDay: '2026-12-09'
        },
        favorites: ['bio:caocao:base:0'],
        history: [{ cardId: 'bio:caocao:base:0', rarity: 'SR' as const, pack: 'base:1' as const, at: 123 }],
        trophies: { open: 1, cards: 0 }
    };
    assert.deepEqual(parseSave(serializeSave(save)), save);
});

test('parseSave: 拒绝损坏 JSON、版本不符与非法字段', () => {
    const base = emptySave(0);
    assert.throws(() => parseSave('{'), /JSON/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, version: 3 })), /版本/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, owned: { a: 0 } })), /收藏数量/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, jade: -1 })), /玉璧/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, draws: -1 })), /抽卡次数/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, packs: undefined })), /包裹/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, packs: { ...base.packs, 'base:1': -1 } })), /包裹数量/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, pity: undefined })), /保底/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, timers: undefined })), /计时/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, level: undefined })), /等级/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, level: { lv: 0, exp: 0 } })), /等级/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, level: { lv: 1, exp: 10 } })), /经验/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, chests: -1 })), /宝箱/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, stats: undefined })), /统计/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, stats: { ...base.stats, packsOpened: -1 } })), /开包统计/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, favorites: [1] })), /收藏卡号/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, history: [{ cardId: 'a', rarity: 'X', pack: 'base:1', at: 1 }] })), /稀有度/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, trophies: { unknown: 1 } })), /未知奖杯/);
    assert.throws(() => parseSave(JSON.stringify({ ...base, trophies: { open: 99 } })), /奖杯进度/);
});

test('loadSave / saveSave / clearSave: 正常读写，损坏存档回退为空', () => {
    const now = 0;
    const storage = memoryStorage();
    assert.deepEqual(loadSave(storage, now), emptySave(now));

    const save = { ...emptySave(now), jade: 5 };
    saveSave(save, storage);
    assert.deepEqual(loadSave(storage, now), save);

    clearSave(storage);
    assert.deepEqual(loadSave(storage, now), emptySave(now));

    const broken = memoryStorage({ 'hohan-gacha-save': 'not json' });
    assert.deepEqual(loadSave(broken, now), emptySave(now));
});

test('importSave / exportSave: 导出为可读 JSON，导入时校验', () => {
    const save = { ...emptySave(), jade: 7 };
    assert.deepEqual(importSave(exportSave(save)), save);
    assert.match(exportSave(save), /\n {2}"version": 4/);
    assert.throws(() => importSave('{}'), /版本/);
});
