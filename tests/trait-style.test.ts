import assert from 'node:assert/strict';
import { test } from 'node:test';
import { traitPresentation, traitStyleAttr, traitStyleObject } from '../src/utils/trait-style.ts';

test('traitPresentation: 颜色按词条 level 派生，普通特性不染色也不发光', () => {
    const top = traitPresentation('霸者', { 霸者: 1 });
    assert.equal(top.color, 'var(--trait-top)');
    assert.equal(top.glow, true);
    assert.equal(top.href, '/projects/trait/bazhe/');

    const special = traitPresentation('国士', { 国士: 2 });
    assert.equal(special.color, 'var(--trait-super)');
    assert.equal(special.glow, false);

    const bad = traitPresentation('跋扈', { 跋扈: 3 });
    assert.equal(bad.color, 'var(--trait-bad)');
    assert.equal(bad.glow, false);

    const ordinary = traitPresentation('冯河', {});
    assert.equal(ordinary.color, undefined);
    assert.equal(ordinary.glow, false);
});

test('traitPresentation: 强化别名去星、取登记配色，等级表里的同名项不影响', () => {
    const enhanced = traitPresentation('豪桀*', { '豪桀*': 2 });
    assert.equal(enhanced.bareName, '豪桀');
    assert.equal(enhanced.strengthened, true);
    assert.equal(enhanced.color, 'var(--trait-super)');
    assert.equal(enhanced.glow, false);
    assert.equal(enhanced.href, '/projects/trait/haojie/');
});

test('traitPresentation: 地域特性由 trait-meta 的 region 识别', () => {
    assert.equal(traitPresentation('中原').regional, true);
    assert.equal(traitPresentation('国士').regional, false);
});

test('traitStyleAttr: 服务端 style 字符串与发光格式固定，不染色时返回 undefined', () => {
    assert.equal(traitStyleAttr(traitPresentation('霸者', { 霸者: 1 })), 'color: var(--trait-top); text-shadow: 0 0 8px var(--trait-top), 0 0 12px var(--trait-top)');
    assert.equal(traitStyleAttr(traitPresentation('国士', { 国士: 2 })), 'color: var(--trait-super)');
    assert.equal(traitStyleAttr(traitPresentation('冯河', {})), undefined);
});

test('traitStyleObject: 浏览器端样式对象与字符串版本同源', () => {
    assert.deepEqual(traitStyleObject(traitPresentation('霸者', { 霸者: 1 })), {
        color: 'var(--trait-top)',
        textShadow: '0 0 8px var(--trait-top), 0 0 12px var(--trait-top)'
    });
    assert.deepEqual(traitStyleObject(traitPresentation('国士', { 国士: 2 })), { color: 'var(--trait-super)' });
    assert.equal(traitStyleObject(traitPresentation('冯河', {})), undefined);
});
