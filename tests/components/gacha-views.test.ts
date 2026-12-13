import { getContainerRenderer as reactContainerRenderer } from '@astrojs/react/container-renderer';
import { experimental_AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { beforeAll, describe, expect, it } from 'vitest';
import { TROPHY_TOTAL_STEPS } from '../../src/data/gacha-trophies.ts';
import ExchangeView from '../../src/components/gacha/ExchangeView.tsx';
import SupplyView from '../../src/components/gacha/SupplyView.tsx';
import TrophyView from '../../src/components/gacha/TrophyView.tsx';
import { emptySave } from '../../src/utils/gacha-storage.ts';
import type { GachaCard } from '../../src/utils/gacha-types.ts';

let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;

beforeAll(async () => {
    const renderers = await loadRenderers([reactContainerRenderer()]);
    container = await experimental_AstroContainer.create({ renderers });
});

// Container API 运行时能直接渲染已注册渲染器的 React 组件，但类型只声明了 Astro 组件，所以转一下类型
type Renderable = Parameters<typeof container.renderToString>[0];
const render = (component: unknown, props: Record<string, unknown>) => container.renderToString(component as Renderable, { props });

/** React 的服务端输出会在相邻文本节点之间插入注释，断言前先去掉 */
const text = (html: string) => html.replace(/<!--.*?-->/g, '');

function card(id: string, overrides: Partial<GachaCard> = {}): GachaCard {
    return { id, kind: 'character', rarity: 'UR', name: id, href: `/${id}/`, sortKey: id, ...overrides };
}

describe('TrophyView', () => {
    it('里程分子不计「里程」汇总轨道，分母是其它轨道的阶梯总数', async () => {
        const cards = [card('bio:a:base:0', { edition: 'base' })];
        const save = { ...emptySave(0), owned: { 'bio:a:base:0': 1 }, trophies: { ur: 1, rainbow: 2, total: 3 } };
        const html = await render(TrophyView, { cards, save });
        expect(text(html)).toContain(`已获得 3 / ${TROPHY_TOTAL_STEPS} 个里程碑`);
        expect(html).toContain('aria-label="里程进度"');
    });
});

describe('SupplyView', () => {
    it('开局赠送的下品超出补给上限时，库存与上限分开显示并说明来源', async () => {
        const save = emptySave(0);
        const html = await render(SupplyView, {
            save,
            onClaimBase: () => {},
            onClaimDaily: () => {},
            onClaimShelf: () => {},
            onOpenChest: () => {},
            onOpenAllChests: () => {}
        });
        expect(text(html)).toContain('库存 10 个 · 上限 6 个');
        expect(text(html)).toContain('开局赠送的下品可超出上限');
    });
});

describe('ExchangeView', () => {
    it('玉璧不足时按钮直接写出还差多少，充足时回到价格', async () => {
        const cards = [card('bio:a:base:0')];
        const poor = await render(ExchangeView, { cards, save: emptySave(0), onExchange: () => {}, onBuyPack: () => {}, onSelect: () => {} });
        expect(text(poor)).toContain('还差 100 玉璧');
        expect(text(poor)).toContain('还差 800 玉璧');

        const rich = await render(ExchangeView, { cards, save: { ...emptySave(0), jade: 800 }, onExchange: () => {}, onBuyPack: () => {}, onSelect: () => {} });
        expect(text(rich)).toContain('100 玉璧购买');
        expect(text(rich)).toContain('800 玉璧');
        expect(text(rich)).not.toContain('还差');
    });
});
