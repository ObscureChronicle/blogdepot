import { getCollection } from 'astro:content';
import { describe, expect, it } from 'vitest';
import { getStaticPaths as getBlogPaths } from '../../src/pages/blog/[...page].astro';
import { getStaticPaths as getTagsPaths } from '../../src/pages/tags/[id]/[...page].astro';
import { getStaticPaths as getBlogPostPaths } from '../../src/pages/blog/[id].astro';
import { getStaticPaths as getBlogCategoryPaths } from '../../src/pages/blog/category/[category]/[...page].astro';
import { getStaticPaths as getBlogYearPaths } from '../../src/pages/blog/year/[year]/[...page].astro';
import { getStaticPaths as getProjectPaths } from '../../src/pages/projects/[...id].astro';
import { getProjectCategory, isOverviewProject, sortProjectsOverviewFirst } from '../../src/utils/neighbor-utils.ts';
import { sortItemsByDateDesc } from '../../src/utils/data-utils.ts';
import { sortPostsByTitlePinyin } from '../../src/utils/sort-by-pinyin.ts';

// 这是一个最小化、忠实还原核心分块逻辑的 paginate() 替身，不生成真实 URL
// （那部分依赖 Astro 内部未公开的路由匹配器）。这里只关心：数据有没有被
// 正确按 pageSize 分块、页码有没有算对、传入的 props 有没有被保留。
function fakePaginate(data: unknown[], opts: { pageSize?: number; params?: Record<string, string>; props?: Record<string, unknown> } = {}) {
    const pageSize = opts.pageSize ?? 10;
    const lastPage = Math.max(1, Math.ceil(data.length / pageSize));
    return Array.from({ length: lastPage }, (_, i) => {
        const pageNum = i + 1;
        const start = (pageNum - 1) * pageSize;
        const end = Math.min(start + pageSize, data.length);
        return {
            params: { ...opts.params, page: pageNum === 1 ? undefined : String(pageNum) },
            props: {
                ...opts.props,
                page: {
                    data: data.slice(start, end),
                    start,
                    end: end - 1,
                    size: pageSize,
                    total: data.length,
                    currentPage: pageNum,
                    lastPage,
                    url: { current: '', next: undefined, prev: undefined }
                }
            }
        };
    });
}

describe('blog/[...page].astro getStaticPaths', () => {
    it('paginates every real blog post exactly once, sorted by date descending', async () => {
        const realPosts = (await getCollection('blog')).sort(sortItemsByDateDesc);
        const result = await getBlogPaths({ paginate: fakePaginate } as any);

        const allPaginatedIds = result.flatMap((r: any) => r.props.page.data.map((p: any) => p.id));
        expect(allPaginatedIds).toEqual(realPosts.map((p) => p.id));
        for (const r of result as any[]) {
            expect(r.props.page.data.length).toBeLessThanOrEqual(r.props.page.size);
        }
    });

    it('sets the same latestSlug on every generated page, not just the first', async () => {
        const realPosts = (await getCollection('blog')).sort(sortItemsByDateDesc);
        const result = await getBlogPaths({ paginate: fakePaginate } as any);

        expect(result.length).toBeGreaterThan(1);
        for (const r of result as any[]) {
            expect(r.props.latestSlug).toBe(realPosts[0].id);
        }
    });
});

describe('blog/category/[category]/[...page].astro getStaticPaths', () => {
    it('puts every blog post into exactly one category, keeping date-descending order within a category', async () => {
        const realPosts = (await getCollection('blog')).sort(sortItemsByDateDesc);
        const result = (await getBlogCategoryPaths({ paginate: fakePaginate } as any)) as any[];

        const ids = result.flatMap((r) => r.props.page.data.map((p: any) => p.id));
        expect([...ids].sort()).toEqual(realPosts.map((p) => p.id).sort());

        for (const category of new Set(result.map((r) => r.params.category))) {
            const pages = result.filter((r) => r.params.category === category);
            expect(pages.every((r) => r.props.category.id === category && r.props.category.name)).toBe(true);
            const postIds: string[] = pages.flatMap((r) => r.props.page.data.map((p: any) => p.id));
            const expected = realPosts.map((p) => p.id).filter((id) => postIds.includes(id));
            expect(postIds).toEqual(expected);
        }
    });

    it('marks the site-wide latest post as NEW on every category page', async () => {
        const realPosts = (await getCollection('blog')).sort(sortItemsByDateDesc);
        const result = (await getBlogCategoryPaths({ paginate: fakePaginate } as any)) as any[];
        expect(result.every((r) => r.props.latestSlug === realPosts[0].id)).toBe(true);
    });
});

describe('blog/year/[year]/[...page].astro getStaticPaths', () => {
    it('puts every blog post into the page of its UTC publish year', async () => {
        const realPosts = await getCollection('blog');
        const result = (await getBlogYearPaths({ paginate: fakePaginate } as any)) as any[];

        const ids = result.flatMap((r) => r.props.page.data.map((p: any) => p.id));
        expect([...ids].sort()).toEqual(realPosts.map((p) => p.id).sort());
        for (const r of result) {
            expect(r.props.year).toBe(r.params.year);
            for (const p of r.props.page.data) expect(String(p.data.publishDate.getUTCFullYear())).toBe(r.params.year);
        }
    });
});

describe('tags/[id]/[...page].astro getStaticPaths', () => {
    it('passes the resolved tag to every page, so the page itself never needs to re-query all tags', async () => {
        const result = (await getTagsPaths({ paginate: fakePaginate } as any)) as any[];
        expect(result.length).toBeGreaterThan(0);
        for (const r of result.filter((entry) => entry.props)) {
            expect(r.props.tag.id).toBe(r.params.id);
            expect(r.props.tag.name).toBeTruthy();
        }
    });

    it('generates tag pages only for projects, including the encyclopedia bibliography page', async () => {
        const result = (await getTagsPaths({ paginate: fakePaginate } as any)) as any[];
        const projectPages = result.filter((entry) => entry.props);
        const referencePages = projectPages.filter((entry) => entry.params.id === 'reference');

        expect(projectPages.every((entry) => entry.props.page.data.every((post: any) => post.collection === 'projects'))).toBe(true);
        expect(referencePages.flatMap((entry) => entry.props.page.data).some((post: any) => post.id === 'wiki/reference')).toBe(true);
        expect(result.some((entry) => ['diary', 'changelog', 'wen-yan'].includes(entry.params.id))).toBe(false);
    });

    it('generates pages for a non-wiki projects tag ("equipment"), sorted by title pinyin (the item-5 bug fix)', async () => {
        const result = await getTagsPaths({ paginate: fakePaginate } as any);
        const equipmentPages = (result as any[]).filter((r) => r.params.id === 'equipment');
        expect(equipmentPages.length).toBeGreaterThan(0);

        const posts = equipmentPages.flatMap((r) => r.props.page.data);
        expect(posts.every((p: any) => p.collection === 'projects')).toBe(true);
        const expectedOrder = sortPostsByTitlePinyin(posts).map((p: any) => p.id);
        expect(posts.map((p: any) => p.id)).toEqual(expectedOrder);
    });

    it('pins overviews of a category tag ("equipment") on every page and keeps them out of the paginated list', async () => {
        const result = await getTagsPaths({ paginate: fakePaginate } as any);
        const equipmentPages = (result as any[]).filter((r) => r.params.id === 'equipment');

        // 分页有多页时才能检验「每一页都带总览」
        expect(equipmentPages.length).toBeGreaterThan(1);
        const overviews = equipmentPages[0].props.overviews;
        expect(overviews.length).toBeGreaterThan(0);
        expect(equipmentPages.every((r) => r.props.overviews === overviews)).toBe(true);
        expect(overviews.every((p: any) => isOverviewProject(p))).toBe(true);
        const listed = equipmentPages.flatMap((r) => r.props.page.data);
        expect(listed.some((p: any) => isOverviewProject(p))).toBe(false);
    });

    it('does not pin overviews on a pinyin index tag ("wiki-b")', async () => {
        const result = await getTagsPaths({ paginate: fakePaginate } as any);
        const wikiBPages = (result as any[]).filter((r) => r.params.id === 'wiki-b');

        expect(wikiBPages[0].props.overviews).toEqual([]);
        // 兵种总览（00_total）打了 wiki-b，仍按拼音留在列表里
        expect(wikiBPages.flatMap((r) => r.props.page.data).some((p: any) => isOverviewProject(p))).toBe(true);
    });

    it('sorts a large projects tag ("biography") by pinyin BEFORE pagination, so order is continuous across page boundaries', async () => {
        const result = await getTagsPaths({ paginate: fakePaginate } as any);
        const bioPages = (result as any[]).filter((r) => r.params.id === 'biography').sort((a, b) => a.props.page.currentPage - b.props.page.currentPage);

        // 这个标签的文章数量足够多，一定会跨多页，才能真正检验"分页前排序"这件事
        expect(bioPages.length).toBeGreaterThan(1);
        // 百科条目走 3 列网格，每页固定 24 条
        expect(bioPages.every((r) => r.props.page.size === 24)).toBe(true);

        const flattened = bioPages.flatMap((r) => r.props.page.data);
        const expectedOrder = sortPostsByTitlePinyin(flattened).map((p: any) => p.id);
        expect(flattened.map((p: any) => p.id)).toEqual(expectedOrder);
    });

    it('still sorts a wiki-* tag by pinyin (regression check for the pre-existing wiki special case)', async () => {
        const result = await getTagsPaths({ paginate: fakePaginate } as any);
        const wikiATag = (result as any[]).filter((r) => r.params.id === 'wiki-a');
        if (wikiATag.length === 0) return; // 内容里可能暂时没有 wiki-a 的条目，跳过而不是误报失败

        const posts = wikiATag.flatMap((r) => r.props.page.data);
        const expectedOrder = sortPostsByTitlePinyin(posts).map((p: any) => p.id);
        expect(posts.map((p: any) => p.id)).toEqual(expectedOrder);
    });
});

describe('blog/[id].astro getStaticPaths', () => {
    it('links prevPost to the older post and nextPost to the newer one', async () => {
        const newestFirst = (await getCollection('blog')).sort(sortItemsByDateDesc);
        const result = (await getBlogPostPaths()) as any[];
        expect(result.length).toBe(newestFirst.length);

        const byId = new Map(result.map((r) => [r.params.id, r.props]));
        // 最新一篇没有下一篇，最早一篇没有上一篇
        expect(byId.get(newestFirst[0].id).nextPost).toBeNull();
        expect(byId.get(newestFirst.at(-1)!.id).prevPost).toBeNull();
        for (let i = 0; i < newestFirst.length - 1; i++) {
            expect(byId.get(newestFirst[i].id).prevPost.id).toBe(newestFirst[i + 1].id);
            expect(byId.get(newestFirst[i + 1].id).nextPost.id).toBe(newestFirst[i].id);
        }
    });
});

describe('projects/[...id].astro getStaticPaths', () => {
    it('generates exactly one page per project', async () => {
        const projects = await getCollection('projects');
        const result = (await getProjectPaths()) as any[];
        expect(result.map((r) => r.params.id).sort()).toEqual(projects.map((p) => p.id).sort());
    });

    it('never links prev/next across categories', async () => {
        const result = (await getProjectPaths()) as any[];
        for (const { props } of result) {
            const category = getProjectCategory(props.project);
            if (props.prevProject) expect(getProjectCategory(props.prevProject)).toBe(category);
            if (props.nextProject) expect(getProjectCategory(props.nextProject)).toBe(category);
        }
    });

    it('chains each category with the overview first, then pinyin order: prev is earlier, next is later', async () => {
        const projects = await getCollection('projects');
        const result = (await getProjectPaths()) as any[];
        const byId = new Map(result.map((r) => [r.params.id, r.props]));

        const bios = sortProjectsOverviewFirst(projects.filter((p) => getProjectCategory(p) === 'biography'));
        // 这个分类足够大，才能真正检验整条链
        expect(bios.length).toBeGreaterThan(100);
        // 人物分类的总览（总人物属性表）排在链首
        expect(isOverviewProject(bios[0])).toBe(true);
        expect(byId.get(bios[0].id).prevProject).toBeNull();
        expect(byId.get(bios.at(-1)!.id).nextProject).toBeNull();
        for (let i = 0; i < bios.length - 1; i++) {
            expect(byId.get(bios[i].id).nextProject.id).toBe(bios[i + 1].id);
            expect(byId.get(bios[i + 1].id).prevProject.id).toBe(bios[i].id);
        }
    });

    it('chains stages in story order from the overviews instead of pinyin', async () => {
        const result = (await getProjectPaths()) as any[];
        // 测试环境的 id 保留文件名大小写，构建时会被小写化，统一按小写比较
        const byId = new Map(result.map((r) => [r.params.id.toLowerCase(), r.props]));
        const neighbors = (id: string) => {
            const props = byId.get(id);
            return [props.prevProject?.id.toLowerCase() ?? null, props.nextProject?.id.toLowerCase() ?? null];
        };

        expect(neighbors('stage/00_stage')).toEqual([null, 'stage/stage_01']);
        expect(neighbors('stage/stage_05')).toEqual(['stage/stage_04', 'stage/stage_06']);
        // 支线排在所属主线之后
        expect(neighbors('stage/stage_31ex')).toEqual(['stage/stage_31', 'stage/stage_32']);
        // 本传最后一关接星命诀总览，再进入星命诀各关
        expect(neighbors('stage/stage_46')).toEqual(['stage/stage_45ex', 'stage/00_stage_dlc']);
        expect(neighbors('stage/00_stage_dlc')).toEqual(['stage/stage_46', 'stage/stage_dlc_01']);
        expect(neighbors('stage/stage_dlc_13_3')).toEqual(['stage/stage_dlc_13_2', null]);
    });
});
