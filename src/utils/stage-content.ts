// 关卡词条正文的排版增强：在服务端对渲染好的正文 HTML 做后处理（StageArticle.astro），不改动 MDX。
// 本站的 Markdown 处理器是 satteri，不支持 rehype 插件，所以在 HTML 字符串上做；只认 MDX 渲染出的固定形态。
// 纯函数，链接查询由调用方注入，可以直接用 node:test 测试。

/** 名称 → 词条链接；没有对应词条时返回 null */
export type WikiLinker = (name: string) => string | null;

export interface StageContentLinkers {
    /** 人物名（出阵名单） */
    character: WikiLinker;
    /** 物品名（「获得宝物【X】」等战利品） */
    item: WikiLinker;
}

/** 出阵名单的段首标签；名单里各行保持原文顺序 */
export const ROSTER_LABELS = ['强制出击', '助战军', '无法出击'] as const;

const LABELS = ROSTER_LABELS.join('|');
const ROSTER_RUN = new RegExp(String.raw`(?:<p>【(?:${LABELS})】(?:(?!</p>)[\s\S])*</p>\s*)+`, 'g');
const ROSTER_PARAGRAPH = new RegExp(String.raw`<p>【(${LABELS})】((?:(?!</p>)[\s\S])*)</p>`, 'g');

const escapeAttr = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const linkTo = (href: string, text: string) => `<a href="${escapeAttr(href)}">${text}</a>`;

/**
 * 名单正文：去掉句末「。」，按「、」拆开，给每段开头的人名加链接；
 * 人名后的括注或附言（「李严（若在队）」「沮授，且仅此二人出击」）原样保留。
 * 正文里已有标签时不拆，原样返回。
 */
export function linkRosterNames(inner: string, character: WikiLinker): string {
    const text = inner.trim().replace(/。$/, '');
    if (text.includes('<')) return text;
    return text
        .split('、')
        .map((piece) => {
            const m = /^([^（(，,：:\s]+)([\s\S]*)$/.exec(piece);
            if (!m) return piece;
            const href = character(m[1]);
            return href ? `${linkTo(href, m[1])}${m[2]}` : piece;
        })
        .join('、');
}

/** 相邻的「【强制出击】…」「【助战军】…」「【无法出击】…」段落合并成一张出阵名单 */
export function formatRosters(html: string, character: WikiLinker): string {
    return html.replace(ROSTER_RUN, (run) => {
        const rows = [...run.matchAll(ROSTER_PARAGRAPH)].map(
            ([, label, inner]) => `<div class="stage-roster__row"><dt>${label}</dt><dd>${linkRosterNames(inner, character)}</dd></div>`
        );
        return `<dl class="stage-roster not-prose">${rows.join('')}</dl>\n`;
    });
}

// 拆分 HTML：已有的 <a>…</a> 整段、其余标签各自成段，只在纯文本段里加链接
const HTML_SEGMENTS = /(<a\b[\s\S]*?<\/a>|<[^>]*>)/;
// 「获得【X】」「获得宝物【X】」「获得两支【X】」：「获得」与【之间至多 4 个字，不跨标点
const LOOT = /(获得[^【】<>，。；：、\s]{0,4})【([^【】<>]+)】/g;

/** 战利品的物品名加链接：「获得宝物【太平清领书】」→「获得宝物【<a>太平清领书</a>】」；查不到词条的保持原样 */
export function linkLootItems(html: string, item: WikiLinker): string {
    return html
        .split(HTML_SEGMENTS)
        .map((segment, index) =>
            // split 带捕获组：偶数下标是文本，奇数下标是标签
            index % 2 === 1
                ? segment
                : segment.replace(LOOT, (whole, prefix: string, name: string) => {
                      const href = item(name);
                      return href ? `${prefix}【${linkTo(href, name)}】` : whole;
                  })
        )
        .join('');
}

/** 关卡正文的全部增强 */
export function enhanceStageHtml(html: string, linkers: StageContentLinkers): string {
    return linkLootItems(formatRosters(html, linkers.character), linkers.item);
}

/** 正文里攻略注解（StageGuide）的个数 */
export function countStageGuides(html: string): number {
    return html.match(/<details class="stage-guide"/g)?.length ?? 0;
}
