import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    formatProjectTitle,
    getProjectCategory,
    getProjectCategoryName,
    groupBy,
    isOverviewProject,
    parseOverviewLinkOrder,
    pickFeaturedProjects,
    sortProjectsByOverviewOrder,
    sortProjectsForNeighbors,
    sortProjectsOverviewFirst,
    withNeighbors
} from '../src/utils/neighbor-utils.ts';
import { projectEntry } from './helpers/fixtures.ts';

test('withNeighbors: first item has no prev, last item has no next', () => {
    const result = withNeighbors(['a', 'b', 'c']);
    assert.deepEqual(result, [
        { item: 'a', prev: null, next: 'b' },
        { item: 'b', prev: 'a', next: 'c' },
        { item: 'c', prev: 'b', next: null }
    ]);
});

test('withNeighbors: a single item has neither prev nor next', () => {
    assert.deepEqual(withNeighbors(['only']), [{ item: 'only', prev: null, next: null }]);
});

test('withNeighbors: empty input returns empty array', () => {
    assert.deepEqual(withNeighbors([]), []);
});

test('groupBy: keeps first-seen group order and input order within each group', () => {
    const groups = groupBy(['b1', 'a1', 'b2', 'a2'], (s) => s[0]);
    assert.deepEqual([...groups.keys()], ['b', 'a']);
    assert.deepEqual(groups.get('b'), ['b1', 'b2']);
    assert.deepEqual(groups.get('a'), ['a1', 'a2']);
});

test('getProjectCategory: returns the first non wiki-* tag regardless of position', () => {
    assert.equal(getProjectCategory({ id: 'caocao', data: { tags: ['wiki-c', 'biography'] } }), 'biography');
    assert.equal(getProjectCategory({ id: 'caocao', data: { tags: ['biography', 'wiki-c'] } }), 'biography');
});

test('getProjectCategory: falls back to the entry id when there is no category tag', () => {
    assert.equal(getProjectCategory({ id: 'reference', data: { tags: ['wiki-r'] } }), 'reference');
    assert.equal(getProjectCategory({ id: 'empty', data: { tags: [] } }), 'empty');
});

test('getProjectCategoryName: maps the category tag to its Chinese display name', () => {
    assert.equal(getProjectCategoryName({ id: 'bio/chendao', data: { tags: ['biography'] } }), '人物');
    assert.equal(getProjectCategoryName({ id: 'treasure/chendao', data: { tags: ['equipment'] } }), '兵装');
    assert.equal(getProjectCategoryName({ id: 'disambiguation/chendao', data: { tags: ['wiki-c', 'disambiguation'] } }), '消歧义');
});

test('getProjectCategoryName: returns null when there is no registered category tag', () => {
    assert.equal(getProjectCategoryName({ id: 'x', data: { tags: ['wiki-x'] } }), null);
    assert.equal(getProjectCategoryName({ id: 'x', data: { tags: ['not-registered'] } }), null);
});

test('formatProjectTitle: appends the category with a middle dot, or keeps the title as is', () => {
    assert.equal(formatProjectTitle('陈到', '人物'), '陈到 · 人物');
    assert.equal(formatProjectTitle('陈到', null), '陈到');
    assert.equal(formatProjectTitle('参考文献', '参考文献'), '参考文献');
});

test('pickFeaturedProjects: returns entries in the order of the id list', () => {
    const entries = [{ id: 'bio/a' }, { id: 'bio/b' }, { id: 'bio/c' }];
    assert.deepEqual(
        pickFeaturedProjects(['bio/c', 'bio/a'], entries).map((e) => e.id),
        ['bio/c', 'bio/a']
    );
});

test('pickFeaturedProjects: throws and names every missing id', () => {
    assert.throws(() => pickFeaturedProjects(['bio/a', 'bio/typo', 'bio/x'], [{ id: 'bio/a' }]), /bio\/typo、bio\/x/);
});

test('pickFeaturedProjects: an empty list returns an empty array', () => {
    assert.deepEqual(pickFeaturedProjects([], [{ id: 'bio/a' }]), []);
});

test('isOverviewProject: judges by the last segment of the id', () => {
    assert.equal(isOverviewProject({ id: 'class/00_total' }), true);
    assert.equal(isOverviewProject({ id: 'equipment/00_equipment-type' }), true);
    assert.equal(isOverviewProject({ id: 'class/bubing' }), false);
    // 目录名带 00_ 不算，只看文件名
    assert.equal(isOverviewProject({ id: '00_dir/bubing' }), false);
});

test('sortProjectsOverviewFirst: the overview comes first, the rest stay in pinyin order', () => {
    const entries = [
        projectEntry('class/qibing', { title: '骑兵' }),
        projectEntry('class/00_total', { title: '兵种' }),
        projectEntry('class/bubing', { title: '步兵' })
    ];
    assert.deepEqual(
        sortProjectsOverviewFirst(entries).map((e) => e.id),
        ['class/00_total', 'class/bubing', 'class/qibing']
    );
});

test('sortProjectsOverviewFirst: several overviews are sorted by pinyin among themselves', () => {
    const entries = [
        projectEntry('treasure/anzhu', { title: '暗珠' }),
        projectEntry('treasure/00_treasure-type', { title: '配饰' }),
        projectEntry('treasure/00_item-type', { title: '宝物' })
    ];
    assert.deepEqual(
        sortProjectsOverviewFirst(entries).map((e) => e.id),
        ['treasure/00_item-type', 'treasure/00_treasure-type', 'treasure/anzhu']
    );
});

test('sortProjectsOverviewFirst: without an overview it equals plain pinyin order and does not mutate input', () => {
    const entries = [projectEntry('stage/b', { title: '霸府' }), projectEntry('stage/a', { title: '阿贵' })];
    const original = [...entries];
    assert.deepEqual(
        sortProjectsOverviewFirst(entries).map((e) => e.id),
        ['stage/a', 'stage/b']
    );
    assert.deepEqual(entries, original);
});

test('parseOverviewLinkOrder: collects ../slug/ links in writing order, lowercased and deduplicated', () => {
    const body = [
        '1. <a href="../stage_02/">荥阳之战</a>',
        "2. <a href='../stage_01/'>蓼城之战</a>",
        ' - [支线](../stage_01ex/)',
        '3. <a href="../stage_DLC_01/">官渡之战·始</a>',
        '<a href="../stage_02/">重复</a> <a href="/projects/bio/caocao/">站内绝对地址不算</a>'
    ].join('\n');
    assert.deepEqual(parseOverviewLinkOrder(body), ['stage_02', 'stage_01', 'stage_01ex', 'stage_dlc_01']);
});

const stageEntry = (id: string, title: string, body = '') => ({ ...projectEntry(id, { title }), body });

test('sortProjectsByOverviewOrder: each overview is followed by the entries it lists; unlisted ones go last in pinyin order', () => {
    const entries = [
        stageEntry('stage/stage_dlc_01', '官渡之战·始'),
        stageEntry('stage/stage_02', '荥阳之战'),
        stageEntry('stage/zz_unlisted_b', '北'),
        stageEntry('stage/00_stage_dlc', '《星命诀》流程', '<a href="../stage_DLC_01/">官渡之战·始</a>\n<a href="../stage_01/">重复列出</a>'),
        stageEntry('stage/stage_01', '蓼城之战'),
        stageEntry('stage/zz_unlisted_a', '安'),
        stageEntry('stage/00_stage', '《后汉稽异录》流程', '<a href="../stage_01/">蓼城</a>\n<a href="../stage_02/">荥阳</a>\n<a href="../missing/">无此词条</a>')
    ];
    const original = [...entries];
    assert.deepEqual(
        sortProjectsByOverviewOrder(entries).map((e) => e.id),
        ['stage/00_stage', 'stage/stage_01', 'stage/stage_02', 'stage/00_stage_dlc', 'stage/stage_dlc_01', 'stage/zz_unlisted_a', 'stage/zz_unlisted_b']
    );
    assert.deepEqual(entries, original);
});

test('sortProjectsForNeighbors: only the stage category follows overview order', () => {
    const entries = [stageEntry('x/00_x', '总览', '<a href="../b/">乙</a>\n<a href="../a/">甲</a>'), stageEntry('x/a', '甲'), stageEntry('x/b', '乙')];
    assert.deepEqual(
        sortProjectsForNeighbors('stage', entries).map((e) => e.id),
        ['x/00_x', 'x/b', 'x/a']
    );
    assert.deepEqual(
        sortProjectsForNeighbors('biography', entries).map((e) => e.id),
        ['x/00_x', 'x/a', 'x/b']
    );
});
