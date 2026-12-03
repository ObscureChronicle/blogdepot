import { experimental_AstroContainer } from 'astro/container';
import { beforeEach, describe, expect, it } from 'vitest';
import StageObjectives from '../../src/components/StageObjectives.astro';

let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;

beforeEach(async () => {
    container = await experimental_AstroContainer.create();
});

const render = (stage: string) => container.renderToString(StageObjectives, { props: { stage } });

describe('StageObjectives.astro', () => {
    it('renders only the opening row for a stage without changes', async () => {
        const html = await render('stage_01');
        expect(html.match(/scope="row"/g)).toHaveLength(1);
        expect(html).toMatch(/<li[^>]*>击退敌首领<\/li>/);
        expect(html).toMatch(/<li[^>]*>廖豪败退<\/li>/);
        expect(html).not.toContain('不变');
    });

    it('shows condition changes, difficulty and unchanged sides', async () => {
        const html = await render('stage_27');
        expect(html.match(/scope="row"/g)).toHaveLength(3);
        expect(html).toContain('（履冰及以上）');
        expect(html).toMatch(/<li[^>]*>坚守30回合<\/li>/);
        // 定军山的改写只涉及胜利条件
        expect(html.match(/>不变</g)).toHaveLength(2);
    });

    it('throws for an unregistered stage', async () => {
        await expect(render('stage_DLC_10')).rejects.toThrow('未登记关卡');
    });
});
