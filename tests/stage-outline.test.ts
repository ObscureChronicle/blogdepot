import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
    buildStageCatalog,
    findUnparsedOverviewLines,
    parseStageEndings,
    parseStageOutline,
    stagePositionLabel,
    toChineseNumeral
} from '../src/utils/stage-outline.ts';

describe('toChineseNumeral', () => {
    it('writes 1–99 in Chinese numerals', () => {
        assert.deepEqual(
            [1, 5, 10, 11, 20, 31, 46, 99].map(toChineseNumeral),
            ['一', '五', '十', '十一', '二十', '三十一', '四十六', '九十九']
        );
    });

    it('rejects numbers out of range', () => {
        assert.throws(() => toChineseNumeral(0), RangeError);
        assert.throws(() => toChineseNumeral(100), RangeError);
        assert.throws(() => toChineseNumeral(1.5), RangeError);
    });
});

describe('parseStageOutline', () => {
    const body = [
        '1. <a href="../ignored/">章节之前不收录</a>',
        "<h2 class='edition-title edition-title--base'>序章·大风起兮</h2>",
        '',
        '1. <a href="../stage_01/">蓼城之战</a>',
        '2. <a href="../stage_02/">荥阳之战</a>',
        ' - <a href="../stage_02ex/">支线</a>',
        "<h2 class='edition-title edition-title--dlc'>起之章</h2>",
        '3. <a href="../stage_DLC_01/">官渡之战·始</a>'
    ].join('\r\n');

    it('reads chapter, edition, number and branch parent in writing order', () => {
        assert.deepEqual(parseStageOutline(body), [
            { slug: 'stage_01', title: '蓼城之战', edition: 'base', chapter: '序章·大风起兮', number: 1, parentTitle: null },
            { slug: 'stage_02', title: '荥阳之战', edition: 'base', chapter: '序章·大风起兮', number: 2, parentTitle: null },
            { slug: 'stage_02ex', title: '支线', edition: 'base', chapter: '序章·大风起兮', number: null, parentTitle: '荥阳之战' },
            { slug: 'stage_dlc_01', title: '官渡之战·始', edition: 'dlc', chapter: '起之章', number: 3, parentTitle: null }
        ]);
    });

    it('labels main stages by number and branches by their parent', () => {
        const [first, , branch] = parseStageOutline(body);
        assert.equal(stagePositionLabel(first), '第一关');
        assert.equal(stagePositionLabel(branch), '「荥阳之战」分支');
    });

    it('covers the real overviews: every listed stage gets a chapter', () => {
        const entries = ['00_stage', '00_stage_DLC'].flatMap((file) =>
            parseStageOutline(readFileSync(`src/content/projects/stage/${file}.mdx`, 'utf-8'))
        );
        const byslug = new Map(entries.map((e) => [e.slug, e]));
        assert.equal(entries.length, 66);
        assert.deepEqual(byslug.get('stage_05'), { slug: 'stage_05', title: '寿张之战', edition: 'base', chapter: '第一章·鹄翼南翔', number: 5, parentTitle: null });
        assert.equal(byslug.get('stage_31ex')?.parentTitle, '汉中之战（三）');
        assert.equal(byslug.get('stage_dlc_08')?.number, 7);
        assert.equal(byslug.get('stage_dlc_13_2')?.parentTitle, '官渡之战（袁绍方）');
    });
});

describe('stage catalog', () => {
    it('parses ending headings of a stage body', () => {
        const body = "<h2 class='section-title'>战后</h2>\n<h2  class='section-title'>BE1：赤壁业炎</h2>\n<h2 class=\"section-title\">TE：长夜未央</h2>";
        assert.deepEqual(parseStageEndings(body), [
            { code: 'BE1', name: '赤壁业炎' },
            { code: 'TE', name: '长夜未央' }
        ]);
    });

    it('collects endings in overview order', () => {
        const overview = "<h2 class='edition-title edition-title--base'>序章</h2>\n1. <a href=\"../stage_01/\">蓼城之战</a>\n2. <a href=\"../stage_02/\">荥阳之战</a>";
        const stages = new Map([
            ['stage_02', { title: '荥阳之战', body: "<h2 class='section-title'>BE2：乙</h2>" }],
            ['stage_01', { title: '蓼城之战', body: "<h2 class='section-title'>NE1：甲</h2>" }]
        ]);
        const catalog = buildStageCatalog(overview, stages);
        assert.equal(catalog.entries.length, 2);
        assert.deepEqual(catalog.endings, [
            { code: 'NE1', name: '甲', slug: 'stage_01', stageTitle: '蓼城之战' },
            { code: 'BE2', name: '乙', slug: 'stage_02', stageTitle: '荥阳之战' }
        ]);
    });

    it('reports overview lines that the catalog would drop', () => {
        const body = "<h2 class='edition-title edition-title--base'>序章</h2>\n\n1. <a href=\"../stage_01/\">蓼城之战</a>\n - <a href=\"../stage_01ex/\">支线</a>\n本章说明文字";
        assert.deepEqual(findUnparsedOverviewLines(body), ['本章说明文字']);
    });

    it('the real overviews contain nothing but chapters and stage lists', () => {
        for (const file of ['00_stage', '00_stage_DLC']) {
            const body = readFileSync(`src/content/projects/stage/${file}.mdx`, 'utf-8').replace(/^---[\s\S]*?---/, '');
            assert.deepEqual(findUnparsedOverviewLines(body), [], file);
        }
    });
});
