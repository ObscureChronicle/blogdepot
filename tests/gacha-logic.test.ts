import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    buildPool,
    collectionProgress,
    drawCards,
    exchangeCard,
    filterCards,
    rollRarity,
    rollTenPullFloor,
    sortCardsByRarity
} from '../src/utils/gacha-logic.ts';
import { emptySave } from '../src/utils/gacha-storage.ts';
import type { GachaCard, Rarity } from '../src/utils/gacha-types.ts';

function card(id: string, rarity: Rarity): GachaCard {
    return { id, kind: 'character', rarity, name: id, href: `/${id}/`, sortKey: id };
}

const pool = buildPool([card('n', 'N'), card('r', 'R'), card('sr', 'SR'), card('ssr', 'SSR'), card('ur', 'UR')]);

test('rollRarity: 五档权重累计正确', () => {
    assert.equal(
        rollRarity(() => 0),
        'N'
    );
    assert.equal(
        rollRarity(() => 0.7),
        'R'
    );
    assert.equal(
        rollRarity(() => 0.85),
        'SR'
    );
    assert.equal(
        rollRarity(() => 0.95),
        'SSR'
    );
    assert.equal(
        rollRarity(() => 0.999),
        'UR'
    );
});

test('rollTenPullFloor: 只在 SR+ 中按比例抽取', () => {
    assert.equal(
        rollTenPullFloor(() => 0),
        'SR'
    );
    assert.equal(
        rollTenPullFloor(() => 10 / 15),
        'SSR'
    );
    assert.equal(
        rollTenPullFloor(() => 0.999),
        'UR'
    );
});

test('drawCards: 十连第 10 张保底 SR+，重复卡返还玉璧', () => {
    const result = drawCards(pool, emptySave(), 10, () => 0);
    assert.equal(result.outcomes.length, 10);
    assert.equal(result.outcomes.at(-1)?.card.rarity, 'SR');
    assert.equal(result.save.owned.n, 9);
    assert.equal(result.save.jade, 8);
    assert.equal(result.outcomes.filter((outcome) => outcome.duplicate).length, 8);
    assert.equal(result.save.draws, 10);
});

test('drawCards: 单抽掷档，未拥有的卡不算重复', () => {
    const result = drawCards(pool, emptySave(), 1, () => 0);
    assert.equal(result.outcomes[0].card.id, 'n');
    assert.equal(result.outcomes[0].duplicate, false);
    assert.equal(result.save.jade, 0);
});

test('exchangeCard: 玉璧足够时兑换，已拥有或不足时拒绝', () => {
    const sr = pool.byId.get('sr')!;
    const enough = exchangeCard({ ...emptySave(), jade: 30 }, sr);
    assert.equal(enough.ok, true);
    assert.equal(enough.save.jade, 0);
    assert.equal(enough.save.owned.sr, 1);

    const owned = exchangeCard({ ...emptySave(), jade: 30, owned: { sr: 1 } }, sr);
    assert.equal(owned.ok, false);
    assert.equal(owned.reason, 'owned');

    const poor = exchangeCard({ ...emptySave(), jade: 29 }, sr);
    assert.equal(poor.ok, false);
    assert.equal(poor.reason, 'jade');
});

test('filterCards / collectionProgress: 按名称、稀有度、版本与已收集筛选', () => {
    const cards: GachaCard[] = [card('a', 'SR'), { ...card('b', 'SSR'), edition: 'dlc', subtitle: '星命诀', traits: ['霸者'] }, card('c', 'N')];
    const save = { ...emptySave(), owned: { a: 1 } };
    assert.deepEqual(
        filterCards(cards, save, { query: '霸者' }).map((item) => item.id),
        ['b']
    );
    assert.deepEqual(
        filterCards(cards, save, { rarity: 'N' }).map((item) => item.id),
        ['c']
    );
    assert.deepEqual(
        filterCards(cards, save, { edition: 'dlc' }).map((item) => item.id),
        ['b']
    );
    assert.deepEqual(
        filterCards(cards, save, { ownedOnly: true }).map((item) => item.id),
        ['a']
    );
    assert.deepEqual(collectionProgress(cards, save), { owned: 1, total: 3 });
});

test('sortCardsByRarity: 稀有度从高到低，同档按拼音键', () => {
    const cards = [card('b', 'SR'), card('a', 'UR'), card('c', 'SR')];
    assert.deepEqual(
        sortCardsByRarity(cards).map((item) => item.id),
        ['a', 'b', 'c']
    );
});
