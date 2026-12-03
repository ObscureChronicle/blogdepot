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
        expect(html).toContain(ITEMS.qingbing.base?.description);
        // 只有本传数据时不显示版本标签
        expect(html).not.toContain('星命诀');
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

    it('shows both editions with badges and DLC merit exchanges', async () => {
        const html = await renderItem('bingfu');
        expect(html).toContain(ITEMS.bingfu.base?.description);
        expect(html).toContain(ITEMS.bingfu.dlc?.description);
        expect(html).toContain('兵曹');
        expect(html).toMatch(/功勋 \d+/);
    });

    it('renders DLC-only items without a base-game section', async () => {
        const html = await renderItem('shen');
        expect(html).toContain(ITEMS.shen.dlc?.description);
        expect(html).toContain('军粮所');
        expect(html).not.toContain('出现关卡');
        // 军粮所不按好感度分档，不显示开放条件
        expect(html).not.toContain('开放条件');
    });

    it('shows the affinity tier at which a DLC facility starts selling the item', async () => {
        const html = await renderItem('jia');
        expect(html).toContain('开放条件');
        // 笳在军令所好感度 40 以上的一档开始出售
        expect(html).toContain('好感度 40');
    });

    it('throws for unregistered items', async () => {
        await expect(renderItem('nonexistent')).rejects.toThrow('nonexistent');
    });
});

describe('Table_Items.astro', () => {
    it('renders one row per item and edition under the edition titles', async () => {
        const html = await container.renderToString(TableItems);
        const items = Object.values(ITEMS);
        const rows = items.filter((item) => item.base).length + items.filter((item) => item.dlc).length;
        expect(html.match(/href="\/projects\/item\/[^"]+\/"/g)).toHaveLength(rows);
        expect(html.match(/class="edition-title[^"]*"/g)).toHaveLength(2);
        expect(html.match(/class="section-title[^"]*"/g)!.length).toBeLessThanOrEqual(ITEM_GROUPS.length * 2);
    });
});
