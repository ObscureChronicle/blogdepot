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

test('emptySave: v2 初始结构，送 10 个基础包', () => {
    const save = emptySave(0);
    assert.equal(save.version, 2);
    assert.equal(save.packs['base:1'], 10);
    assert.equal(save.packs['gold:1'], 0);
    assert.deepEqual(save.pity, { sr: 0, ssr: 0, ur: 0, urSeen: false });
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
        timers: { ...base.timers, shelfSlot: 8, shelf: ['gold:1' as const], shelfClaimed: [0] }
    };
    assert.deepEqual(parseSave(serializeSave(save)), save);
});

test('parseSave: 拒绝损坏 JSON、版本不符与非法字段', () => {
    const v2 = emptySave(0);
    assert.throws(() => parseSave('{'), /JSON/);
    assert.throws(() => parseSave(JSON.stringify({ ...v2, version: 1 })), /版本/);
    assert.throws(() => parseSave(JSON.stringify({ ...v2, owned: { a: 0 } })), /收藏数量/);
    assert.throws(() => parseSave(JSON.stringify({ ...v2, jade: -1 })), /玉璧/);
    assert.throws(() => parseSave(JSON.stringify({ ...v2, draws: -1 })), /抽卡次数/);
    assert.throws(() => parseSave(JSON.stringify({ ...v2, packs: undefined })), /包裹/);
    assert.throws(() => parseSave(JSON.stringify({ ...v2, packs: { ...v2.packs, 'base:1': -1 } })), /包裹数量/);
    assert.throws(() => parseSave(JSON.stringify({ ...v2, pity: undefined })), /保底/);
    assert.throws(() => parseSave(JSON.stringify({ ...v2, timers: undefined })), /计时/);
});

test('loadSave / saveSave / clearSave: 正常读写，损坏存档回退为空', () => {
    const storage = memoryStorage();
    assert.deepEqual(loadSave(storage), emptySave());

    const save = { ...emptySave(), jade: 5 };
    saveSave(save, storage);
    assert.deepEqual(loadSave(storage), save);

    clearSave(storage);
    assert.deepEqual(loadSave(storage), emptySave());

    const broken = memoryStorage({ 'hohan-gacha-save': 'not json' });
    assert.deepEqual(loadSave(broken), emptySave());
});

test('importSave / exportSave: 导出为可读 JSON，导入时校验', () => {
    const save = { ...emptySave(), jade: 7 };
    assert.deepEqual(importSave(exportSave(save)), save);
    assert.match(exportSave(save), /\n {2}"version": 2/);
    assert.throws(() => importSave('{}'), /版本/);
});
