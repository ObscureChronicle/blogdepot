import { experimental_AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import TraitOwnersTable from '../../src/components/Table_TraitOwners.astro';

let personal: string;
let regional: string;

beforeAll(async () => {
    const container = await experimental_AstroContainer.create();
    personal = await container.renderToString(TraitOwnersTable, { props: { mode: 'personal' } });
    regional = await container.renderToString(TraitOwnersTable, { props: { mode: 'regional' } });
});

describe('Table_TraitOwners.astro', () => {
    it('个人特性默认显示谱系视图，拼音视图隐藏，切换按钮按根节点 data-* 绑定', () => {
        expect(personal).toContain('data-trait-view-root');
        expect(personal).toContain('data-trait-view="lineage"');
        expect(personal).toContain('data-trait-view="pinyin"');
        expect(personal).toMatch(/<div[^>]*data-trait-view-panel="pinyin"[^>]*hidden/);
        expect(personal.indexOf('data-trait-view-panel="lineage"')).toBeLessThan(personal.indexOf('data-trait-view-panel="pinyin"'));
    });

    it('谱系表按族合并单元格，档位用小号数字，未归类单独一张表排在后面', () => {
        expect(personal).toContain('>谱系</th>');
        expect(personal).toContain('>档位</th>');
        expect(personal).toContain('针砭系');
        expect(personal).toMatch(/针砭[\s\S]*?tabular-nums">1<\/td>/);
        expect(personal).toMatch(/悬壶[\s\S]*?tabular-nums">2<\/td>/);
        const lineageAt = personal.indexOf('data-trait-view-panel="lineage"');
        const unclassifiedAt = personal.indexOf('未归类');
        const pinyinAt = personal.indexOf('data-trait-view-panel="pinyin"');
        expect(unclassifiedAt).toBeGreaterThan(lineageAt);
        expect(unclassifiedAt).toBeLessThan(pinyinAt);
        // 族内按档位从高到低：回天（3）→ 悬壶（2）→ 针砭（1）
        const lineagePanel = personal.slice(lineageAt, pinyinAt);
        expect(lineagePanel.indexOf('/projects/trait/huitian/')).toBeLessThan(lineagePanel.indexOf('/projects/trait/xuanhu/'));
        expect(lineagePanel.indexOf('/projects/trait/xuanhu/')).toBeLessThan(lineagePanel.indexOf('/projects/trait/zhenbian/'));
    });

    it('地域特性表不显示谱系 / 拼音切换', () => {
        expect(regional).not.toContain('data-trait-view-root');
        expect(regional).toContain('>地区</th>');
    });

    it('无配色、无等级的特性链接显式继承正文色，不会被 .wiki a 染成链接色', () => {
        const linksOf = (html: string) => [...html.matchAll(/<a href="\/projects\/trait\/[^"]+"[^>]*>/g)].map((m) => m[0]);
        const personalLinks = linksOf(personal);
        expect(personalLinks.length).toBeGreaterThan(0);
        // 有档位的特性带自己的颜色，普通特性必须显式 color: inherit；两者都不能没有 style
        expect(personalLinks.every((link) => link.includes('style='))).toBe(true);
        expect(personalLinks.some((link) => /style="color:\s?inherit"/.test(link))).toBe(true);
        // 地域特性不设等级，全部应为正文色
        const regionalLinks = linksOf(regional);
        expect(regionalLinks.length).toBeGreaterThan(0);
        expect(regionalLinks.every((link) => /style="color:\s?inherit"/.test(link))).toBe(true);
    });
});
