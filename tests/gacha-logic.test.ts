import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE_GIFT_CAP, BASE_GIFT_INTERVAL } from '../src/data/gacha-config.ts';
import { baseSupplyState } from '../src/utils/gacha-economy.ts';
import {
    buildPool,
    collectionProgress,
    exchangeCard,
    filterCards,
    formatOdds,
    openPack,
    rollRarity,
    sortCardsByRarity,
    toggleFavorite
} from '../src/utils/gacha-logic.ts';
import { emptySave } from '../src/utils/gacha-storage.ts';
import type { GachaCard, GachaSave, PackKey, Rarity } from '../src/utils/gacha-types.ts';

function card(id: string, rarity: Rarity): GachaCard {
    return { id, kind: 'character', rarity, name: id, href: `/${id}/`, sortKey: id };
}

function saveWith(packs: Partial<Record<PackKey, number>>, overrides: Partial<GachaSave> = {}): GachaSave {
    const base = emptySave(0);
    return { ...base, ...overrides, packs: { ...base.packs, ...packs } };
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

test('openPack: 没有包裹时返回 null', () => {
    assert.equal(
        openPack(pool, saveWith({ 'gold:1': 0 }), 'gold:1', 0, () => 0),
        null
    );
});

test('openPack: 开包给经验并结算清议', () => {
    const save = saveWith({ 'base:3': 1 }, { level: { lv: 2, exp: 3 } });
    const result = openPack(pool, save, 'base:3', 0, () => 0)!;
    assert.equal(result.outcomes.length, 3);
    assert.equal(result.expGained, 3);
    assert.equal(result.levelsGained, 1);
    assert.deepEqual(result.save.level, { lv: 3, exp: 2 });
    assert.equal(result.save.chests, 1);
});

test('openPack: 升到 10 的倍数时送黄金包', () => {
    const save = saveWith({ 'base:3': 1 }, { level: { lv: 9, exp: 15 } });
    const result = openPack(pool, save, 'base:3', 0, () => 0)!;
    assert.equal(result.levelAfter, 10);
    assert.equal(result.goldGained, 1);
    assert.equal(result.save.packs['gold:1'], 1);
});

test('openPack: 单包消耗库存，重复卡返还玉璧', () => {
    const save = saveWith({ 'gold:1': 2 });
    const first = openPack(pool, save, 'gold:1', 0, () => 0)!;
    assert.equal(first.outcomes.length, 1);
    assert.equal(first.outcomes[0].card.rarity, 'SSR');
    assert.equal(first.outcomes[0].duplicate, false);
    assert.equal(first.save.packs['gold:1'], 1);
    assert.equal(first.save.draws, 1);
    assert.equal(first.save.jade, 0);

    const second = openPack(pool, first.save, 'gold:1', 0, () => 0)!;
    assert.equal(second.outcomes[0].duplicate, true);
    assert.equal(second.outcomes[0].jadeGained, 20);
    assert.equal(second.save.jade, 20);
    assert.equal(second.save.packs['gold:1'], 0);
});

test('openPack: 不推进举孝廉计时，已累积的待领取不减', () => {
    const save = saveWith({ 'base:3': 0, 'rare:3': 1 });
    const now = BASE_GIFT_INTERVAL * 2;
    assert.equal(baseSupplyState(save, now).pending, 2);

    const result = openPack(pool, save, 'rare:3', now, () => 0)!;
    assert.equal(result.save.timers.baseAt, 0);
    assert.equal(baseSupplyState(result.save, now).pending, 2);
});

test('openPack: 满仓后开包把计时基准钳到当前时间，不冒出待领取', () => {
    // 满仓 50 分钟零 1 分钟：满仓期间不累积，腾出空位也不该补出积压，也不留余量
    const save = saveWith({ 'base:3': BASE_GIFT_CAP, 'rare:3': 0 });
    const now = BASE_GIFT_INTERVAL * 10 + 60_000;
    assert.equal(baseSupplyState(save, now).pending, 0);

    const result = openPack(pool, save, 'base:3', now, () => 0)!;
    assert.equal(result.save.packs['base:3'], BASE_GIFT_CAP - 1);
    assert.equal(result.save.timers.baseAt, now);
    assert.equal(baseSupplyState(result.save, now).pending, 0);
    // 基准钳到 now（而不是对齐到整周期），余量不会提前兑现
    assert.equal(baseSupplyState(result.save, now + BASE_GIFT_INTERVAL - 60_000).pending, 0);
    assert.equal(baseSupplyState(result.save, now + BASE_GIFT_INTERVAL).pending, 1);
});

test('openPack: 三张求贤令不再有第 10 张补底', () => {
    const result = openPack(pool, saveWith({ 'base:3': 1 }), 'base:3', 0, () => 0.8)!;
    assert.equal(result.outcomes.length, 3);
    assert.ok(result.outcomes.every((outcome) => outcome.card.rarity === 'R'));
    assert.equal(result.save.draws, 3);
    assert.equal(result.save.packs['base:3'], 0);
});

test('openPack: SR 保底到期时强制 SR+', () => {
    const save = saveWith({ 'elite:3': 1 }, { pity: { sr: 9, ssr: 0, ur: 0, urSeen: false } });
    const result = openPack(pool, save, 'elite:3', 0, () => 0)!;
    assert.equal(result.outcomes[0].card.rarity, 'SR');
    assert.equal(result.save.pity.sr, 0);
});

test('openPack: SSR 保底到期时强制 SSR+', () => {
    const save = saveWith({ 'gold:1': 1 }, { pity: { sr: 0, ssr: 49, ur: 0, urSeen: false } });
    const result = openPack(pool, save, 'gold:1', 0, () => 0)!;
    assert.equal(result.outcomes[0].card.rarity, 'SSR');
    assert.equal(result.save.pity.ssr, 0);
});

test('openPack: UR 保底到期时强制 UR，并记录首张', () => {
    const save = saveWith({ 'gold:1': 1 }, { pity: { sr: 0, ssr: 0, ur: 49, urSeen: false } });
    const result = openPack(pool, save, 'gold:1', 0, () => 0)!;
    assert.equal(result.outcomes[0].card.rarity, 'UR');
    assert.equal(result.save.pity.ur, 0);
    assert.equal(result.save.pity.urSeen, true);
});

test('exchangeCard: 玉璧足够时兑换，已拥有或不足时拒绝', () => {
    const sr = pool.all.find((item) => item.id === 'sr')!;
    const enough = exchangeCard({ ...emptySave(), jade: 80 }, sr);
    assert.equal(enough.ok, true);
    assert.equal(enough.save.jade, 0);
    assert.equal(enough.save.owned.sr, 1);
    // 直接兑换不给经验
    assert.deepEqual(enough.save.level, { lv: 1, exp: 0 });
    assert.equal(enough.save.chests, 0);

    const owned = exchangeCard({ ...emptySave(), jade: 80, owned: { sr: 1 } }, sr);
    assert.equal(owned.ok, false);
    assert.equal(owned.reason, 'owned');

    const poor = exchangeCard({ ...emptySave(), jade: 79 }, sr);
    assert.equal(poor.ok, false);
    assert.equal(poor.reason, 'jade');
});

test('filterCards / collectionProgress: 按名称、稀有度、版本与已收集筛选', () => {
    const cards: GachaCard[] = [
        card('a', 'SR'),
        { ...card('b', 'SSR'), edition: 'dlc', subtitle: '星命诀', traits: ['霸者'], classNames: ['骑兵'], sortKey: 'caocao' },
        card('c', 'N')
    ];
    const save = { ...emptySave(), owned: { a: 1 }, favorites: ['a'] };
    assert.deepEqual(
        filterCards(cards, save, { query: '霸者' }).map((item) => item.id),
        ['b']
    );
    assert.deepEqual(
        filterCards(cards, save, { query: 'caocao' }).map((item) => item.id),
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
        filterCards(cards, save, { trait: '霸者' }).map((item) => item.id),
        ['b']
    );
    assert.deepEqual(
        filterCards(cards, save, { className: '骑兵' }).map((item) => item.id),
        ['b']
    );
    assert.deepEqual(
        filterCards(cards, save, { ownedOnly: true }).map((item) => item.id),
        ['a']
    );
    assert.deepEqual(
        filterCards(cards, save, { unownedOnly: true }).map((item) => item.id),
        ['b', 'c']
    );
    assert.deepEqual(
        filterCards(cards, save, { favoriteOnly: true }).map((item) => item.id),
        ['a']
    );
    // 旧存档里未持有或已不存在的收藏卡号不参与「只看心腹」
    const stale = { ...save, favorites: ['a', 'b', 'gone'] };
    assert.deepEqual(
        filterCards(cards, stale, { favoriteOnly: true }).map((item) => item.id),
        ['a']
    );
    assert.deepEqual(collectionProgress(cards, save), { owned: 1, total: 3 });
});

test('toggleFavorite: 只收藏已拥有的卡，可再次取消', () => {
    const base = { ...emptySave(), owned: { a: 1 } };
    const added = toggleFavorite(base, 'a');
    assert.deepEqual(added.favorites, ['a']);
    assert.deepEqual(toggleFavorite(added, 'a').favorites, []);
    assert.equal(toggleFavorite(base, 'b'), base);
});

test('formatOdds: 按稀有度从低到高列出非零档位，忽略 0 与缺省', () => {
    assert.equal(formatOdds({ UR: 10, SSR: 90 }), '英 90% / 奇 10%');
    assert.equal(formatOdds({ N: 0, R: 50, SR: 50 }), '众 50% / 才 50%');
    assert.equal(formatOdds({}), '');
});

test('sortCardsByRarity: 稀有度从高到低，同档按拼音键', () => {
    const cards = [card('b', 'SR'), card('a', 'UR'), card('c', 'SR')];
    assert.deepEqual(
        sortCardsByRarity(cards).map((item) => item.id),
        ['a', 'b', 'c']
    );
});
