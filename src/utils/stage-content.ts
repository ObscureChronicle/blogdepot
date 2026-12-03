// 关卡词条正文的排版增强：在服务端对渲染好的正文 HTML 做后处理（StageArticle.astro），不改动 MDX。
// 本站的 Markdown 处理器是 satteri，不支持 rehype 插件，所以在 HTML 字符串上做；只认 MDX 渲染出的固定形态。
// 纯函数，链接查询由调用方注入，可以直接用 node:test 测试。
import type { Edition } from '../data/editions.ts';
import { type Side, SIDE_TERMS, SIDE_TOKENS } from '../data/sides.ts';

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

// 拆分 HTML：script / style 与已有的 <a>…</a> 整段、其余标签各自成段，只改纯文本段
const HTML_SEGMENTS = /(<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<a\b[\s\S]*?<\/a>|<[^>]*>)/;

/** 只对 HTML 里的纯文本段做替换 */
function mapTextSegments(html: string, fn: (text: string) => string): string {
    return html
        .split(HTML_SEGMENTS)
        .map((segment, index) => (index % 2 === 1 ? segment : fn(segment))) // split 带捕获组：偶数下标是文本，奇数下标是标签
        .join('');
}

// 「获得【X】」「获得宝物【X】」「获得两支【X】」：「获得」与【之间至多 4 个字，不跨标点
const LOOT = /(获得[^【】<>，。；：、\s]{0,4})【([^【】<>]+)】/g;

/** 战利品的物品名加链接：「获得宝物【太平清领书】」→「获得宝物【<a>太平清领书</a>】」；查不到词条的保持原样 */
export function linkLootItems(html: string, item: WikiLinker): string {
    return mapTextSegments(html, (text) =>
        text.replace(LOOT, (whole, prefix: string, name: string) => {
            const href = item(name);
            return href ? `${prefix}【${linkTo(href, name)}】` : whole;
        })
    );
}

// 「X、Y作为敌军登场」「刘陶变更为盟军」：主语不跨标点，阵营词只认 SIDE_TERMS 里归属明确的说法（长的在前）
const SIDE_PHRASE = new RegExp(
    String.raw`([^，。；：！？、（）()「」【】\s][^，。；：！？（）()「」【】\s]*?)?(作为|变更为|叛变为|转为)(${Object.keys(SIDE_TERMS)
        .sort((a, b) => b.length - a.length)
        .join('|')})`,
    'g'
);

const NEGATION = /(不再|不会|不能|无法|并未|没有|未|不)$/;

const sideSpan =(text: string, side: Side, edition: Edition) => `<span class="side-${SIDE_TOKENS[edition === 'dlc' ? 'dlc' : 'base'][side]}">${text}</span>`;

/**
 * 主语里认得出的人名着阵营色：按「、」拆开，逐段找人名——整段是人名、「人名 + 军」（袁术军），
 * 或段尾是人名（「第12回合李典」「则魏延」）；末段的方位「于左侧」「于上方」先拆出来（「于禁」这类人名除外）。
 * 认不出的部队名（敌骑兵队）原样保留，不猜。
 */
function colorSubject(subject: string, side: Side, edition: Edition, isCharacter: (name: string) => boolean): string {
    const pieces = subject.split('、');
    const last = pieces.length - 1;
    let tail = '';
    const at = pieces[last].indexOf('于', 1);
    if (at > 0 && !isCharacter(pieces[last])) {
        tail = pieces[last].slice(at);
        pieces[last] = pieces[last].slice(0, at);
    }
    const colored = pieces.map((piece) => {
        if (isCharacter(piece) || (piece.endsWith('军') && isCharacter(piece.slice(0, -1)))) return sideSpan(piece, side, edition);
        for (let len = Math.min(4, piece.length - 1); len >= 2; len--) {
            const name = piece.slice(-len);
            if (isCharacter(name)) return `${piece.slice(0, -len)}${sideSpan(name, side, edition)}`;
        }
        return piece;
    });
    return colored.join('、') + tail;
}

/** 阵营着色：「张邈、陈宫作为友军登场」里的阵营词与认得出的人名按游戏的阵营色着色（本传 / 星命诀配色不同） */
export function colorSides(html: string, edition: Edition, isCharacter: (name: string) => boolean): string {
    return mapTextSegments(html, (text) =>
        text.replace(SIDE_PHRASE, (whole, subject: string | undefined, verb: string, term: string) => {
            // 「刘备不再作为助战军参战」「不会作为敌军出现」说的是不属于该阵营，整句不着色
            if (subject && NEGATION.test(subject)) return whole;
            const side = SIDE_TERMS[term];
            return `${subject ? colorSubject(subject, side, edition, isCharacter) : ''}${verb}${sideSpan(term, side, edition)}`;
        })
    );
}

// ---- 正文人名链接 ----

// 拆分 HTML：script / style / 注释整段，其余标签各自成段；文本段与标签段交替出现
const HTML_TOKENS = /(<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]*>)/;
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
/** 里面的人名不加链接：标题（目录会收录）、注解的折叠行、已有链接、代码 */
const SKIP_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'summary', 'a', 'code', 'pre', 'button']);
/** 带这些类的元素里不加链接：墨钉（链接色会盖过透明字，彩蛋会露出来） */
const SKIP_CLASS = /(?:^|\s)moding(?:\s|$)/;
const STAGE_GUIDE = /(?:^|\s)stage-guide(?:\s|$)/;

interface OpenElement {
    tag: string;
    /** 元素内不加链接 */
    skip: boolean;
    /** 是攻略注解：关闭时恢复外层区块的已链接记录 */
    guide: boolean;
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 文本里落在这些片段内的位置：【…】标签（兵种、物品、「郭图线」这类路线名）与登记的误判上下文 */
function blockedRanges(text: string, falseHits: readonly string[]): [number, number][] {
    const ranges: [number, number][] = [];
    for (const m of text.matchAll(/【[^【】]*】/g)) ranges.push([m.index, m.index + m[0].length]);
    for (const hit of falseHits) {
        for (let at = text.indexOf(hit); at >= 0; at = text.indexOf(hit, at + 1)) ranges.push([at, at + hit.length]);
    }
    return ranges;
}

export interface CharacterLinkOptions {
    /** 可链接的人名（本名与别名） */
    names: readonly string[];
    /** 人名 → 词条链接 */
    character: WikiLinker;
    /** 误判的上下文（含人名的整段文字，如「无法正面」），其中的人名不加链接 */
    falseHits?: readonly string[];
}

/**
 * 正文里的人名加链接，每个区块只链第一次出现：区块是 h2 分区，每条攻略注解（默认折叠）单独算一个区块。
 * 已有链接里的人名（出阵名单、手写链接）计入所在区块。标题、折叠行、墨钉、【…】标签里的人名不链接。
 * 阵营着色先做：链接落在 <span class="side-…"> 里面，颜色由样式继承阵营色。
 */
export function linkCharacters(html: string, { names, character, falseHits = [] }: CharacterLinkOptions): string {
    const sorted = [...new Set(names)].filter((name) => name.length >= 2).sort((a, b) => b.length - a.length);
    if (sorted.length === 0) return html;
    const pattern = new RegExp(sorted.map(escapeRegExp).join('|'), 'g');

    const stack: OpenElement[] = [];
    const savedBlocks: Set<string>[] = [];
    let seen = new Set<string>();
    const skipping = () => stack.length > 0 && stack[stack.length - 1].skip;

    return html
        .split(HTML_TOKENS)
        .map((token, index) => {
            if (index % 2 === 0) {
                if (!token) return token;
                // 已有链接里的人名记为已链接
                if (stack.some((el) => el.tag === 'a')) {
                    const name = token.trim();
                    if (character(name)) seen.add(name);
                    return token;
                }
                if (skipping()) return token;
                const blocked = blockedRanges(token, falseHits);
                return token.replace(pattern, (name: string, at: number) => {
                    if (seen.has(name) || blocked.some(([start, end]) => at >= start && at + name.length <= end)) return name;
                    const href = character(name);
                    if (!href) return name;
                    seen.add(name);
                    return linkTo(href, name);
                });
            }

            const m = /^<(\/?)([a-zA-Z][\w-]*)([^>]*)>$/.exec(token);
            if (!m) return token; // 注释、script、style、doctype
            const [, closing, rawTag, attrs] = m;
            const tag = rawTag.toLowerCase();
            if (closing) {
                const at = stack.map((el) => el.tag).lastIndexOf(tag);
                if (at >= 0) {
                    for (const el of stack.splice(at).reverse()) if (el.guide) seen = savedBlocks.pop() ?? new Set();
                }
                return token;
            }
            if (VOID_TAGS.has(tag) || attrs.trimEnd().endsWith('/')) return token;
            const className = /\bclass="([^"]*)"/.exec(attrs)?.[1] ?? '';
            const guide = tag === 'details' && STAGE_GUIDE.test(className);
            if (guide) {
                savedBlocks.push(seen);
                seen = new Set();
            } else if (tag === 'h2' && !stack.some((el) => el.guide)) {
                seen = new Set(); // 新的 h2 分区
            }
            stack.push({ tag, guide, skip: skipping() || SKIP_TAGS.has(tag) || SKIP_CLASS.test(className) });
            return token;
        })
        .join('');
}

/** 关卡正文的全部增强 */
export function enhanceStageHtml(
    html: string,
    linkers: StageContentLinkers,
    edition: Edition = 'base',
    characterNames: readonly string[] = [],
    falseHits: readonly string[] = []
): string {
    const linked = linkLootItems(formatRosters(html, linkers.character), linkers.item);
    const colored = colorSides(linked, edition, (name) => linkers.character(name) !== null);
    return linkCharacters(colored, { names: characterNames, character: linkers.character, falseHits });
}

/** 正文里攻略注解（StageGuide）的个数 */
export function countStageGuides(html: string): number {
    return html.match(/<details class="stage-guide"/g)?.length ?? 0;
}
