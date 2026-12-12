import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { extractTraitLineage, buildTraitLineageMaps } from '../src/utils/trait-lineage-parser.ts';
import { TRAIT_LINEAGE_NAMES } from '../src/data/trait-lineages.ts';
import { TRAIT_MAP } from '../src/data/trait-meta.ts';
import { checkTraitLineages } from '../scripts/content-checks.ts';

test('extractTraitLineage: 本传与星命诀各取自己的属性，互不串', () => {
    const raw = `<TraitWiki
  lineage={'出车系'}
  rank={2}
  dlcLineage={'高义系'}
  dlcRank={3}
  baseDescription={'x'}
/>`;
    assert.deepEqual(extractTraitLineage(raw, 'base'), { hasLineage: true, hasRank: true, lineage: '出车系', rank: 2 });
    assert.deepEqual(extractTraitLineage(raw, 'dlc'), { hasLineage: true, hasRank: true, lineage: '高义系', rank: 3 });
});

test('extractTraitLineage: 没写的属性标为 false，双引号写法也认', () => {
    assert.deepEqual(extractTraitLineage(`<TraitWiki level={2} />`, 'base'), { hasLineage: false, hasRank: false, lineage: undefined, rank: undefined });
    const only = extractTraitLineage(`<TraitWiki lineage="回天系" />`, 'base');
    assert.equal(only.hasLineage, true);
    assert.equal(only.hasRank, false);
    assert.equal(only.lineage, '回天系');
});

test('buildTraitLineageMaps: 别名继承同一词条的族与档位，两个版本各自映射', () => {
    const maps = buildTraitLineageMaps([{ slug: 'haojie', raw: `<TraitWiki lineage={'景从系'} rank={1} dlcLineage={'景从系'} dlcRank={1} />` }], {
        豪桀: '/projects/trait/haojie/',
        '豪桀*': '/projects/trait/haojie/'
    });
    assert.deepEqual(maps.base['豪桀'], { lineage: '景从系', rank: 1 });
    assert.deepEqual(maps.base['豪桀*'], { lineage: '景从系', rank: 1 });
    assert.deepEqual(maps.dlc['豪桀*'], { lineage: '景从系', rank: 1 });
});

test('buildTraitLineageMaps: 没写谱系或只写一个参数时不进入映射', () => {
    const maps = buildTraitLineageMaps([{ slug: 'x', raw: `<TraitWiki lineage={'回天系'} />` }], { 某特性: '/projects/trait/x/' });
    assert.deepEqual(maps, { base: {}, dlc: {} });
});

test('真实词条：谱系校验没有错误，只有单成员族与无法校验的替代关系提示', () => {
    const dir = path.join(import.meta.dirname, '../src/content/projects/trait');
    const entries = fs
        .readdirSync(dir)
        .filter((file) => file.endsWith('.mdx'))
        .map((file) => {
            const raw = fs.readFileSync(path.join(dir, file), 'utf8');
            const title = raw.match(/^title:\s*(.+?)\s*$/m)?.[1] ?? '';
            return {
                file,
                title,
                base: extractTraitLineage(raw, 'base'),
                dlc: extractTraitLineage(raw, 'dlc'),
                regional: !!TRAIT_MAP[title]?.region
            };
        });
    const findings = checkTraitLineages(entries, TRAIT_LINEAGE_NAMES);
    assert.deepEqual(
        findings.filter((f) => f.level === 'error'),
        []
    );
    const singles = findings.filter((f) => f.message.includes('只有一个成员')).map((f) => f.message);
    assert.equal(singles.length, 4);
    assert.ok(singles.every((message) => /裂缯系|内圣系|仁王系|稽考系/.test(message)));
});
