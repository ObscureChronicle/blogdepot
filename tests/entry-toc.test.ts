import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildToc, type TocHeading } from '../src/utils/entry-toc.ts';

const section = (text: string, id?: string): TocHeading => ({ text, kind: 'section', id });
const group = (text: string): TocHeading => ({ text, kind: 'group' });

test('buildToc: flat sections use their text as id', () => {
    const toc = buildToc([section('剧中别称'), section('能力'), section('登场战役')]);
    assert.deepEqual(toc.ids, ['剧中别称', '能力', '登场战役']);
    assert.deepEqual(
        toc.items.map((e) => [e.text, e.children.length]),
        [
            ['剧中别称', 0],
            ['能力', 0],
            ['登场战役', 0]
        ]
    );
});

test('buildToc: punctuation and spaces become dashes, whitespace in text is collapsed', () => {
    const toc = buildToc([section('NE1：辉格史的悖论'), section('  视频流程   By zgzilmm ')]);
    assert.deepEqual(toc.ids, ['NE1-辉格史的悖论', '视频流程-By-zgzilmm']);
    assert.equal(toc.items[1].text, '视频流程 By zgzilmm');
});

test('buildToc: sections after a group are nested and prefixed with the group name', () => {
    const toc = buildToc([section('持有人'), group('本传'), section('说明'), section('兵种参数'), group('星命诀'), section('说明')]);
    assert.deepEqual(toc.ids, ['持有人', '本传', '本传-说明', '本传-兵种参数', '星命诀', '星命诀-说明']);
    assert.deepEqual(
        toc.items.map((e) => [e.text, e.children.map((c) => c.text)]),
        [
            ['持有人', []],
            ['本传', ['说明', '兵种参数']],
            ['星命诀', ['说明']]
        ]
    );
});

test('buildToc: duplicate ids get -2, -3 suffixes', () => {
    assert.deepEqual(buildToc([section('更多'), section('更多'), section('更多')]).ids, ['更多', '更多-2', '更多-3']);
});

test('buildToc: existing ids are kept and generated ids avoid them', () => {
    assert.deepEqual(buildToc([section('能力'), section('列传', '能力')]).ids, ['能力-2', '能力']);
});

test('buildToc: heading with no usable characters still gets an id', () => {
    assert.deepEqual(buildToc([section('——'), section('？')]).ids, ['section', 'section-2']);
});

const sub = (text: string, kind: TocHeading['kind'] = 'section', id?: string): TocHeading => ({ text, kind, id, level: 3 });
const detail = (text: string): TocHeading => ({ text, kind: 'section', level: 4 });

test('buildToc: level-3 headings nest under the nearest h2 and take its name as prefix', () => {
    // 特性总览：h2 分区下面是 h3 的版本标题与总表
    const toc = buildToc([section('地域特性'), sub('本传', 'group'), sub('星命诀', 'group'), section('个人特性'), sub('本传', 'group')]);
    assert.deepEqual(toc.ids, ['地域特性', '地域特性-本传', '地域特性-星命诀', '个人特性', '个人特性-本传']);
    assert.deepEqual(
        toc.items.map((e) => [e.text, e.children.map((c) => c.text)]),
        [
            ['地域特性', ['本传', '星命诀']],
            ['个人特性', ['本传']]
        ]
    );
});

test('buildToc: level-4 headings nest under the nearest h3 and use the full parent path as prefix', () => {
    const toc = buildToc([group('本传'), section('公式'), sub('5. 命中差与随机'), detail('5.1 基础伤害'), detail('5.2 命中差'), sub('6. 暴击计算')]);

    assert.deepEqual(toc.ids, [
        '本传',
        '本传-公式',
        '公式-5-命中差与随机',
        '公式-5-命中差与随机-5-1-基础伤害',
        '公式-5-命中差与随机-5-2-命中差',
        '公式-6-暴击计算'
    ]);
    assert.deepEqual(
        toc.items[0].children[0].children.map((entry) => [entry.text, entry.children.map((child) => child.text)]),
        [
            ['5. 命中差与随机', ['5.1 基础伤害', '5.2 命中差']],
            ['6. 暴击计算', []]
        ]
    );
});

test('buildToc: a level-3 group does not start a version group for the following h2', () => {
    const toc = buildToc([section('地域特性'), sub('本传', 'group'), section('个人特性')]);
    assert.deepEqual(
        toc.items.map((e) => e.text),
        ['地域特性', '个人特性']
    );
});

test('buildToc: level-3 headings under an h2 group, keeping existing ids', () => {
    // 兵种总览：本传下面是带 id 的兵种树卡片
    const toc = buildToc([group('本传'), sub('刀兵', 'section', 'ctree-刀兵'), sub('矛兵', 'section', 'ctree-矛兵'), group('星命诀')]);
    assert.deepEqual(toc.ids, ['本传', 'ctree-刀兵', 'ctree-矛兵', '星命诀']);
    assert.deepEqual(
        toc.items[0].children.map((c) => c.id),
        ['ctree-刀兵', 'ctree-矛兵']
    );
});

test('buildToc: same-named level-3 headings under different h2 groups get distinct ids', () => {
    const toc = buildToc([group('本传'), sub('有利状态'), group('星命诀'), sub('有利状态')]);
    assert.deepEqual(toc.ids, ['本传', '本传-有利状态', '星命诀', '星命诀-有利状态']);
});

test('buildToc: a level-3 heading before any h2 stays at the top level', () => {
    const toc = buildToc([sub('导言'), section('能力')]);
    assert.deepEqual(
        toc.items.map((e) => [e.text, e.children.length]),
        [
            ['导言', 0],
            ['能力', 0]
        ]
    );
});
