import { experimental_AstroContainer } from 'astro/container';
import { beforeEach, describe, expect, it } from 'vitest';
import BiliBiliVideoPlayer from '../../src/components/BiliBiliVideoPlayer.astro';
import StageArticle from '../../src/components/StageArticle.astro';
import StageCatalog from '../../src/components/StageCatalog.astro';
import StageMeta from '../../src/components/StageMeta.astro';

let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;

beforeEach(async () => {
    container = await experimental_AstroContainer.create();
});

const GUIDE = '<details class="stage-guide"><summary>注解</summary><p>…</p></details>';

describe('StageArticle.astro', () => {
    it('formats the roster and links loot with the real wiki maps', async () => {
        const html = await container.renderToString(StageArticle, {
            slots: { default: '<p>【强制出击】廖豪、荀彧。</p>\n<p>【助战军】曹操。</p>\n<p>击退贼兵主队，获得宝物【太平清领书】。获得【鼓】。</p>' }
        });
        expect(html).toContain('<dl class="stage-roster not-prose">');
        expect(html).toContain('<dt>强制出击</dt><dd><a href="/projects/bio/liaohao/">廖豪</a>、<a href="/projects/bio/xunyu/">荀彧</a></dd>');
        expect(html).toContain('获得宝物【<a href="/projects/treasure/taipingqinglingshu/">太平清领书</a>】');
        // 道具不在 wiki-links 的物品映射里，由 ITEMS 补上
        expect(html).toMatch(/获得【<a href="\/projects\/item\/[^"]+\/">鼓<\/a>】/);
    });

    it('shows the expand-all toggle only with two or more guides', async () => {
        const one = await container.renderToString(StageArticle, { slots: { default: GUIDE } });
        expect(one).not.toContain('data-stage-guides-toggle');
        const two = await container.renderToString(StageArticle, { slots: { default: GUIDE + GUIDE } });
        expect(two).toContain('展开全部注解（2）');
        expect(two).toMatch(/data-stage-guides-toolbar hidden/);
    });
});

describe('StageMeta.astro', () => {
    it('renders edition, chapter and position', async () => {
        const html = await container.renderToString(StageMeta, {
            props: { entry: { slug: 'stage_31ex', edition: 'base', chapter: '第三章·弹铗狂歌', number: null, parentTitle: '汉中之战（三）' } }
        });
        expect(html).toContain('本传');
        expect(html).toContain('第三章·弹铗狂歌');
        expect(html).toContain('「汉中之战（三）」分支');
    });
});

describe('StageCatalog.astro', () => {
    it('renders chapters, numbered rows, branch rows and the endings table', async () => {
        const html = await container.renderToString(StageCatalog, {
            props: {
                entries: [
                    { slug: 'stage_31', title: '汉中之战（三）', edition: 'base', chapter: '第三章·弹铗狂歌', number: 31, parentTitle: null },
                    { slug: 'stage_31ex', title: '西平平叛战', edition: 'base', chapter: '第三章·弹铗狂歌', number: null, parentTitle: '汉中之战（三）' }
                ],
                endings: [{ code: 'TE', name: '长夜未央', slug: 'stage_46', stageTitle: '武威决死战' }]
            }
        });
        expect(html).toMatch(/<h2 class="edition-title edition-title--base"[^>]*>第三章·弹铗狂歌<\/h2>/);
        expect(html).toContain('href="/projects/stage/stage_31/"');
        expect(html).toContain('第三十一');
        expect(html).toMatch(/stage-catalog__item--branch/);
        expect(html).toContain('（「汉中之战（三）」分支）');
        expect(html).toContain('结局一览');
        expect(html).toContain('<a href="/projects/stage/stage_46/"');
    });
});

describe('BiliBiliVideoPlayer.astro', () => {
    it('renders a placeholder with a link instead of loading the iframe', async () => {
        const html = await container.renderToString(BiliBiliVideoPlayer, {
            props: { aid: '1', bvid: 'BV1xx', cid: '2', page: '3' }
        });
        expect(html).not.toContain('<iframe');
        expect(html).toContain('data-src="https://player.bilibili.com/player.html?isOutside=true&amp;aid=1&amp;bvid=BV1xx&amp;cid=2&amp;p=3&amp;autoplay=1"');
        expect(html).toContain('href="https://www.bilibili.com/video/BV1xx/?p=3"');
        // 没有 JS 时不显示无效的播放按钮
        expect(html).toMatch(/data-bili-play hidden/);
    });
});
