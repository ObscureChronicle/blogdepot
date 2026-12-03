import { experimental_AstroContainer } from 'astro/container';
import { beforeEach, describe, expect, it } from 'vitest';
import AmbitionChart from '../../src/components/AmbitionChart.astro';
import StageCatalog from '../../src/components/StageCatalog.astro';
import { AMBITION_POINTS } from '../../src/data/ambition-routes';

let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;

beforeEach(async () => {
    container = await experimental_AstroContainer.create();
});

describe('AmbitionChart.astro', () => {
    it('renders an accessible SVG with three lines, end labels and the source note', async () => {
        const html = await container.renderToString(AmbitionChart);
        expect(html).toContain('id="ambition-trend"');
        expect(html).toMatch(/<svg[^>]*role="img"[^>]*aria-labelledby="ambition-title ambition-desc"/);
        expect(html).toContain('霸道线终于 100，王道线终于 48，帝道线终于 0');
        for (const route of ['ba', 'wang', 'di']) expect(html).toContain(`ambition__line--${route}`);
        expect(html).toContain('>判定</text>');
        expect(html).toContain('整理自zgzilmm攻略');
        // 三线相同的点只画一个
        expect(html).toContain('<title>初始 · 野心 50</title>');
        expect(html).toContain('<title>邯郸之战 · 战后：是否应许沮授离开 · 霸道线选「允许」 · 野心 100</title>');
    });

    it('renders one table row per decision point, merging the stage cell', async () => {
        const html = await container.renderToString(AmbitionChart);
        const body = html.slice(html.indexOf('<tbody'));
        expect(body.match(/<tr/g)).toHaveLength(AMBITION_POINTS.length);
        expect(body).toMatch(/<th scope="rowgroup" rowspan="3"[^>]*><a href="\/projects\/stage\/stage_23\/"[^>]*>潼关之战（下）<\/a>/);
        expect(body).toContain('三线均选「私藏玉玺」<span class="ambition__policy');
    });
});

describe('StageCatalog.astro before-endings slot', () => {
    it('places the slot content before 结局一览', async () => {
        const html = await container.renderToString(StageCatalog, {
            props: { entries: [], endings: [{ code: 'BE1', name: '赤壁业炎', slug: 'stage_x', stageTitle: 'X' }] },
            slots: { 'before-endings': '<p id="slot-probe">probe</p>' }
        });
        expect(html.indexOf('slot-probe')).toBeGreaterThan(-1);
        expect(html.indexOf('slot-probe')).toBeLessThan(html.indexOf('结局一览'));
    });
});
