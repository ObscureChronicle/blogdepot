import { experimental_AstroContainer } from 'astro/container';
import { beforeEach, describe, expect, it } from 'vitest';
import SkillWiki from '../../src/components/Layout_Arts-of-War.astro';

let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;

beforeEach(async () => {
    container = await experimental_AstroContainer.create();
});

const baseProps = {
    baseType: '增益型',
    baseLevels: [{ level: 'Ⅰ', target: '本队', effect: '战力+80' }]
};

const learnerRows = (html: string) =>
    [...html.slice(html.indexOf('>习得人物</h2>')).matchAll(/<a href="\/projects\/bio\/([^/]+)\/">([^<]+)<\/a>(?:<span[^>]*>（([^）]+)）<\/span>)?/g)].map(
        (m) => [m[1], m[3] ?? null]
    );

describe('Layout_Arts-of-War.astro 习得人物', () => {
    it('lists the teammates who learn the art from the growth data, one row per route', async () => {
        const html = await container.renderToString(SkillWiki, { params: { id: 'art-of-war/lianbing' }, props: baseProps });
        expect(html).toContain('>习得人物</h2>');
        const rows = learnerRows(html);
        // 廖豪的两条路线都有练兵
        expect(rows).toContainEqual(['liaohao', '武勇路线']);
        expect(rows).toContainEqual(['liaohao', '智略路线']);
    });

    it('matches each branch of a 三选一 art', async () => {
        const html = await container.renderToString(SkillWiki, { params: { id: 'art-of-war/wangdao' }, props: baseProps });
        expect(learnerRows(html).map(([slug]) => slug)).toContain('liaohao');
    });

    it('renders no section for an art nobody learns', async () => {
        const html = await container.renderToString(SkillWiki, { params: { id: 'art-of-war/nonexistent' }, props: baseProps });
        expect(html).not.toContain('习得人物');
    });
});
