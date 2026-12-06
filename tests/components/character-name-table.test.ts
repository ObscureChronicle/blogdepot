import { getContainerRenderer as reactContainerRenderer } from '@astrojs/react/container-renderer';
import { experimental_AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { beforeAll, describe, expect, it } from 'vitest';
import CharacterNameTable from '../../src/components/Table_CharacterName.jsx';

let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;

beforeAll(async () => {
    const renderers = await loadRenderers([reactContainerRenderer()]);
    container = await experimental_AstroContainer.create({ renderers });
});

// Container API 运行时能直接渲染已注册渲染器的 React 组件，但类型只声明了 Astro 组件，所以转一下类型
const component = CharacterNameTable as unknown as Parameters<typeof container.renderToString>[0];
const render = (data: Record<string, unknown>) => container.renderToString(component, { props: { data } });

const EMPTY = { simplified: '', traditional: '', japanese: '', english: '' };
const AMAN = { simplified: '阿瞒', traditional: '阿瞞', japanese: '阿瞒', english: 'Ah Man' };
const WEI = { simplified: '魏王', traditional: '魏王', japanese: '魏王', english: 'King of Wei' };

const bodyRows = (html: string) => [...html.slice(html.indexOf('<tbody')).matchAll(/<tr[^>]*>[\s\S]*?<\/tr>/g)].map((m) => m[0]);

describe('Table_CharacterName.jsx 其它别称', () => {
    it('hides the 其它 row when other is missing or blank', async () => {
        for (const data of [{}, { other: EMPTY }, { other: [EMPTY, EMPTY] }]) {
            const html = await render(data);
            expect(html).not.toContain('其它/Other');
            expect(bodyRows(html)).toHaveLength(4);
        }
    });

    it('renders the legacy single object as one plain row', async () => {
        const html = await render({ other: AMAN });
        const rows = bodyRows(html);
        expect(rows).toHaveLength(5);
        expect(rows[4]).toContain('其它/Other');
        expect(rows[4]).toContain('Ah Man');
        expect(rows[4]).not.toMatch(/rowspan|merge-/i);
    });

    it('renders one row per name, merging the 其它 header with rowSpan', async () => {
        const html = await render({ other: [AMAN, EMPTY, { ...WEI, label: '封号' }] });
        const rows = bodyRows(html).slice(4);
        expect(rows).toHaveLength(2);
        expect(rows[0]).toMatch(/<tr class="merge-start"/);
        expect(rows[0]).toMatch(/<th[^>]*rowspan="2"[^>]*>其它\/Other<\/th>/i);
        expect(rows[0]).toContain('merge-cell');
        expect(rows[1]).toMatch(/<tr class="merge-cont"/);
        expect(rows[1]).not.toContain('<th');
        // label 只作为简化字格的夹注前缀
        expect(rows[1]).toContain('<td><span class="jiazhu">〔封号〕</span>魏王</td>');
        expect(rows[1].match(/封号/g)).toHaveLength(1);
    });
});
