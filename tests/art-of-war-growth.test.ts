import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { TRAIT_MAP } from '../src/data/trait-meta.ts';
import {
    artNames,
    artNote,
    BRANCH_ART_NOTE,
    buildGrowthIndex,
    extractGrowthRoutes,
    findArtLearners,
    formatRequirement,
    formatTraitLevel,
    maxLevelCount,
    plainTraitName,
    type CharacterGrowth
} from '../src/utils/art-of-war-growth.ts';
import { extractTitle } from '../src/utils/wiki-link-parser.ts';

const ROOT = 'src/content/projects';
const read = (dir: string, slug: string) => fs.readFileSync(path.join(ROOT, dir, `${slug}.mdx`), 'utf8');
const BIO_FILES = Object.fromEntries(
    fs
        .readdirSync(path.join(ROOT, 'bio'))
        .filter((f) => f.endsWith('.mdx'))
        .map((f) => [path.join(ROOT, 'bio', f), read('bio', f.replace(/\.mdx$/, ''))])
);
const GROWTH = buildGrowthIndex(BIO_FILES, extractTitle);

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

test('extractGrowthRoutes: parses the MDX prop, including 三选一 arts, null levels, notes and replaces', () => {
    const raw = `<CharacterWiki
  baseForms={[{ data: [1, 1, 1, 1, 1], data2: [1, 1], traits: ['甲'] }]}
  growthRoutes={[
    {
      route: '武勇路线',
      form: '后期',
      arts: [
        { name: '鼓舞', levels: ['剧情', 5, "33/剧情", null, '仅剧情'] }, // 行尾注释
        { name: ['霸道', '王道', '帝道'], levels: ['剧情'] },
        { name: '奇袭', levels: [3], note: 'Ⅰ：说明' },
      ],
      traits: [
        { name: '豪桀*', level: '初始' },
        { name: '悬壶', level: 12, replaces: '针砭' }
      ]
    },
    { route: '智略路线', arts: [], traits: [] }
  ]}
/>`;
    const routes = extractGrowthRoutes(raw)!;
    assert.equal(routes.length, 2);
    assert.equal(routes[0].form, '后期');
    assert.equal(routes[1].form, undefined);
    assert.deepEqual(routes[0].arts[0], { name: '鼓舞', levels: ['剧情', 5, '33/剧情', null, '仅剧情'] });
    assert.deepEqual(routes[0].arts[1].name, ['霸道', '王道', '帝道']);
    assert.equal(artNote(routes[0].arts[1]), BRANCH_ART_NOTE);
    assert.equal(artNote(routes[0].arts[2]), 'Ⅰ：说明');
    assert.deepEqual(routes[0].traits[1], { name: '悬壶', level: 12, replaces: '针砭' });
    assert.equal(plainTraitName(routes[0].traits[0].name), '豪桀');
});

test('extractGrowthRoutes: returns undefined without the prop and throws on malformed data', () => {
    assert.equal(extractGrowthRoutes(`<CharacterWiki baseForms={[]} />`), undefined);
    assert.throws(() => extractGrowthRoutes(`growthRoutes={[{ arts: [{ name: '甲', levels: ['lv5'] }], traits: [] }]}`), /lv5/);
    assert.throws(() => extractGrowthRoutes(`growthRoutes={[{ arts: [], traits: [], art: [] }]}`), /未知字段 art/);
    assert.throws(() => extractGrowthRoutes(`growthRoutes={[{ form: 1, arts: [], traits: [] }]}`), /form 应为字符串/);
    assert.throws(() => extractGrowthRoutes(`growthRoutes={[{ arts: [], traits: [] }, { arts: [], traits: [] }]}`), /缺少 route/);
    assert.throws(() => extractGrowthRoutes(`growthRoutes={[{ arts: [{ name: '甲' levels: [1] }], traits: [] }]}`), /逗号/);
});

test('buildGrowthIndex: keys entries by slug and skips files without growthRoutes', () => {
    const index = buildGrowthIndex(
        {
            '/x/bio/jia.mdx': `---\ntitle: 甲\n---\n<C growthRoutes={[{ arts: [{ name: '鼓舞', levels: [1] }], traits: [] }]} />`,
            '/x/bio/yi.mdx': `---\ntitle: 乙\n---\n<C />`
        },
        extractTitle
    );
    assert.deepEqual(Object.keys(index), ['jia']);
    assert.equal(index.jia.name, '甲');
});

test('growthRoutes (real data): every character key is a bio entry with the same title', () => {
    // 成长表收录的 30 名队友都已迁进词条
    assert.equal(Object.keys(GROWTH).length, 30);
    for (const [slug, character] of Object.entries(GROWTH)) {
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

test('growthRoutes (real data): every art has a 本传 entry with enough levels', () => {
    const entries = new Map(
        fs
            .readdirSync(path.join(ROOT, 'art-of-war'))
            .filter((f) => f.endsWith('.mdx'))
            .map((f) => {
                const raw = fs.readFileSync(path.join(ROOT, 'art-of-war', f), 'utf8');
                return [extractTitle(raw), raw.match(/^\s*\{\s*level:/gm)?.length ?? 0] as const;
            })
    );
    for (const character of Object.values(GROWTH)) {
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

test('growthRoutes (real data): 廖豪、沮授的每条路线都对应一个形态', () => {
    assert.deepEqual(
        GROWTH.liaohao.routes.map((r) => [r.route, r.form]),
        [
            ['武勇路线', '西陲牧守'],
            ['智略路线', '军师刺史']
        ]
    );
    assert.deepEqual(
        GROWTH.jushou.routes.map((r) => [r.route, r.form]),
        [
            ['监军路线', '监统三军'],
            ['忠志路线', '忠志之士'],
            ['谋士路线', '袁氏谋主']
        ]
    );
});

test('growthRoutes (real data): 廖豪的智略路线是明候、审慎（成长表照抄了武勇路线）', () => {
    const traits = GROWTH.liaohao.routes.map((r) => [r.route, r.traits.map((t) => plainTraitName(t.name))]);
    assert.deepEqual(traits, [
        ['武勇路线', ['青徐', '豪桀', '长驱', '骁勇']],
        ['智略路线', ['青徐', '豪桀', '明候', '审慎']]
    ]);
});

test('growthRoutes (real data): every trait links to a trait entry', () => {
    for (const character of Object.values(GROWTH)) {
        for (const route of character.routes) {
            for (const trait of route.traits) {
                assert.ok(TRAIT_MAP[plainTraitName(trait.name)]?.link, `${character.name}：特质「${trait.name}」不在 TRAIT_MAP 里`);
                if (trait.replaces)
                    assert.ok(
                        route.traits.some((t) => plainTraitName(t.name) === trait.replaces),
                        `${character.name}：「${trait.name}」替代的「${trait.replaces}」不在同一路线`
                    );
            }
        }
    }
});
