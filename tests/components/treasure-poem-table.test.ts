import { experimental_AstroContainer } from 'astro/container';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/utils/treasure-poems-data', () => ({
    getTreasurePoemGroups: () => [
        {
            slug: 'yitian',
            title: '倚天',
            rows: [{ text: '东到蓬莱山，上至天之门。', editions: ['base', 'dlc'], hant: '', ja: '', en: '' }]
        },
        {
            slug: 'li',
            title: '离',
            rows: [
                {
                    text: '昔年江畔，共谁策马？',
                    editions: ['base'],
                    hant: '昔年江畔，共誰策馬？',
                    ja: '昔年江畔、共に誰と策馬したか？',
                    en: 'By the river years ago, who rode with me?'
                },
                { text: '日中见沬，折其右肱。', editions: ['dlc'], hant: '', ja: '', en: '' }
            ]
        },
        {
            slug: 'shemao',
            title: '蛇矛（丈八蛇矛）',
            names: { base: '丈八蛇矛', dlc: '蛇矛' },
            rows: [{ text: '我车既工，我马既同。', editions: ['base', 'dlc'], hant: '', ja: '', en: '' }]
        },
        { slug: '00_treasure-type', title: '配饰', rows: [] }
    ]
}));

import TableTreasurePoems from '../../src/components/Table_TreasurePoems.astro';

let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;

beforeEach(async () => {
    container = await experimental_AstroContainer.create();
});

const render = () => container.renderToString(TableTreasurePoems);

describe('Table_TreasurePoems.astro', () => {
    it('renders the two-level header and one name cell per entry', async () => {
        const html = await render();
        for (const text of ['名称', '版本', '附诗', '原文', '本地化']) expect(html).toContain(text);
        expect(html).toContain('href="/projects/treasure/yitian/"');
        expect((html.match(/href="\/projects\/treasure\/li\/"/g) || []).length).toBe(1);
    });

    it('renders the three language radios with 繁體字 selected by default', async () => {
        const html = await render();
        expect(html).toContain('value="hant" checked');
        expect(html).toContain('value="ja"');
        expect(html).toContain('value="en"');
        expect(html).toContain('繁體字');
        expect(html).toContain('日本語');
        expect(html).toContain('English');
    });

    it('gives every poem its own row and pairs the localization with that row', async () => {
        const html = await render();
        expect(html).toContain('rowspan="2"');
        expect(html).toContain('昔年江畔，共誰策馬？');
        expect(html).toContain('昔年江畔、共に誰と策馬したか？');
        expect(html).toContain('By the river years ago, who rode with me?');
        expect(html).toContain('日中见沬，折其右肱。');
        expect(html).toContain('—');
        // 每首附诗一组本地化：yitian 1 + li 2 + shemao 1（两版合并）
        expect((html.match(/data-poem-lang="hant"/g) || []).length).toBe(4);
    });

    it('labels both editions when the poems differ, and leaves identical editions unlabeled', async () => {
        const html = await render();
        // 离的两行各一个；蛇矛按版本拆行再各一个
        expect((html.match(/本传/g) || []).length).toBe(2);
        expect((html.match(/星命诀/g) || []).length).toBe(2);
        // 版本写在单独一列的着色文字里，不再用框线标签
        expect(html).not.toContain('edition-frame');
        expect(html).toContain('text-(--side-blue)');
    });

    it('splits renamed entries into one row per edition and merges the shared poem', async () => {
        const html = await render();
        expect(html).not.toContain('蛇矛（丈八蛇矛）');
        expect(html).toMatch(/>\s*丈八蛇矛\s*</);
        expect(html).toMatch(/>\s*蛇矛\s*</);
        expect((html.match(/href="\/projects\/treasure\/shemao\/"/g) || []).length).toBe(2);
        // 附诗原文与本地化两格各跨两行
        expect((html.match(/class="poem-cell"[^>]*rowspan="2"|rowspan="2"[^>]*class="poem-cell"/g) || []).length).toBe(2);
        expect((html.match(/data-poem-lang="hant"/g) || []).length).toBe(4);
    });

    it('skips entries with no poem rows', async () => {
        const html = await render();
        expect(html).not.toContain('href="/projects/treasure/00_treasure-type/"');
    });
});
