import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ART_OF_WAR_GROWTH } from '../src/data/art-of-war-growth.ts';
import { TRAIT_MAP } from '../src/data/trait-meta.ts';
import { artNames, findArtLearners, formatRequirement, formatTraitLevel, maxLevelCount, type CharacterGrowth } from '../src/utils/art-of-war-growth.ts';
import { extractTitle } from '../src/utils/wiki-link-parser.ts';

const ROOT = 'src/content/projects';
const read = (dir: string, slug: string) => fs.readFileSync(path.join(ROOT, dir, `${slug}.mdx`), 'utf8');

test('formatRequirement: renders each requirement kind', () => {
    assert.equal(formatRequirement(5), 'Lv5');
    assert.equal(formatRequirement('33/剧情'), 'Lv33 或剧情');
    assert.equal(formatRequirement('剧情'), '剧情');
    assert.equal(formatRequirement('仅剧情'), '仅剧情');
    assert.equal(formatRequirement('初始'), '初始');
    assert.equal(formatRequirement(null), '—');
    assert.equal(formatTraitLevel(19), 'Lv19');
    assert.equal(formatTraitLevel('初始'), '初始');
});

test('maxLevelCount: counts up to the highest level that has a requirement', () => {
    assert.equal(maxLevelCount([]), 0);
    assert.equal(
        maxLevelCount([
            { name: '甲', levels: [1, 2] },
            { name: '乙', levels: [3, null, 5, null] }
        ]),
        3
    );
});

test('findArtLearners: finds every route that learns the art, including 三选一 arts', () => {
    const growth: Record<string, CharacterGrowth> = {
        a: {
            name: '甲',
            routes: [
                {
                    route: '武勇路线',
                    arts: [
                        { name: '鼓舞', levels: [1] },
                        { name: ['霸道', '王道', '帝道'], levels: ['剧情'] }
                    ],
                    traits: []
                },
                { route: '智略路线', arts: [{ name: '奇袭', levels: [1] }], traits: [] }
            ]
        },
        b: {
            name: '乙',
            routes: [
                {
                    arts: [
                        { name: '练兵', levels: [2] },
                        { name: '鼓舞', levels: [3] }
                    ],
                    traits: []
                }
            ]
        }
    };
    assert.deepEqual(
        findArtLearners('鼓舞', growth).map(({ slug, route, order }) => [slug, route, order]),
        [
            ['a', '武勇路线', 1],
            ['b', undefined, 2]
        ]
    );
    assert.deepEqual(
        findArtLearners('王道', growth).map(({ slug, order }) => [slug, order]),
        [['a', 2]]
    );
});

test('ART_OF_WAR_GROWTH (real data): every character key is a bio entry with the same title', () => {
    for (const [slug, character] of Object.entries(ART_OF_WAR_GROWTH)) {
        assert.ok(fs.existsSync(path.join(ROOT, 'bio', `${slug}.mdx`)), `bio/${slug}.mdx 不存在`);
        assert.equal(extractTitle(read('bio', slug)), character.name, slug);
        assert.ok(character.routes.length > 0, slug);
        // 只有一条路线时不写路线名；多条路线时每条都要有名字，用作切换按钮文字
        if (character.routes.length > 1)
            assert.ok(
                character.routes.every((r) => r.route),
                slug
            );
        else assert.equal(character.routes[0].route, undefined, slug);
    }
});

test('ART_OF_WAR_GROWTH (real data): every art has a 本传 entry with enough levels', () => {
    const entries = new Map(
        fs
            .readdirSync(path.join(ROOT, 'art-of-war'))
            .filter((f) => f.endsWith('.mdx'))
            .map((f) => {
                const raw = fs.readFileSync(path.join(ROOT, 'art-of-war', f), 'utf8');
                return [extractTitle(raw), raw.match(/^\s*\{\s*level:/gm)?.length ?? 0] as const;
            })
    );
    for (const character of Object.values(ART_OF_WAR_GROWTH)) {
        for (const route of character.routes) {
            for (const art of route.arts) {
                for (const name of artNames(art)) {
                    assert.ok(entries.has(name), `${character.name}：军略「${name}」没有词条`);
                    const used = maxLevelCount([art]);
                    assert.ok(used <= entries.get(name)!, `${character.name}：军略「${name}」用到第 ${used} 级，词条只有 ${entries.get(name)} 级`);
                }
            }
        }
    }
});

test('ART_OF_WAR_GROWTH (real data): 廖豪的智略路线使用更正后的特质，而不是表格照抄的武勇路线', () => {
    const traits = ART_OF_WAR_GROWTH.liaohao.routes.map((r) => [r.route, r.traits.map((t) => t.name)]);
    assert.deepEqual(traits, [
        ['武勇路线', ['青徐', '豪桀', '长驱', '骁勇']],
        ['智略路线', ['青徐', '豪桀', '明候', '审慎']]
    ]);
});

test('ART_OF_WAR_GROWTH (real data): every trait links to a trait entry', () => {
    for (const character of Object.values(ART_OF_WAR_GROWTH)) {
        for (const route of character.routes) {
            for (const trait of route.traits) {
                assert.ok(TRAIT_MAP[trait.name]?.link, `${character.name}：特质「${trait.name}」不在 TRAIT_MAP 里`);
                if (trait.replaces)
                    assert.ok(
                        route.traits.some((t) => t.name === trait.replaces),
                        `${character.name}：「${trait.name}」替代的「${trait.replaces}」不在同一路线`
                    );
            }
        }
    }
});
