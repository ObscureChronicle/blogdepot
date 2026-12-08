import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adjustFormRarities, applyRarityOverride, baseRarity, scoreFourStats } from '../src/utils/gacha-rarity.ts';

test('scoreFourStats: 只累加统御、武勇、智略、魅力，气运不参与', () => {
    assert.equal(scoreFourStats([90, 85, 84, 95, 93]), 90 + 84 + 95 + 93);
    assert.equal(scoreFourStats([100, 100, 0, 0, 0]), 100);
});

test('baseRarity: 360 / 330 两条阈值', () => {
    assert.equal(baseRarity(360), 'UR');
    assert.equal(baseRarity(359), 'SSR');
    assert.equal(baseRarity(330), 'SSR');
    assert.equal(baseRarity(329), 'SR');
});

test('adjustFormRarities: 单形态保持基础档位', () => {
    assert.deepEqual(adjustFormRarities([300]), ['SR']);
    assert.deepEqual(adjustFormRarities([340]), ['SSR']);
    assert.deepEqual(adjustFormRarities([365]), ['UR']);
});

test('adjustFormRarities: 最高形态提一档，其余降一档', () => {
    // 三个形态基础都是 UR，最高的是第二个
    assert.deepEqual(adjustFormRarities([362, 369, 364]), ['SSR', 'UR', 'SSR']);
});

test('adjustFormRarities: 降档下限为 SR', () => {
    assert.deepEqual(adjustFormRarities([200, 100]), ['SSR', 'SR']);
});

test('adjustFormRarities: 并列最高时只提升第一个', () => {
    assert.deepEqual(adjustFormRarities([330, 330]), ['UR', 'SR']);
});

test('applyRarityOverride: 覆盖表为空时原样返回，有配置时生效', () => {
    assert.equal(applyRarityOverride('bio:caocao:base:0', 'SSR', {}), 'SSR');
    assert.equal(applyRarityOverride('bio:caocao:base:0', 'SSR', { 'bio:caocao:base:0': 'UR' }), 'UR');
});
