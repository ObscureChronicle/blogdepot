import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TROPHY_TOTAL_STEPS, TROPHY_TRACKS } from '../src/data/gacha-trophies.ts';
import { emptySave } from '../src/utils/gacha-storage.ts';
import { buildTrophyStats, countReached, settleTrophies, trophyCount } from '../src/utils/gacha-trophies.ts';
import type { GachaCard, GachaSave } from '../src/utils/gacha-types.ts';

function card(id: string, rarity: GachaCard['rarity'], overrides: Partial<GachaCard> = {}): GachaCard {
    return { id, kind: 'character', rarity, name: id, href: `/${id}/`, sortKey: id, ...overrides };
}

function saveWithCards(cards: GachaCard[], overrides: Partial<GachaSave> = {}): GachaSave {
    const base = emptySave(0);
    return { ...base, owned: Object.fromEntries(cards.map((item) => [item.id, 1])), ...overrides };
}

function track(id: string) {
    const found = TROPHY_TRACKS.find((item) => item.id === id);
    assert.ok(found);
    return found;
}

test('buildTrophyStats: 收藏、形态、特性、兵种与五维极值', () => {
    const cards = [
        card('bio:caocao:base:0', 'UR', { edition: 'base', traits: ['勇将', '勇将*'], classNames: ['骑兵'], data: [90, 60, 70, 80, 85] }),
        card('bio:caocao:base:1', 'N', { edition: 'base' }),
        card('bio:liubei:dlc', 'SR', { edition: 'dlc' }),
        card('class:cavalry', 'N', { kind: 'class', classNames: ['骑兵'] })
    ];
    const stats = buildTrophyStats(cards, saveWithCards(cards));
    assert.equal(stats.cards, 4);
    assert.equal(stats.ur, 1);
    assert.equal(stats.sr, 1);
    assert.equal(stats.baseChars, 2);
    assert.equal(stats.dlcChars, 1);
    assert.equal(stats.classCards, 1);
    assert.equal(stats.traits, 1);
    assert.equal(stats.multiform, 1);
    assert.equal(stats.peak, 1);
    assert.equal(stats.rainbow, 3);
    assert.equal(
        stats.total,
        countReached(track('ur'), stats) + countReached(track('multiform'), stats) + countReached(track('rainbow'), stats) + countReached(track('peak'), stats)
    );
});

test('settleTrophies: 新阶梯发经验、写入已领取、不重复发放', () => {
    const cards = [card('bio:caocao:base:0', 'UR', { edition: 'base' }), card('bio:caocao:base:1', 'N', { edition: 'base' })];
    const save = saveWithCards(cards);
    const first = settleTrophies(cards, save);
    assert.equal(first.gains.length, 3);
    assert.equal(first.expGained, 3);
    // 1 级只需 2 点经验，3 点里程经验直接升到 2 级
    assert.equal(first.levelAfter, 2);
    assert.deepEqual(first.save.trophies, { ur: 1, multiform: 1, rainbow: 1 });
    assert.equal(trophyCount(first.save), 3);

    const second = settleTrophies(cards, first.save);
    assert.equal(second.gains.length, 0);
    assert.equal(second.expGained, 0);
    assert.deepEqual(second.save.trophies, first.save.trophies);
});

test('settleTrophies: 里程经验接入升级、清议与黄金包', () => {
    const cards = [card('bio:caocao:base:0', 'UR', { edition: 'base' }), card('bio:caocao:base:1', 'N', { edition: 'base' })];
    const save = saveWithCards(cards, { level: { lv: 9, exp: 16 } });
    const result = settleTrophies(cards, save);
    assert.equal(result.levelBefore, 9);
    assert.equal(result.levelAfter, 10);
    assert.equal(result.save.level.lv, 10);
    assert.equal(result.save.chests, 1);
    assert.equal(result.save.packs['gold:1'], 1);
    assert.equal(result.levelsGained, 1);
    assert.ok(result.gains.some((gain) => gain.trackId === 'level'));
});

test('里程轨道文案统一为求贤口径：收集、心腹、乡里传闻，不出现旧称', () => {
    for (const item of TROPHY_TRACKS) {
        const texts = [item.name, item.describe(1)];
        for (const text of texts) {
            assert.doesNotMatch(text, /奖杯|包裹|货架|收藏|拥有|开包/, `${item.id}: ${text}`);
        }
    }
});

test('收集类轨道写「位人才」，稀有度轨道匹配「位 X 级人才」并带 rarity 字段', () => {
    const collection = ['cards', 'n', 'r', 'sr', 'ssr', 'ur', 'base', 'dlc', 'favorites', 'exchange'];
    for (const id of collection) {
        const text = track(id).describe(1);
        assert.doesNotMatch(text, /张卡/, `${id}: ${text}`);
    }
    // 里程文案统一用「人才」口径，描述里不再出现「卡」（卡号、卡池、卡面等界面物件名除外）
    for (const item of TROPHY_TRACKS) {
        assert.doesNotMatch(item.describe(1), /卡/, `${item.id}: ${item.describe(1)}`);
    }
    assert.equal(track('cards').describe(600), '收集 600 位人才');
    assert.equal(track('base').describe(20), '收集 20 位本传人才');
    assert.equal(track('dlc').describe(5), '收集 5 位星命诀人才');
    assert.equal(track('favorites').describe(1), '标为心腹 1 位人才');
    assert.equal(track('exchange').describe(1), '兑换 1 位指定人才');
    assert.equal(track('peak').describe(1), '收集 1 位至少一项五维 ≥ 90 的人才');

    const rarityTracks: Array<[string, string]> = [
        ['n', '庸'],
        ['r', '众'],
        ['sr', '才'],
        ['ssr', '英'],
        ['ur', '奇']
    ];
    for (const [id, label] of rarityTracks) {
        const item = track(id);
        assert.equal(item.rarity, id.toUpperCase(), id);
        assert.match(item.describe(7), new RegExp(`位${label}级人才`), id);
    }
});

test('trophyCount: 汇总用的「里程」轨道不计入里程碑总数，分子不会超过总阶梯数', () => {
    const save = { ...emptySave(0), trophies: { ur: 1, rainbow: 2, total: 3 } };
    assert.equal(trophyCount(save), 3);
    assert.ok(trophyCount(save) <= TROPHY_TOTAL_STEPS);
});

test('buildTrophyStats: 心腹只统计持有且仍在卡池的卡', () => {
    const cards = [card('bio:a:base:0', 'SR', { edition: 'base' }), card('bio:b:base:0', 'R', { edition: 'base' })];
    const save = { ...saveWithCards([cards[0]!]), favorites: ['bio:a:base:0', 'bio:b:base:0', 'bio:gone:base:0'] };
    assert.equal(buildTrophyStats(cards, save).favorites, 1);
});

test('buildTrophyStats: 连续招纳天数只认今天或昨天，隔天即视为中断', () => {
    const now = new Date(2026, 0, 10, 12, 0, 0).getTime();
    const withDay = (lastPackDay: string) => ({ ...emptySave(now), stats: { ...emptySave(now).stats, streak: 5, lastPackDay } });
    assert.equal(buildTrophyStats([], withDay('2026-01-10'), now).streak, 5);
    assert.equal(buildTrophyStats([], withDay('2026-01-09'), now).streak, 5);
    assert.equal(buildTrophyStats([], withDay('2026-01-08'), now).streak, 0);
});
