import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyExp, expFromCards, expToNextLevel, nextGoldLevel, openAllChests, openChest, rollChest } from '../src/utils/gacha-level.ts';
import { emptySave } from '../src/utils/gacha-storage.ts';
import type { GachaCard, Rarity } from '../src/utils/gacha-types.ts';

function card(rarity: Rarity): GachaCard {
    return { id: rarity, kind: 'character', rarity, name: rarity, href: `/${rarity}/`, sortKey: rarity };
}

test('expFromCards: N1 / R2 / SR5 / SSR10 / UR50，重复卡同样计算', () => {
    const cards = [card('N'), card('R'), card('SR'), card('SSR'), card('UR'), card('N')];
    assert.equal(expFromCards(cards), 1 + 2 + 5 + 10 + 50 + 1);
});

test('expToNextLevel: 升到下一级所需经验 = 当前等级 × 2', () => {
    assert.equal(expToNextLevel(1), 2);
    assert.equal(expToNextLevel(2), 4);
    assert.equal(expToNextLevel(3), 6);
    assert.equal(expToNextLevel(20), 40);
});

test('applyExp: 按「当前等级 × 2」升级并掉 1 个清议', () => {
    const start = emptySave(0);
    const one = applyExp(start, 1);
    assert.deepEqual(one.save.level, { lv: 1, exp: 1 });
    assert.equal(one.levelsGained, 0);
    assert.equal(one.save.chests, 0);

    const levelUp = applyExp(one.save, 1);
    assert.deepEqual(levelUp.save.level, { lv: 2, exp: 0 });
    assert.equal(levelUp.levelsGained, 1);
    assert.equal(levelUp.chestsGained, 1);
    assert.equal(levelUp.save.chests, 1);

    // 2 级需要 4 点
    const partial = applyExp(levelUp.save, 3);
    assert.deepEqual(partial.save.level, { lv: 2, exp: 3 });
    assert.equal(partial.levelsGained, 0);
    assert.equal(partial.save.chests, 1);

    const next = applyExp(partial.save, 1);
    assert.deepEqual(next.save.level, { lv: 3, exp: 0 });
    assert.equal(next.levelsGained, 1);
    assert.equal(next.save.chests, 2);
});

test('applyExp: 一次获得大量经验时连升多级，余数留在当前等级', () => {
    // 1 → 7 级共需 2+4+6+8+10+12 = 42 点，剩 8 点不够 7 级所需的 14 点
    const many = applyExp(emptySave(0), 50);
    assert.deepEqual(many.save.level, { lv: 7, exp: 8 });
    assert.equal(many.levelsGained, 6);
    assert.equal(many.expGained, 50);
    assert.equal(many.save.chests, 6);
    assert.equal(many.goldGained, 0);
});

test('applyExp: 每跨过 10 的倍数送 1 个黄金包', () => {
    // 9 级需要 18 点
    const nearTen = { ...emptySave(0), level: { lv: 9, exp: 17 } };
    const result = applyExp(nearTen, 1);
    assert.deepEqual(result.save.level, { lv: 10, exp: 0 });
    assert.equal(result.goldGained, 1);
    assert.equal(result.save.packs['gold:1'], 1);

    // 1 → 21 级共需 2+4+…+40 = 420 点，跨过 10 与 20 两个里程碑
    const many = applyExp(emptySave(0), 420);
    assert.deepEqual(many.save.level, { lv: 21, exp: 0 });
    assert.equal(many.levelsGained, 20);
    assert.equal(many.save.chests, 20);
    assert.equal(many.goldGained, 2);
    assert.equal(many.save.packs['gold:1'], 2);
});

test('nextGoldLevel: 下一份黄金包所在的等级', () => {
    assert.equal(nextGoldLevel(1), 10);
    assert.equal(nextGoldLevel(9), 10);
    assert.equal(nextGoldLevel(10), 20);
    assert.equal(nextGoldLevel(19), 20);
});

test('rollChest: 按掉落表抽包裹', () => {
    assert.equal(
        rollChest(() => 0),
        'base:3'
    );
    assert.equal(
        rollChest(() => 0.8),
        'rare:3'
    );
    assert.equal(
        rollChest(() => 0.9),
        'elite:3'
    );
    assert.equal(
        rollChest(() => 0.95),
        'gold:1'
    );
    assert.equal(
        rollChest(() => 0.999),
        'gold:1'
    );
});

test('openChest / openAllChests: 扣除清议并加入包裹', () => {
    const save = { ...emptySave(0), chests: 3 };
    const one = openChest(save, () => 0);
    assert.ok(one);
    assert.equal(one.pack, 'base:3');
    assert.equal(one.save.chests, 2);
    assert.equal(one.save.packs['base:3'], 11);
    assert.equal(
        openChest({ ...save, chests: 0 }, () => 0),
        null
    );

    const all = openAllChests(save, () => 0);
    assert.equal(all.count, 3);
    assert.equal(all.save.chests, 0);
    assert.equal(all.save.packs['base:3'], 13);
    assert.deepEqual(all.gained, { 'base:3': 3 });
    assert.equal(openAllChests({ ...save, chests: 0 }).count, 0);
});
