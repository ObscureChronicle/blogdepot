import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRAIT_TIER, sortTraits, traitTier } from '../src/utils/trait-sort.ts';

const LEVELS = { 霸者: 1, 国士: 2, 跋扈: 3 };

test('traitTier: 地域 → 顶级 → 专属 → 一般 → 负面', () => {
    assert.equal(traitTier('中原', LEVELS), TRAIT_TIER.region);
    assert.equal(traitTier('霸者', LEVELS), TRAIT_TIER.top);
    assert.equal(traitTier('国士', LEVELS), TRAIT_TIER.special);
    assert.equal(traitTier('明候', LEVELS), TRAIT_TIER.ordinary);
    assert.equal(traitTier('跋扈', LEVELS), TRAIT_TIER.bad);
    assert.ok(TRAIT_TIER.region < TRAIT_TIER.top);
    assert.ok(TRAIT_TIER.top < TRAIT_TIER.special);
    assert.ok(TRAIT_TIER.special < TRAIT_TIER.ordinary);
    assert.ok(TRAIT_TIER.ordinary < TRAIT_TIER.bad);
});

test('traitTier: 地域优先于等级，未登记的等级值视为一般', () => {
    assert.equal(traitTier('中原', { 中原: 3 }), TRAIT_TIER.region);
    for (const level of [0, 4, -1]) assert.equal(traitTier('明候', { 明候: level }), TRAIT_TIER.ordinary, String(level));
});

test('traitTier: 带 * 的强化别名按专属处理', () => {
    assert.equal(traitTier('豪桀*'), TRAIT_TIER.special);
    assert.equal(traitTier('豪桀*', { '豪桀*': 1 }), TRAIT_TIER.special);
});

test('sortTraits: 先按档次，再保持原下标顺序', () => {
    assert.deepEqual(sortTraits(['跋扈', '明候', '国士', '豪桀*', '霸者', '中原'], LEVELS), ['中原', '霸者', '国士', '豪桀*', '明候', '跋扈']);
});

test('sortTraits: 没有等级表时只把地域与强化名提前', () => {
    assert.deepEqual(sortTraits(['明候', '豪桀*', '中原', '跋扈']), ['中原', '豪桀*', '明候', '跋扈']);
});

test('sortTraits: 返回新数组，不修改入参', () => {
    const traits = ['跋扈', '中原'];
    const sorted = sortTraits(traits, LEVELS);
    assert.deepEqual(traits, ['跋扈', '中原']);
    assert.notEqual(sorted, traits);
    assert.deepEqual(sortTraits([], LEVELS), []);
});
