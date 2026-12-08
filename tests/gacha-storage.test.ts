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

test('emptySave / serialize / parse: 往返一致', () => {
    const save = { ...emptySave(), owned: { 'bio:caocao:base:0': 1 }, jade: 12, draws: 3 };
    assert.deepEqual(parseSave(serializeSave(save)), save);
});

test('parseSave: 拒绝损坏 JSON、版本不符、负数和非法收藏数量', () => {
    assert.throws(() => parseSave('{'), /JSON/);
    assert.throws(() => parseSave(JSON.stringify({ version: 2, owned: {}, jade: 0, draws: 0 })), /版本/);
    assert.throws(() => parseSave(JSON.stringify({ version: 1, owned: { a: 0 }, jade: 0, draws: 0 })), /收藏数量/);
    assert.throws(() => parseSave(JSON.stringify({ version: 1, owned: {}, jade: -1, draws: 0 })), /玉璧/);
    assert.throws(() => parseSave(JSON.stringify({ version: 1, owned: {}, jade: 0, draws: -1 })), /抽卡次数/);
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
    assert.match(exportSave(save), /\n {2}"version": 1/);
    assert.throws(() => importSave('{}'), /版本/);
});
