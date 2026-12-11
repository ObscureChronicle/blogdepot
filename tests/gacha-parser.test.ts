import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { TRAIT_MAP } from '../src/data/trait-meta.ts';
import { TROPHY_TRACKS } from '../src/data/gacha-trophies.ts';
import { buildGachaCards, type GachaSourceEntry } from '../src/utils/gacha-parser.ts';
import { extractTraitLevel } from '../src/utils/trait-level-parser.ts';

const ROOT = 'src/content/projects';

function entry(dir: 'bio' | 'class', slug: string): GachaSourceEntry {
    const body = readFileSync(join(ROOT, dir, `${slug}.mdx`), 'utf8');
    const title = body.match(/^title:\s*(.+)$/m)?.[1]?.trim() ?? slug;
    return { id: `${dir}/${slug}`, title, body };
}

function allEntries(dir: 'bio' | 'class'): GachaSourceEntry[] {
    return readdirSync(join(ROOT, dir))
        .filter((file) => file.endsWith('.mdx'))
        .map((file) => entry(dir, file.replace(/\.mdx$/, '')));
}

// 构建期的特征名 → level 映射在 src/utils/trait-levels.ts（用 import.meta.glob 扫词条，Node 下跑不了），
// 这里按同样的规则从磁盘重建一份：词条 slug → level，经 TRAIT_MAP 换成特性名 → level
const TRAIT_LEVELS: Record<string, number> = {};
{
    const levelsBySlug = new Map<string, number>();
    for (const file of readdirSync(join(ROOT, 'trait')).filter((name) => name.endsWith('.mdx'))) {
        const level = extractTraitLevel(readFileSync(join(ROOT, 'trait', file), 'utf8'));
        if (level !== undefined) levelsBySlug.set(file.replace(/\.mdx$/, ''), level);
    }
    for (const [name, info] of Object.entries(TRAIT_MAP)) {
        const slug = info.link.match(/\/projects\/trait\/([^/]+)\/$/)?.[1] ?? '';
        const level = levelsBySlug.get(slug);
        if (level !== undefined) TRAIT_LEVELS[name] = level;
    }
}

test('解析曹操：两个本传形态 + 星命诀，各形态分别定档，非最高形态算成奇时降到英', () => {
    const cards = buildGachaCards([entry('bio', 'caocao')], TRAIT_LEVELS);
    assert.equal(cards.length, 3);
    assert.deepEqual(
        cards.map((card) => [card.id, card.rarity, card.subtitle]),
        [
            // 奋武将军：17 / 2 → SR，非最高形态也不是奇，原样保留
            ['bio:caocao:base:0', 'SR', '奋武将军'],
            // 魏武挥鞭：17 / 9 → UR，四维和最高，保留奇
            ['bio:caocao:base:1', 'UR', '魏武挥鞭'],
            // 星命诀：17 / 13 → UR，非最高形态，降到英
            ['bio:caocao:dlc', 'SSR', '星命诀']
        ]
    );
    assert.deepEqual(cards[0].data, [90, 85, 84, 95, 93]);
    assert.deepEqual(cards[0].data2, [8, 9]);
    assert.deepEqual(cards[0].traits, ['中原', '明候']);
    // 卡面只带本卡有 level 的特性（中原、明候都是普通特性）
    assert.equal(cards[0].traitLevels, undefined);
    assert.deepEqual(cards[1].traitLevels, { 霸者: 1 });
    assert.deepEqual(cards[0].classNames, ['近卫刀兵', '施令刀兵', '虎豹骑']);
    assert.equal(cards[2].href, '/projects/bio/caocao/');
    assert.ok(cards.every((card) => card.href.endsWith('/')));
});

test('解析单形态人物：胆识+冷静不足 10 时落到 R，形态名缺省写本传', () => {
    const [card] = buildGachaCards([entry('bio', 'agui')], TRAIT_LEVELS);
    assert.equal(card.rarity, 'R');
    assert.equal(card.subtitle, '本传');
    assert.equal(card.id, 'bio:agui:base:0');
    assert.deepEqual(card.traits, ['氐賨', '冯河']);
    // 普通特性没有 level，不带等级表
    assert.equal(card.traitLevels, undefined);
});

test('解析无属性人物：R 卡，名称为背景人物', () => {
    const [card] = buildGachaCards([entry('bio', 'baoxin')], TRAIT_LEVELS);
    assert.equal(card.rarity, 'R');
    assert.equal(card.kind, 'character');
    assert.equal(card.subtitle, '背景人物');
    assert.equal(card.data, undefined);
    assert.match(card.href, /^\/projects\/bio\/.+\/$/);
});

test('解析兵种：N 卡，description 去掉 HTML 并回退到正文第一段', () => {
    const [card] = buildGachaCards([entry('class', 'changmaoqi')], TRAIT_LEVELS);
    assert.equal(card.rarity, 'N');
    assert.equal(card.kind, 'class');
    assert.equal(card.subtitle, '轻骑兵系');
    assert.equal(card.description, '强化了「驰突」效果和攻击力的矛骑兵。');
    assert.equal(card.href, '/projects/class/changmaoqi/');
});

test('长虫、城门不计入卡池', () => {
    for (const slug of ['changchong', 'chengmen']) {
        assert.deepEqual(buildGachaCards([entry('class', slug)], TRAIT_LEVELS), [], slug);
    }
});

test('兵种总览页不进入卡池', () => {
    const cards = buildGachaCards(
        [
            {
                id: 'class/00_class',
                title: '兵种总览',
                body: '---\ntitle: 兵种总览\n---\n\n正文'
            }
        ],
        TRAIT_LEVELS
    );
    assert.deepEqual(cards, []);
});

test('只讲概念的兵种 .md 页面不进入卡池', () => {
    const body = readFileSync(join(ROOT, 'class', '01_formation.md'), 'utf8');
    assert.deepEqual(buildGachaCards([{ id: 'class/01_formation', title: '阵型', body }], TRAIT_LEVELS), []);
});

test('没有 Layout_Classes 组件的星命诀兵种仍然进入卡池', () => {
    const [card] = buildGachaCards([entry('class', 'formation_circle')], TRAIT_LEVELS);
    assert.equal(card.rarity, 'N');
    assert.equal(card.kind, 'class');
    assert.equal(card.subtitle, '兵种');
    assert.match(card.description ?? '', /圆阵是用以协防友军的阵型/);
});

test('全量卡池：631 张，各档数量与定档规则一致', () => {
    const cards = buildGachaCards([...allEntries('bio'), ...allEntries('class')], TRAIT_LEVELS);
    assert.equal(cards.length, 631);
    const counts = cards.reduce<Record<string, number>>((result, card) => {
        result[card.rarity] = (result[card.rarity] ?? 0) + 1;
        return result;
    }, {});
    assert.deepEqual(counts, { N: 93, R: 234, SR: 132, SSR: 132, UR: 40 });
    assert.equal(new Set(cards.map((card) => card.id)).size, cards.length);
});

test('奖杯里按稀有度、兵种收藏的轨道，最后一阶不超过卡池中的对应张数', () => {
    const cards = buildGachaCards([...allEntries('bio'), ...allEntries('class')], TRAIT_LEVELS);
    const counts: Record<string, number> = {};
    for (const card of cards) counts[card.rarity] = (counts[card.rarity] ?? 0) + 1;
    for (const track of TROPHY_TRACKS.filter((item) => ['n', 'r', 'sr', 'ssr', 'ur'].includes(item.metric))) {
        const lastGoal = track.steps[track.steps.length - 1].goal;
        assert.ok(lastGoal <= (counts[track.metric.toUpperCase()] ?? 0), `${track.name}：最后一阶 ${lastGoal} 超过卡池数量`);
    }
    const classTrack = TROPHY_TRACKS.find((item) => item.id === 'class');
    assert.ok(classTrack);
    const classCount = cards.filter((card) => card.kind === 'class').length;
    const lastGoal = classTrack.steps[classTrack.steps.length - 1].goal;
    assert.ok(lastGoal <= classCount, `${classTrack.name}：最后一阶 ${lastGoal} 超过兵种数量 ${classCount}`);
});
