import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BASE_GIFT_INTERVAL, SHELF_INTERVAL, SHOP_TEN_PULL_PRICE } from '../src/data/gacha-config.ts';
import {
    baseSupplyState,
    buyTenPull,
    claimBaseSupply,
    claimDaily,
    claimShelfOffer,
    dailyState,
    ensureShelf,
    formatDuration,
    rollShelf,
    shelfState
} from '../src/utils/gacha-economy.ts';
import { emptySave } from '../src/utils/gacha-storage.ts';

function saveWithoutGift(): ReturnType<typeof emptySave> {
    const save = emptySave(0);
    return { ...save, packs: { ...save.packs, 'base:1': 0 } };
}

test('baseSupplyState: 每 5 分钟累积 1 包，最多 6 包', () => {
    const save = saveWithoutGift();
    assert.equal(baseSupplyState(save, 0).pending, 0);
    assert.equal(baseSupplyState(save, BASE_GIFT_INTERVAL - 1).pending, 0);
    assert.equal(baseSupplyState(save, BASE_GIFT_INTERVAL).pending, 1);
    assert.equal(baseSupplyState(save, BASE_GIFT_INTERVAL * 6).pending, 6);
    assert.equal(baseSupplyState(save, BASE_GIFT_INTERVAL * 9).pending, 6);
});

test('claimBaseSupply: 领取后推进计时并保留周期余量', () => {
    const save = saveWithoutGift();
    const claimed = claimBaseSupply(save, BASE_GIFT_INTERVAL * 5);
    assert.equal(claimed.packs['base:1'], 5);
    assert.equal(claimed.timers.baseAt, BASE_GIFT_INTERVAL * 5);
    assert.equal(baseSupplyState(claimed, BASE_GIFT_INTERVAL * 5).pending, 0);
    assert.equal(baseSupplyState(claimed, BASE_GIFT_INTERVAL * 6).pending, 1);
});

test('claimBaseSupply: 没有可领取或已满时返回原存档', () => {
    const save = saveWithoutGift();
    assert.equal(claimBaseSupply(save, 0), save);

    const full = { ...save, packs: { ...save.packs, 'base:1': 6 } };
    assert.equal(claimBaseSupply(full, BASE_GIFT_INTERVAL * 20), full);
    assert.equal(baseSupplyState(full, BASE_GIFT_INTERVAL * 20).pending, 0);
});

test('rollShelf: 按权重抽 3 个且不重复', () => {
    assert.deepEqual(rollShelf(() => 0), ['base:3', 'rare:3', 'elite:3']);
    const shelf = rollShelf(() => 0.999);
    assert.equal(shelf.length, 3);
    assert.equal(new Set(shelf).size, 3);
});

test('ensureShelf / claimShelfOffer: 刷新与领取', () => {
    const save = emptySave(0);
    const ensured = ensureShelf(save, 0, () => 0);
    assert.equal(ensured.timers.shelfSlot, 0);
    assert.deepEqual(ensured.timers.shelf, ['base:3', 'rare:3', 'elite:3']);
    assert.deepEqual(shelfState(ensured, 0).claimed, [false, false, false]);

    const claimed = claimShelfOffer(ensured, 0, 0);
    assert.equal(claimed.packs['base:3'], 1);
    assert.deepEqual(claimed.timers.shelfClaimed, [0]);
    assert.equal(claimShelfOffer(claimed, 0, 0), claimed);
    assert.deepEqual(shelfState(claimed, 0).claimed, [true, false, false]);

    const nextSlot = ensureShelf(claimed, SHELF_INTERVAL, () => 0);
    assert.equal(nextSlot.timers.shelfSlot, 1);
    assert.deepEqual(nextSlot.timers.shelfClaimed, []);
    assert.equal(nextSlot.packs['base:3'], 1);
});

test('dailyState / claimDaily: 每日一次，次日重置', () => {
    const now = new Date(2026, 0, 1, 12, 0, 0).getTime();
    const save = emptySave(now);
    assert.equal(dailyState(save, now).claimed, false);

    const claimed = claimDaily(save, now);
    assert.equal(claimed.packs['base:10'], 1);
    assert.equal(dailyState(claimed, now).claimed, true);
    assert.equal(claimDaily(claimed, now), claimed);

    const nextDay = new Date(2026, 0, 2, 12, 0, 0).getTime();
    assert.equal(dailyState(claimed, nextDay).claimed, false);
    assert.equal(claimDaily(claimed, nextDay).packs['base:10'], 2);
});

test('buyTenPull: 100 玉璧换一个基础十连包', () => {
    const poor = buyTenPull(emptySave());
    assert.equal(poor.ok, false);
    assert.equal(poor.reason, 'jade');

    const result = buyTenPull({ ...emptySave(), jade: SHOP_TEN_PULL_PRICE });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.save.jade, 0);
    assert.equal(result.save.packs['base:10'], 1);
});

test('formatDuration: 分秒显示', () => {
    assert.equal(formatDuration(5000), '5 秒');
    assert.equal(formatDuration(65000), '1 分 05 秒');
    assert.equal(formatDuration(-100), '0 秒');
});
