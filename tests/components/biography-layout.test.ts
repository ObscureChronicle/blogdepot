import { getContainerRenderer as reactContainerRenderer } from '@astrojs/react/container-renderer';
import { experimental_AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { beforeAll, describe, expect, it } from 'vitest';
import BiographyLayout from '../../src/components/BiographyLayout.astro';
import { EDITIONS } from '../../src/data/editions';

let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;

beforeAll(async () => {
    // 能力区是 React island（CharacterAbilitySection），需要注册 React 渲染器才能做服务端渲染
    const renderers = await loadRenderers([reactContainerRenderer()]);
    container = await experimental_AstroContainer.create({ renderers });
});

const render = (props: Record<string, unknown>) => container.renderToString(BiographyLayout, { props: { intro: '主要', nameTableData: {}, ...props } });

const form = (name: string, n: number, traits: string[]) => ({ name, data: [n, n, n, n, n], data2: [n, n], traits, figure: [n, 0, 0, 0, 0] });

describe('BiographyLayout.astro 能力区', () => {
    it('renders one toggle button per base form, the first one active, showing its traits', async () => {
        const html = await render({
            baseForms: [form('初期', 1, ['甲特性']), form('中期', 2, ['乙特性']), form('后期', 3, ['丙特性'])]
        });
        const buttons = [...html.matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*>([^<]*)<\/button>/g)].map((m) => [m[2], m[1]]);
        expect(buttons).toEqual([
            ['初期', 'true'],
            ['中期', 'false'],
            ['后期', 'false']
        ]);
        // island 的 props 属性里带着所有形态的数据，只检查实际渲染出来的部分
        const rendered = html.slice(html.indexOf('await-children>'));
        expect(rendered).toContain('甲特性');
        expect(rendered).not.toContain('乙特性');
    });

    it('passes each form its own figure (上限加成) to the island', async () => {
        const html = await render({ baseForms: [form('初期', 1, []), form('后期', 2, [])] });
        const props = JSON.parse(html.match(/<astro-island[^>]*\sprops="([^"]*)"/)![1].replaceAll('&quot;', '"'));
        // Astro 序列化格式：数组为 [1, [[0, 值], ...]]，对象为 [0, { 键: 值 }]
        const figures = props.baseForms[1].map(([, f]: [number, { figure: [number, [number, number][]] }]) => f.figure[1].map(([, v]) => v));
        expect(figures).toEqual([
            [1, 0, 0, 0, 0],
            [2, 0, 0, 0, 0]
        ]);
    });

    it('renders no toggle for a single form', async () => {
        const html = await render({ baseForms: [{ data: [1, 1, 1, 1, 1], data2: [1, 1], traits: ['甲特性'] }] });
        expect(html).not.toContain('aria-pressed');
        expect(html).toContain(EDITIONS.base.shortName);
        expect(html).toContain('甲特性');
    });

    it('adds an invisible placeholder toggle in the 星命诀 column so both columns line up', async () => {
        const html = await render({
            baseForms: [form('初期', 1, []), form('后期', 2, [])],
            dlcData: [5, 5, 5, 5, 5],
            dlcData2: [5, 5],
            dlcAttributeFigure: [0, 0, 0, 0, 0],
            traitsDLC: ['星特性']
        });
        expect(html).toMatch(/<div aria-hidden="true" class="invisible hidden sm:block">/);
        expect(html).toContain('星特性');
    });

    it('still renders the ability section for a 星命诀-only character', async () => {
        const html = await render({ dlcData: [5, 5, 5, 5, 5], dlcData2: [5, 5], dlcAttributeFigure: [0, 0, 0, 0, 0], traitsDLC: ['星特性'] });
        expect(html).toContain(`登场于${EDITIONS.dlc.name}的主要角色。`);
        expect(html).toContain('>能力</h2>');
        expect(html).toContain('星特性');
        expect(html).not.toContain('aria-hidden="true" class="invisible');
    });

    it('renders 胆识 / 冷静 as ten-cell grids with 汉字 values and an accessible label', async () => {
        const html = await render({ baseForms: [{ data: [1, 1, 1, 1, 1], data2: [8, 10], traits: [] }] });
        const rendered = html.slice(html.indexOf('await-children>'));
        expect(rendered).toContain('aria-label="胆识 8／10，冷静 10／10"');
        // 每行十格，填满的格数等于数值：两行共 20 格，其中 8 + 10 格填满
        expect(rendered.match(/class="stat-grid__cell( is-filled)?"/g)).toHaveLength(20);
        expect(rendered.match(/class="stat-grid__cell is-filled"/g)).toHaveLength(18);
        expect(rendered).toContain('<span class="stat-grid__value">八</span>');
        expect(rendered).toContain('<span class="stat-grid__value">十</span>');
    });

    it('treats a character with neither base nor 星命诀 data as a background character', async () => {
        const html = await render({});
        expect(html).toContain('背景人物。');
        expect(html).not.toContain('>能力</h2>');
    });

    it('普通特性（无配色、无等级）的链接继承正文色，不会被 .wiki a 染成链接色', async () => {
        const html = await render({ baseForms: [form('初期', 1, ['中原'])] });
        // 排除「地域 / 个人」表头那种指向总表的锚点，只看特性词条链接
        const links = [...html.matchAll(/<a href="\/projects\/trait\/(?!00_trait\/)[^"]+"[^>]*>/g)].map((m) => m[0]);
        expect(links.length).toBeGreaterThan(0);
        expect(links.every((link) => /style="color:\s?inherit/.test(link))).toBe(true);
    });
});

describe('BiographyLayout.astro 可操控人物的数据栏目', () => {
    it('renders none of the four sections when the new props are omitted', async () => {
        const html = await render({ baseForms: [form('初期', 1, ['甲特性'])] });
        for (const title of ['初始设定', '入队装备', '军略', '因缘']) {
            expect(html).not.toContain(`>${title}</h2>`);
        }
    });

    it('renders 初始设定 grouped by edition, with right-aligned values and a footnote', async () => {
        const html = await render({
            baseForms: [form('初期', 1, [])],
            initialSetup: [
                { edition: 'base', rows: [{ label: '兵力', value: '1000' }] },
                { edition: 'dlc', rows: [{ label: '秩级', value: '比三百石' }] }
            ],
            initialSetupNote: '*脚注'
        });
        expect(html).toContain('>初始设定</h2>');
        expect(html).toContain(EDITIONS.base.shortName);
        expect(html).toContain(EDITIONS.dlc.shortName);
        expect(html).toContain('scope="rowgroup"');
        expect(html).toContain('兵力');
        expect(html).toContain('<td class="text-right">1000</td>');
        expect(html).toContain('*脚注');
    });

    it('renders 入队装备 as item links, like 关联装备', async () => {
        const html = await render({ baseForms: [form('初期', 1, [])], initialEquipments: ['穷奇'] });
        expect(html).toContain('>入队装备</h2>');
        expect(html).toContain('href="/projects/treasure/qiongqi/"');
    });

    it('renders 因缘 as character links', async () => {
        const html = await render({ baseForms: [form('初期', 1, [])], bonds: ['曹操'] });
        expect(html).toContain('>因缘</h2>');
        expect(html).toContain('href="/projects/bio/caocao/"');
    });
});

describe('BiographyLayout.astro 关联装备', () => {
    // 关联装备按页面地址从物品词条反查，这里用真实内容渲染曹操页
    const renderAt = (pathname: string) =>
        container.renderToString(BiographyLayout, {
            props: { intro: '主要', nameTableData: {}, baseForms: [form('初期', 1, [])] },
            request: new Request(`https://example.com${pathname}`)
        });

    it('lists owner items first with an edition note, then the other related items', async () => {
        const html = await renderAt('/projects/bio/caocao/');
        const section = html.slice(html.indexOf('>关联装备</h2>'));
        const items = [
            ...section.matchAll(/<a href="(\/projects\/(?:treasure|equipment|weapon)\/[^"]+)">([^<]+)<\/a>(?:<span[^>]*>（([^）]+)）<\/span>)?/g)
        ].map((m) => [m[2], m[3] ?? null]);
        expect(items).toContainEqual(['倚天', '正主']);
        expect(items).toContainEqual(['青釭', null]);
        const firstPlain = items.findIndex(([, note]) => note === null);
        expect(items.slice(firstPlain).every(([, note]) => note === null)).toBe(true);
    });

    it('renders no section for a person without related items', async () => {
        const html = await renderAt('/projects/bio/nobody/');
        expect(html).not.toContain('关联装备');
    });
});

describe('BiographyLayout.astro 军略成长', () => {
    // 军略与特质习得写在人物词条的 growthRoutes 里
    const route = (name: string | undefined, art: string, traits: { name: string; level: number | '初始'; replaces?: string }[]) => ({
        ...(name ? { route: name } : {}),
        arts: [
            { name: art, levels: ['33/剧情', null, 12] },
            { name: ['霸道', '王道', '帝道'], levels: ['剧情'], note: '剧情领悟' },
            { name: '奇袭', levels: [3], note: '' }
        ],
        traits
    });

    it('renders one table per route with a synced route toggle, the first route visible', async () => {
        const html = await render({
            baseForms: [form('初期', 1, [])],
            growthRoutes: [
                route('武勇路线', '鼓舞', [{ name: '豪桀*', level: '初始' }]),
                route('智略路线', '奇袭', [{ name: '明候', level: 19 }])
            ]
        });
        const section = html.slice(html.indexOf('>军略</h2>'));
        const toggles = [...section.matchAll(/data-variant-toggle="growth-route"[\s\S]*?<\/div>/g)].map((m) =>
            [...m[0].matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*>([^<]*)<\/button>/g)].map((b) => [b[2], b[1]])
        );
        // 军略、特质习得各一组按钮
        expect(toggles).toEqual([
            [
                ['武勇路线', 'true'],
                ['智略路线', 'false']
            ],
            [
                ['武勇路线', 'true'],
                ['智略路线', 'false']
            ]
        ]);
        expect(section).toMatch(/data-variant-group="growth-route" data-variant-index="1" hidden/);
        expect(section).toContain('<a href="/projects/art-of-war/guwu/">鼓舞</a>');
        expect(section).toContain('Lv33 或剧情');
        expect(section).toContain('>—</td>');
        // 写了 note 的军略在表格下方出附注；note 为空不出
        expect(section).toContain('霸道 / 王道 / 帝道：剧情领悟');
        expect(section).not.toContain('奇袭：');
        expect(section).toContain('>特质习得</h2>');
        // 写成「豪桀*」的强化版：链接到去星的词条，星号标成上标
        expect(section).toMatch(/>豪桀<\/a><sup>\*<\/sup>/);
        expect(section).toContain('>明候</a>');
    });

    it('links routes to base forms: the route of the first form is shown first, and the mapping is exposed to the script', async () => {
        const html = await render({
            baseForms: [form('初期', 1, []), form('甲形态', 2, []), form('乙形态', 3, [])],
            growthRoutes: [{ ...route('乙路线', '鼓舞', []), form: '乙形态' }, { ...route('甲路线', '奇袭', []), form: '初期' }]
        });
        const section = html.slice(html.indexOf('>军略</h2>'));
        // 第一个形态「初期」对应第二条路线，默认选中它
        const pressed = [...section.matchAll(/data-variant-toggle="growth-route"[\s\S]*?<\/div>/g)].map((m) =>
            [...m[0].matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*>([^<]*)<\/button>/g)].filter((b) => b[1] === 'true').map((b) => b[2])
        );
        expect(pressed).toEqual([['甲路线'], ['甲路线']]);
        expect(section).toMatch(/data-variant-group="growth-route" data-variant-index="0" hidden/);
        expect(section).not.toMatch(/data-variant-group="growth-route" data-variant-index="1" hidden/);
        // routeForms[路线] = 形态下标，formRoutes[形态] = 路线下标
        expect(section).toContain('data-form-routes="[1,-1,0]"');
        expect(section).toContain('data-route-forms="[2,0]"');
    });

    it('does not link routes without form', async () => {
        const html = await render({
            baseForms: [form('初期', 1, []), form('后期', 2, [])],
            growthRoutes: [route('甲路线', '鼓舞', []), route('乙路线', '奇袭', [])]
        });
        expect(html).not.toContain('data-growth-route-link');
    });

    it('renders a single route without a toggle, with replaced traits noted', async () => {
        const html = await render({
            baseForms: [form('初期', 1, [])],
            growthRoutes: [route(undefined, '鼓舞', [{ name: '悬壶', level: 12, replaces: '针砭' }])]
        });
        const section = html.slice(html.indexOf('>军略</h2>'));
        expect(section).not.toContain('data-variant-toggle="growth-route"');
        expect(section).toContain('（替代针砭）');
    });

    it('renders no section without growthRoutes', async () => {
        const html = await render({ baseForms: [form('初期', 1, [])] });
        expect(html).not.toContain('>军略</h2>');
        expect(html).not.toContain('特质习得');
    });
});
