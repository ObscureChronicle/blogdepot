import { experimental_AstroContainer } from 'astro/container';
import { beforeEach, describe, expect, it } from 'vitest';
import StageGuide from '../../src/components/StageGuide.astro';

let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;

beforeEach(async () => {
    container = await experimental_AstroContainer.create();
});

function render(props: Record<string, unknown> = {}) {
    return container.renderToString(StageGuide, {
        props: { provider: 'zgzilmm', version: 'E1.27', ...props },
        slots: { default: '<p>战前优先加智略。</p>' }
    });
}

describe('StageGuide.astro', () => {
    it('renders the provider, version and body', async () => {
        const html = await render();
        expect(html).toContain('攻略注解');
        expect(html).toContain('By zgzilmm');
        expect(html).toContain('版本 E1.27');
        expect(html).toContain('战前优先加智略。');
    });

    it('shows the 注解 seal as decoration and keeps the full label for screen readers', async () => {
        const html = await render();
        expect(html).toMatch(/<span class="stage-guide__seal" aria-hidden="true">注解<\/span>/);
        expect(html).toMatch(/<span class="sr-only">攻略注解<\/span>/);
    });

    it('is collapsed by default and honours open', async () => {
        expect(await render()).not.toMatch(/<details[^>]*\bopen\b/);
        expect(await render({ open: true })).toMatch(/<details[^>]*\bopen\b/);
    });

    it('does not use a fixed id, so several instances can share one page', async () => {
        const html = await render();
        expect(html).not.toMatch(/<details[^>]*\bid=/);
        const page = html + (await render({ version: 'E1.26' }));
        expect(page.split('class="stage-guide"').length - 1).toBe(2);
    });
});
