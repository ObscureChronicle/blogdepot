import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ITEM_GROUPS, ITEMS } from '../src/data/items.ts';
import { BATTLE_MAPS, DLC_AFFINITY_PERSONS, DLC_SHOPS, SHOPS, type BattleMap, type DlcShop, type Shop } from '../src/data/shops.ts';
import { describeAffinity, getDlcItemFacilities, getDlcItemSales, getItemFacilities, getItemSales, groupMapsByChapter } from '../src/utils/item-shops.ts';
import { buildWikiLinkMaps } from '../src/utils/wiki-link-parser.ts';

const ITEM_DIR = 'src/content/projects/item';

const maps: BattleMap[] = [
    { id: 3, name: '甲', chapter: '序章', stage: 'stage_01' },
    { id: 1, name: '乙', chapter: '序章' },
    { id: 2, name: '丙', chapter: '第一章', stage: 'stage_02' }
];

const shops: Shop[] = [
    { facility: '军令所', maps: [2], entries: [{ kind: 'item', name: '鼓' }] },
    {
        facility: '军令所',
        maps: [3, 1],
        entries: [
            { kind: 'item', name: '鼓' },
            { kind: 'weapon', name: '鼓' }
        ]
    },
    { facility: '军械所', maps: [3, 1, 2], entries: [{ kind: 'item', name: '鼓', stock: 2, maps: [2, 99] }] },
    { facility: '军功所', merit: true, maps: [1], entries: [{ kind: 'item', name: '鼓', merit: 50, conditional: true }] },
    { facility: '工坊', maps: [64], entries: [{ kind: 'item', name: '鼓' }] }
];

describe('getItemSales', () => {
    it('merges rows with the same terms and orders maps by the in-game list', () => {
        const sales = getItemSales('鼓', 'item', shops, maps);
        assert.deepEqual(
            sales.map((sale) => [sale.facility, sale.maps.map((map) => map.id), sale.stock, sale.merit, sale.conditional]),
            [
                ['军令所', [3, 1, 2], undefined, undefined, false],
                ['军功所', [1], undefined, 50, true],
                ['军械所', [2], 2, undefined, false]
            ]
        );
    });

    it('ignores other kinds, unknown items and maps that are not recorded', () => {
        assert.deepEqual(
            getItemSales('鼓', 'weapon', shops, maps).map((sale) => sale.facility),
            ['军令所']
        );
        assert.deepEqual(getItemSales('鉦', 'item', shops, maps), []);
        assert.ok(!getItemFacilities('鼓', 'item', shops, maps).includes('工坊'));
    });

    it('lists facilities once in order of first appearance', () => {
        assert.deepEqual(getItemFacilities('鼓', 'item', shops, maps), ['军令所', '军功所', '军械所']);
    });
});

describe('groupMapsByChapter', () => {
    it('groups consecutive maps by chapter', () => {
        assert.deepEqual(
            groupMapsByChapter(maps).map((group) => [group.chapter, group.maps.length]),
            [
                ['序章', 2],
                ['第一章', 1]
            ]
        );
    });
});

describe('shop data', () => {
    const mapIds = new Set(BATTLE_MAPS.map((map) => map.id));

    it('has unique map ids and stage slugs that point to existing entries', () => {
        assert.equal(mapIds.size, BATTLE_MAPS.length);
        for (const map of BATTLE_MAPS) {
            if (map.stage) assert.ok(existsSync(`src/content/projects/stage/${map.stage}.mdx`), map.stage);
        }
    });

    it('only uses recorded maps', () => {
        for (const shop of SHOPS) {
            for (const id of [...shop.maps, ...shop.entries.flatMap((entry) => entry.maps ?? [])]) {
                assert.ok(mapIds.has(id), `${shop.facility}: ${id}`);
            }
        }
    });

    it('sells only registered base-game consumables outside the smithy', () => {
        const names = new Set(Object.values(ITEMS).flatMap((item) => (item.base ? [item.name] : [])));
        for (const shop of SHOPS) {
            if (shop.facility === '冶炼所') continue; // 冶炼所合成的是宝物、配饰
            for (const entry of shop.entries) {
                if (entry.kind === 'item') assert.ok(names.has(entry.name), `${shop.facility}: ${entry.name}`);
            }
        }
    });

    it('sells only registered DLC consumables in the DLC supply and exchange facilities', () => {
        const names = new Set(Object.values(ITEMS).flatMap((item) => (item.dlc ? [item.name] : [])));
        // 兵装所、锻造所、市易所、藩舶所、冶炼所、经师卖的是兵装、马匹、宝物和经书；仓曹兼换兵装与辎重
        const consumableFacilities = new Set(['军粮所', '军令所', '军需所', '功曹', '兵曹', '簿曹']);
        for (const shop of DLC_SHOPS) {
            if (!consumableFacilities.has(shop.facility)) continue;
            for (const entry of shop.entries) {
                if (entry.kind === 'item') assert.ok(names.has(entry.name), `${shop.facility}: ${entry.name}`);
            }
        }
    });

    it('links every weapon on sale to a weapon entry', () => {
        const dir = 'src/content/projects/weapon';
        const files = Object.fromEntries(readdirSync(dir).map((file) => [`${dir}/${file}`, readFileSync(`${dir}/${file}`, 'utf8')]));
        const { maps } = buildWikiLinkMaps(files);
        for (const shop of [...SHOPS, ...DLC_SHOPS]) {
            for (const entry of shop.entries) {
                if (entry.kind === 'weapon') assert.ok(maps.item[entry.name], `${shop.facility}: ${entry.name}`);
            }
        }
    });

    it('registers every affinity variable and stocks each tier as a superset of the one below', () => {
        const tiers = new Map<string, DlcShop[]>();
        for (const shop of DLC_SHOPS) {
            if (!shop.affinity) continue;
            assert.ok(shop.affinity.variable in DLC_AFFINITY_PERSONS, `${shop.facility}: 变量 ${shop.affinity.variable}`);
            const key = `${shop.facility}/${shop.affinity.variable}`;
            tiers.set(key, [...(tiers.get(key) ?? []), shop]);
        }
        for (const [key, shops] of tiers) {
            for (let i = 1; i < shops.length; i++) {
                const [lower, upper] = [shops[i - 1], shops[i]];
                if (lower.affinity?.min === upper.affinity?.min) continue; // 同一档的两种开关状态
                assert.ok((lower.affinity?.min ?? 0) < (upper.affinity?.min ?? 0), `${key} 的分档应按好感度递增`);
                const names = new Set(upper.entries.map((entry) => entry.name));
                for (const entry of lower.entries) assert.ok(names.has(entry.name), `${key}: ${entry.name} 在高档中消失`);
            }
        }
    });
});

describe('getDlcItemSales', () => {
    const dlcShops: DlcShop[] = [
        { facility: '军令所', entries: [{ kind: 'item', name: '鼓' }] },
        {
            facility: '军令所',
            entries: [
                { kind: 'item', name: '鼓' },
                { kind: 'item', name: '笳', stock: 1 }
            ]
        },
        { facility: '兵曹', merit: true, entries: [{ kind: 'item', name: '鼓', merit: 10 }] },
        { facility: '军械所', entries: [{ kind: 'weapon', name: '鼓' }] }
    ];

    it('merges tiers of the same facility and keeps merit prices', () => {
        assert.deepEqual(getDlcItemSales('鼓', 'item', dlcShops), [
            { facility: '军令所', conditional: false },
            { facility: '兵曹', conditional: false, merit: 10 }
        ]);
        assert.deepEqual(getDlcItemSales('笳', 'item', dlcShops), [{ facility: '军令所', conditional: false, stock: 1 }]);
        assert.deepEqual(getDlcItemFacilities('鼓', 'weapon', dlcShops), ['军械所']);
    });

    it('reports the lowest affinity tier that stocks the item, per variable', () => {
        const tiered: DlcShop[] = [
            { facility: '市易所', affinity: { variable: 5, max: 40 }, entries: [{ kind: 'item', name: '马' }] },
            {
                facility: '市易所',
                affinity: { variable: 5, min: 40, max: 60 },
                entries: [
                    { kind: 'item', name: '马' },
                    { kind: 'item', name: '驼' }
                ]
            },
            {
                facility: '市易所',
                affinity: { variable: 5, min: 60 },
                entries: [
                    { kind: 'item', name: '马' },
                    { kind: 'item', name: '驼' }
                ]
            },
            { facility: '市易所', affinity: { variable: 30, min: 60 }, entries: [{ kind: 'item', name: '驼' }] }
        ];
        assert.deepEqual(getDlcItemSales('马', 'item', tiered), [{ facility: '市易所', conditional: false }]);
        assert.deepEqual(getDlcItemSales('驼', 'item', tiered), [
            {
                facility: '市易所',
                conditional: false,
                affinity: [
                    { variable: 5, min: 40 },
                    { variable: 30, min: 60 }
                ]
            }
        ]);
    });
});

describe('describeAffinity', () => {
    it('names the person when registered and drops duplicate labels', () => {
        const thresholds = [
            { variable: 5, min: 40 },
            { variable: 30, min: 40 }
        ];
        assert.equal(describeAffinity(thresholds, {}), '好感度 40');
        assert.equal(describeAffinity(thresholds, { 5: '甲', 30: '乙' }), '甲好感度 40或乙好感度 40');
    });
});

describe('ITEMS', () => {
    it('uses known groups and unique names', () => {
        const groups = new Set(ITEM_GROUPS.map((group) => group.id));
        const names = Object.values(ITEMS).map((item) => item.name);
        assert.equal(new Set(names).size, names.length);
        for (const item of Object.values(ITEMS)) {
            assert.ok(groups.has(item.group), item.name);
            assert.ok(item.base || item.dlc, `${item.name} 至少要有一个版本的数据`);
        }
    });

    it('has exactly one entry page per item, each rendering its own data', () => {
        const pages = readdirSync(ITEM_DIR).filter((file) => file.endsWith('.mdx') && !file.startsWith('00_'));
        assert.deepEqual(pages.map((file) => file.replace(/\.mdx$/, '')).sort(), Object.keys(ITEMS).sort());
        for (const file of pages) {
            const slug = file.replace(/\.mdx$/, '');
            const source = readFileSync(`${ITEM_DIR}/${file}`, 'utf8');
            assert.match(source, new RegExp(`<Layout_Items item="${slug}" />`), file);
            assert.match(source, new RegExp(`title: ['"]?${ITEMS[slug].name}['"]?\\r?\\n`), file);
        }
    });
});
