import { experimental_AstroContainer } from 'astro/container';
import { beforeEach, describe, expect, it } from 'vitest';
import TableTerrain from '../../src/components/Table_Terrain.astro';
import { TERRAIN_GROUPS } from '../../src/data/terrain';

let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;

beforeEach(async () => {
    container = await experimental_AstroContainer.create();
});

const render = (view: 'bonus' | 'move') => container.renderToString(TableTerrain, { props: { view } });
const terrainCount = TERRAIN_GROUPS.reduce((sum, group) => sum + group.terrains.length, 0);

describe('Table_Terrain.astro', () => {
    it('renders one group header per group and one row per terrain', async () => {
        for (const view of ['bonus', 'move'] as const) {
            const html = await render(view);
            expect(html.match(/scope="rowgroup"/g)).toHaveLength(TERRAIN_GROUPS.length);
            expect(html.match(/scope="row"/g)).toHaveLength(terrainCount);
        }
    });

    it('shows defense, signed unit bonus and notes in the bonus view', async () => {
        const html = await render('bonus');
        expect(html).toContain('>守备</th>');
        expect(html).toContain('>刀骑兵</th>');
        // 林地：守备 +20，贼兵 +30，刀骑兵 -20
        // 组标题行也叫「林地」，所以要匹配 scope="row" 的那一行
        const forestRow = html.match(/<th scope="row"[^>]*>林地<\/th>.*?<\/tr>/s)?.[0] ?? '';
        expect(forestRow).toContain('+20');
        expect(forestRow).toContain('+30');
        expect(forestRow).toContain('text-stat-neg');
        expect(html).toContain('恢复伤兵（每回合 10%）');
        expect(html).toContain('荆扬特性 +20');
    });

    it('pins the terrain column and floats the header on long, wide tables', async () => {
        for (const view of ['bonus', 'move'] as const) {
            const html = await render(view);
            // 悬浮表头：包装元素 + 横向滚动容器，脚本按这两个属性找表格
            expect(html).toMatch(/data-float-head[\s\S]*class="overflow-x-auto"[^>]*data-float-scroller/);
            expect(html).toMatch(/<table[^>]*class="[^"]*\btable-sticky-col\b/);
            // 跨列的组标题行固定不住整格，组名放进 .sticky-col-label 留在左侧
            expect(html.match(/class="sticky-col-label"/g)).toHaveLength(TERRAIN_GROUPS.length);
        }
    });

    it('marks impassable terrain in the move view', async () => {
        const html = await render('move');
        expect(html).toContain('>步兵</th>');
        expect(html).toContain('title="不可通行"');
        expect(html).not.toContain('>守备</th>');
    });
});
