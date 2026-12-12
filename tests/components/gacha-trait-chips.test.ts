import { getContainerRenderer as reactContainerRenderer } from '@astrojs/react/container-renderer';
import { experimental_AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { beforeAll, describe, expect, it } from 'vitest';
import TraitChips from '../../src/components/gacha/TraitChips.tsx';

let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;

beforeAll(async () => {
    const renderers = await loadRenderers([reactContainerRenderer()]);
    container = await experimental_AstroContainer.create({ renderers });
});

// Container API 运行时能直接渲染已注册渲染器的 React 组件，但类型只声明了 Astro 组件，所以转一下类型
const component = TraitChips as unknown as Parameters<typeof container.renderToString>[0];
const render = (traits: string[], levels?: Record<string, number>) => container.renderToString(component, { props: { traits, levels } });

/** 取出一个特性标签的 HTML：标签文字去掉 `<sup>*</sup>` 后与传入的文字比较 */
const chipOf = (html: string, text: string) => {
    const chips = [...html.matchAll(/<span[^>]*class="gacha-trait"[^>]*>[\s\S]*?<\/span>/g)].map((match) => match[0]);
    return chips.find((chip) => chip.replace(/<[^>]+>/g, '').replace('*', '') === text) ?? '';
};

describe('TraitChips：卡面特性按词条 level 配色', () => {
    it('顶级（level 1）取顶级配色并发光，专属（level 2）只取专属配色', async () => {
        const html = await render(['霸者', '国士'], { 霸者: 1, 国士: 2 });
        const top = chipOf(html, '霸者');
        expect(top).toContain('data-level="1"');
        expect(top).toContain('color:var(--trait-top)');
        expect(top).toMatch(/text-shadow:0 0 8px var\(--trait-top\), 0 0 12px var\(--trait-top\)/);
        const special = chipOf(html, '国士');
        expect(special).toContain('data-level="2"');
        expect(special).toContain('color:var(--trait-super)');
        expect(special).not.toContain('text-shadow');
    });

    it('负面（level 3）取负面配色，普通特性不染色也不加等级标记', async () => {
        const html = await render(['跋扈', '冯河'], { 跋扈: 3 });
        const bad = chipOf(html, '跋扈');
        expect(bad).toContain('data-level="3"');
        expect(bad).toContain('color:var(--trait-bad)');
        const ordinary = chipOf(html, '冯河');
        expect(ordinary).toContain('class="gacha-trait"');
        expect(ordinary).not.toContain('data-level');
        expect(ordinary).not.toContain('style=');
    });

    it('强化别名去掉星号、用小字上标标注，并按 trait-meta 的 Super 配色显示', async () => {
        const html = await render(['豪桀*', '国士*'], { '国士*': 2 });
        const chip = chipOf(html, '豪桀');
        expect(chip).toContain('豪桀<sup>*</sup>');
        // 对应词条不设 level，颜色来自 TRAIT_MAP 登记的强化配色
        expect(chip).toContain('color:var(--trait-super)');
        expect(chip).not.toContain('data-level');
        expect(chip).not.toContain('豪桀*<');
        expect(chipOf(html, '国士')).toContain('data-level="2"');
    });

    it('没有等级表时所有特性都是普通样式', async () => {
        const html = await render(['霸者', '国士']);
        expect(html).not.toContain('data-level');
        expect(html).not.toContain('style=');
    });

    it('按地域 → 顶级 → 专属 → 一般 → 负面展示，同档保持传入顺序', async () => {
        const html = await render(['跋扈', '明候', '国士', '豪桀*', '霸者', '中原'], { 霸者: 1, 国士: 2, 跋扈: 3 });
        const order = [...html.matchAll(/<span[^>]*class="gacha-trait"[^>]*>([\s\S]*?)<\/span>/g)].map((match) => match[1].replace(/<[^>]+>/g, '').replace('*', ''));
        expect(order).toEqual(['中原', '霸者', '国士', '豪桀', '明候', '跋扈']);
    });
});
