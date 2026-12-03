// 关卡流程总览（00_stage.mdx、00_stage_DLC.mdx）的解析：给每个关卡词条算出版本、所属章节与序号，
// 供关卡页页头的题签使用。纯函数，不导入 astro:content，可以直接用 node:test 测试。
//
// 总览的写法（见两篇总览）：
// - 章节是版本标题 `<h2 class='edition-title edition-title--base'>第一章·鹄翼南翔</h2>`，版本取自变体类；
// - 主线关卡是有序列表 `5. <a href="../stage_05/">寿张之战</a>`，序号即关卡序号；
// - 分支 / 支线写在主线下方 ` - <a href="../stage_31ex/">西平平叛战</a>`，挂在前一个主线关卡之下。
import type { Edition } from '../data/editions.ts';

export interface StageOutlineEntry {
    /** 关卡词条的文件名，小写（与构建时的词条 id 一致） */
    slug: string;
    /** 总览里写的关卡名 */
    title: string;
    edition: Edition;
    /** 所属章节，如「第一章·鹄翼南翔」 */
    chapter: string;
    /** 主线关卡的序号；分支为 null */
    number: number | null;
    /** 分支所挂的主线关卡标题；主线为 null */
    parentTitle: string | null;
}

const HEADING = /^<h2\b[^>]*\bedition-title--(base|dlc|collab)\b[^>]*>(.*?)<\/h2>/;
const MAIN = /^(\d+)\.\s*<a\s+href=["']\.\.\/([^/"']+)\/?["'][^>]*>(.*?)<\/a>/;
const BRANCH = /^-\s*<a\s+href=["']\.\.\/([^/"']+)\/?["'][^>]*>(.*?)<\/a>/;

const stripTags = (html: string) => html.replace(/<[^>]+>/g, '').trim();

/** 按书写顺序解析一篇流程总览；章节标题之前的列表项不收录 */
export function parseStageOutline(body: string): StageOutlineEntry[] {
    const entries: StageOutlineEntry[] = [];
    let chapter: { edition: Edition; title: string } | null = null;
    let lastMainTitle: string | null = null;

    for (const rawLine of body.split(/\r?\n/)) {
        const line = rawLine.trim();
        const heading = HEADING.exec(line);
        if (heading) {
            chapter = { edition: heading[1] as Edition, title: stripTags(heading[2]) };
            lastMainTitle = null;
            continue;
        }
        if (!chapter) continue;
        const main = MAIN.exec(line);
        if (main) {
            lastMainTitle = stripTags(main[3]);
            entries.push({ slug: main[2].toLowerCase(), title: lastMainTitle, edition: chapter.edition, chapter: chapter.title, number: Number(main[1]), parentTitle: null });
            continue;
        }
        const branch = BRANCH.exec(line);
        if (branch && lastMainTitle) {
            entries.push({ slug: branch[1].toLowerCase(), title: stripTags(branch[2]), edition: chapter.edition, chapter: chapter.title, number: null, parentTitle: lastMainTitle });
        }
    }
    return entries;
}

const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/** 1–99 的汉字数字：5 → 五，10 → 十，15 → 十五，46 → 四十六 */
export function toChineseNumeral(n: number): string {
    if (!Number.isInteger(n) || n < 1 || n > 99) throw new RangeError(`toChineseNumeral: 只支持 1–99，收到 ${n}`);
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    return `${tens === 0 ? '' : tens === 1 ? '十' : `${DIGITS[tens]}十`}${ones === 0 ? '' : DIGITS[ones]}`;
}

/** 题签上章节之后的位置说明：主线「第五关」，分支「汉中之战（三）分支」 */
export function stagePositionLabel(entry: StageOutlineEntry): string {
    return entry.number !== null ? `第${toChineseNumeral(entry.number)}关` : `「${entry.parentTitle}」分支`;
}

/**
 * 总览正文是否只有章节标题和关卡列表：总览页按解析结果重排成目录，其余内容不会显示，
 * 所以返回写了别的内容的行（空行、import、注释除外），供测试检查。
 */
export function findUnparsedOverviewLines(body: string): string[] {
    return body
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line !== '' && !line.startsWith('import ') && !/^\{\/\*.*\*\/\}$/.test(line))
        .filter((line) => !HEADING.test(line) && !MAIN.test(line) && !BRANCH.test(line));
}

export interface StageEnding {
    /** 结局代号，如 BE1、TE */
    code: string;
    /** 结局名，如「赤壁业炎」 */
    name: string;
}

export interface StageCatalogEnding extends StageEnding {
    /** 结局所在关卡的词条 slug（小写）与标题 */
    slug: string;
    stageTitle: string;
}

export interface StageCatalog {
    entries: StageOutlineEntry[];
    endings: StageCatalogEnding[];
}

/**
 * 一篇流程总览的目录数据：篇目来自总览本身，结局按篇目顺序从各关卡正文的结局分区汇总。
 * `stages` 以小写 slug 为键，给出关卡词条的标题与正文；总览列出但没有词条的关卡没有结局可查。
 */
export function buildStageCatalog(overviewBody: string, stages: ReadonlyMap<string, { title: string; body: string }>): StageCatalog {
    const entries = parseStageOutline(overviewBody);
    const endings = entries.flatMap((entry) => {
        const stage = stages.get(entry.slug);
        return stage ? parseStageEndings(stage.body).map((ending) => ({ ...ending, slug: entry.slug, stageTitle: stage.title })) : [];
    });
    return { entries, endings };
}

/** 关卡正文里的结局分区：标题写成 `<h2 class='section-title'>BE1：赤壁业炎</h2>` */
export function parseStageEndings(body: string): StageEnding[] {
    return [...body.matchAll(/<h2\b[^>]*\bsection-title\b[^>]*>\s*([A-Z]{2}\d*)：([^<]+?)\s*<\/h2>/g)].map(([, code, name]) => ({ code, name }));
}
