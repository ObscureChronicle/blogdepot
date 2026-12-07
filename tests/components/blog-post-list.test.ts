import { experimental_AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import BlogPostList from '../../src/components/BlogPostList.astro';
import { blogEntry } from '../helpers/fixtures.ts';

const posts = [
    blogEntry('newer', { title: '新文章', publishDate: new Date('2024-06-01T00:00:00Z') }),
    blogEntry('older', { title: '旧文章', publishDate: new Date('2023-06-01T00:00:00Z') })
];

describe('BlogPostList.astro', () => {
    it('分组模式按年份分段，并且只给全站最新一篇加「新」印', async () => {
        const container = await experimental_AstroContainer.create();
        const html = await container.renderToString(BlogPostList, {
            props: { posts, latestSlug: 'newer', groupByYear: true }
        });

        expect(html).toContain('aria-label="2024年"');
        expect(html).toContain('aria-label="2023年"');
        expect(html.indexOf('aria-label="2024年"')).toBeLessThan(html.indexOf('aria-label="2023年"'));
        expect(html.match(/class="seal-mark/g) ?? []).toHaveLength(1);
        expect(html).toContain('<h3');
    });

    it('非分组模式不插入年份小标题，列表项标题保持 h2', async () => {
        const container = await experimental_AstroContainer.create();
        const html = await container.renderToString(BlogPostList, {
            props: { posts, latestSlug: 'newer' }
        });

        expect(html).not.toContain('aria-label="2024年"');
        expect(html).not.toContain('aria-label="2023年"');
        expect(html).toContain('<h2');
        expect(html).not.toContain('<h3');
        expect(html.match(/class="seal-mark/g) ?? []).toHaveLength(1);
    });
});
