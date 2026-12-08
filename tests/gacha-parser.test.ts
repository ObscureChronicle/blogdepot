import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { buildGachaCards, type GachaSourceEntry } from '../src/utils/gacha-parser.ts';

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

test('解析曹操：两个本传形态 + 星命诀，最高形态提档、其余降档', () => {
    const cards = buildGachaCards([entry('bio', 'caocao')]);
    assert.equal(cards.length, 3);
    assert.deepEqual(
        cards.map((card) => [card.id, card.rarity, card.subtitle]),
        [
            ['bio:caocao:base:0', 'SSR', '奋武将军'],
            ['bio:caocao:base:1', 'UR', '魏武挥鞭'],
            ['bio:caocao:dlc', 'SSR', '星命诀']
        ]
    );
    assert.deepEqual(cards[0].data, [90, 85, 84, 95, 93]);
    assert.deepEqual(cards[0].data2, [8, 9]);
    assert.deepEqual(cards[0].traits, ['中原', '明候']);
    assert.deepEqual(cards[0].classNames, ['近卫刀兵', '施令刀兵', '虎豹骑']);
    assert.equal(cards[2].href, '/projects/bio/caocao/');
    assert.ok(cards.every((card) => card.href.endsWith('/')));
});

test('解析单形态人物：保持基础档位，形态名缺省写本传', () => {
    const [card] = buildGachaCards([entry('bio', 'agui')]);
    assert.equal(card.rarity, 'SR');
    assert.equal(card.subtitle, '本传');
    assert.equal(card.id, 'bio:agui:base:0');
    assert.deepEqual(card.traits, ['氐賨', '冯河']);
});

test('解析无属性人物：R 卡，名称为背景人物', () => {
    const [card] = buildGachaCards([entry('bio', 'baoxin')]);
    assert.equal(card.rarity, 'R');
    assert.equal(card.kind, 'character');
    assert.equal(card.subtitle, '背景人物');
    assert.equal(card.data, undefined);
    assert.match(card.href, /^\/projects\/bio\/.+\/$/);
});

test('解析兵种：N 卡，description 去掉 HTML 并回退到正文第一段', () => {
    const [card] = buildGachaCards([entry('class', 'changchong')]);
    assert.equal(card.rarity, 'N');
    assert.equal(card.kind, 'class');
    assert.equal(card.subtitle, '轻步兵系');
    assert.equal(card.description, '长虫是《后汉稽异录》中的一种特殊兵种。');
    assert.equal(card.href, '/projects/class/changchong/');
});

test('兵种总览页不进入卡池', () => {
    const cards = buildGachaCards([
        {
            id: 'class/00_class',
            title: '兵种总览',
            body: '---\ntitle: 兵种总览\n---\n\n正文'
        }
    ]);
    assert.deepEqual(cards, []);
});

test('只讲概念的兵种 .md 页面不进入卡池', () => {
    const body = readFileSync(join(ROOT, 'class', '01_formation.md'), 'utf8');
    assert.deepEqual(buildGachaCards([{ id: 'class/01_formation', title: '阵型', body }]), []);
});

test('没有 Layout_Classes 组件的星命诀兵种仍然进入卡池', () => {
    const [card] = buildGachaCards([entry('class', 'formation_circle')]);
    assert.equal(card.rarity, 'N');
    assert.equal(card.kind, 'class');
    assert.equal(card.subtitle, '兵种');
    assert.match(card.description ?? '', /圆阵是用以协防友军的阵型/);
});

test('全量卡池：633 张，各档数量与定档规则一致', () => {
    const cards = buildGachaCards([...allEntries('bio'), ...allEntries('class')]);
    assert.equal(cards.length, 633);
    const counts = cards.reduce<Record<string, number>>((result, card) => {
        result[card.rarity] = (result[card.rarity] ?? 0) + 1;
        return result;
    }, {});
    assert.deepEqual(counts, { N: 95, R: 103, SR: 337, SSR: 77, UR: 21 });
    assert.equal(new Set(cards.map((card) => card.id)).size, cards.length);
});
