import { experimental_AstroContainer } from 'astro/container';
import { beforeEach, describe, expect, it } from 'vitest';
import LayoutItems from '../../src/components/Layout_Items.astro';
import TableItems from '../../src/components/Table_Items.astro';
import { ITEM_GROUPS, ITEMS } from '../../src/data/items';

let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;

beforeEach(async () => {
    container = await experimental_AstroContainer.create();
});

const renderItem = (item: string) => container.renderToString(LayoutItems, { props: { item } });

describe('Layout_Items.astro', () => {
    it('renders description, stats and governance effects', async () => {
        const html = await renderItem('qingbing');
        expect(html).toContain(ITEMS.qingbing.description);
        expect(html).toContain('随军队整饬度变化');
        expect(html).toContain('施政影响');
        expect(html).toContain('军队整饬度−2');
    });

    it('lists selling facilities with chapter-grouped stage links', async () => {
        const html = await renderItem('gu');
        expect(html).toContain('>出售</h2>');
        expect(html).toContain('军令所');
        // 黑山之战（地图 3）有关卡词条 stage_04
        expect(html).toContain('href="/projects/stage/stage_04/"');
        expect(html).toContain('序章：');
    });

    it('shows merit prices for the merit exchange', async () => {
        const html = await renderItem('daobingyinshou');
        expect(html).toContain('军功所');
        expect(html).toContain('功勋 50');
    });

    it('omits the sales section for items that are not sold', async () => {
        const html = await renderItem('taishanyu');
        expect(html).not.toContain('>出售</h2>');
        expect(html).toContain('不可使用');
    });

    it('throws for unregistered items', async () => {
        await expect(renderItem('nonexistent')).rejects.toThrow('nonexistent');
    });
});

describe('Table_Items.astro', () => {
    it('renders one section per group and one row per item', async () => {
        const html = await container.renderToString(TableItems);
        expect(html.match(/<h2/g)).toHaveLength(ITEM_GROUPS.length);
        expect(html.match(/href="\/projects\/item\/[^"]+\/"/g)).toHaveLength(Object.keys(ITEMS).length);
    });
});
