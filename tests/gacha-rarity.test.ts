import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    adjustFormRarities,
    applyRarityOverride,
    baseRarity,
    normalizeTraitName,
    scoreFourStats,
    scoreSecondaryStats,
    traitScore
} from '../src/utils/gacha-rarity.ts';
import {
    EDITION_FILTER_OPTIONS,
    KIND_FILTER_OPTIONS,
    OWNERSHIP_FILTER_OPTIONS,
    RARITY_FILTER_OPTIONS,
    RARITY_FILTER_OPTIONS_DESC,
    SORT_FILTER_OPTIONS
} from '../src/data/gacha-config.ts';

/** 与 trait-meta 一致的等级表：霸者顶级、国士专属、跋扈负面，其余普通 */
const LEVELS: Record<string, number> = { 霸者: 1, 国士: 2, 跋扈: 3 };

test('scoreFourStats: 只累加统御、武勇、智略、魅力，气运不参与', () => {
    assert.equal(scoreFourStats([90, 85, 84, 95, 93]), 90 + 84 + 95 + 93);
    assert.equal(scoreFourStats([100, 100, 0, 0, 0]), 100);
});

test('scoreSecondaryStats: 胆识 + 冷静，没有 data2 按 0 计', () => {
    assert.equal(scoreSecondaryStats([8, 9]), 17);
    assert.equal(scoreSecondaryStats([]), 0);
    assert.equal(scoreSecondaryStats(undefined), 0);
});

test('normalizeTraitName: 去掉强化别名的星号', () => {
    assert.equal(normalizeTraitName('豪桀*'), '豪桀');
    assert.equal(normalizeTraitName('豪桀'), '豪桀');
});

test('traitScore: 顶级 5 / 专属 3 / 负面 0.5 / 普通 1，带 * 的强化名按专属 3 分计', () => {
    assert.equal(traitScore(['霸者'], LEVELS), 5);
    assert.equal(traitScore(['国士'], LEVELS), 3);
    assert.equal(traitScore(['跋扈'], LEVELS), 0.5);
    assert.equal(traitScore(['中原'], LEVELS), 1);
    // 强化别名对应的词条不设 level，这里不查等级表，固定按专属算
    assert.equal(traitScore(['豪桀*'], LEVELS), 3);
    assert.equal(traitScore(['豪桀*'], {}), 3);
    assert.equal(traitScore(['霸者', '国士*', '中原', '跋扈'], LEVELS), 5 + 3 + 1 + 0.5);
    // 没有等级表时普通特性仍按 1 分
    assert.equal(traitScore(['霸者'], {}), 1);
});

test('baseRarity: 胆识+冷静与特质分的组合条件', () => {
    // UR：16/5，或 13/6
    assert.equal(baseRarity(16, 5), 'UR');
    assert.equal(baseRarity(13, 6), 'UR');
    assert.equal(baseRarity(18, 6), 'UR');
    // 只差一项就落到 SSR
    assert.equal(baseRarity(16, 4), 'SSR');
    assert.equal(baseRarity(12, 6), 'SSR');
    // SSR：13/4，或 10/5
    assert.equal(baseRarity(13, 4), 'SSR');
    assert.equal(baseRarity(10, 5), 'SSR');
    assert.equal(baseRarity(15, 4.5), 'SSR');
    // SR：10/2
    assert.equal(baseRarity(10, 2), 'SR');
    assert.equal(baseRarity(12, 3), 'SR');
    // 其余为 R
    assert.equal(baseRarity(10, 1.5), 'R');
    assert.equal(baseRarity(9, 5), 'R');
    assert.equal(baseRarity(0, 0), 'R');
});

test('adjustFormRarities: 单形态保持原档', () => {
    assert.deepEqual(adjustFormRarities(['UR'], [300]), ['UR']);
    assert.deepEqual(adjustFormRarities(['R'], [200]), ['R']);
    assert.deepEqual(adjustFormRarities(['SSR'], [340]), ['SSR']);
});

test('adjustFormRarities: 四维最高的形态原样保留，其余形态只有算成 UR 时降到 SSR', () => {
    // 四维和最高的是第二个：它保持 UR；第一个 UR 降到 SSR；SR 与 R 不变
    assert.deepEqual(adjustFormRarities(['UR', 'UR', 'SR', 'R'], [362, 369, 364, 300]), ['SSR', 'UR', 'SR', 'R']);
});

test('adjustFormRarities: 并列最高时第一个可以保留 UR，其余算成的 UR 降到 SSR', () => {
    assert.deepEqual(adjustFormRarities(['UR', 'UR'], [330, 330]), ['UR', 'SSR']);
});

test('adjustFormRarities: 最高形态是 R 时其余形态也不变', () => {
    assert.deepEqual(adjustFormRarities(['SR', 'R'], [200, 300]), ['SR', 'R']);
});

test('applyRarityOverride: 覆盖表为空时原样返回，有配置时生效', () => {
    assert.equal(applyRarityOverride('bio:caocao:base:0', 'SSR', {}), 'SSR');
    assert.equal(applyRarityOverride('bio:caocao:base:0', 'SSR', { 'bio:caocao:base:0': 'UR' }), 'UR');
});

test('筛选选项：稀有度升序 / 降序都以「全部」开头，文案取自 RARITY_LABELS', () => {
    assert.deepEqual(
        RARITY_FILTER_OPTIONS.map((option) => option.value),
        ['all', 'N', 'R', 'SR', 'SSR', 'UR']
    );
    assert.deepEqual(
        RARITY_FILTER_OPTIONS_DESC.map((option) => option.value),
        ['all', 'UR', 'SSR', 'SR', 'R', 'N']
    );
    assert.deepEqual(
        RARITY_FILTER_OPTIONS.map((option) => option.label),
        ['全部', '庸', '众', '才', '英', '奇']
    );
    assert.equal(EDITION_FILTER_OPTIONS.length, 3);
    assert.deepEqual(
        KIND_FILTER_OPTIONS.map((option) => option.label),
        ['全部', '人物', '兵种']
    );
    assert.deepEqual(
        OWNERSHIP_FILTER_OPTIONS.map((option) => option.label),
        ['全部', '已收集', '未收集']
    );
    assert.deepEqual(
        SORT_FILTER_OPTIONS.map((option) => option.value),
        ['name', 'rarity']
    );
});
