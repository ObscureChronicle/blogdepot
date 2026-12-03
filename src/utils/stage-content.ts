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

/** 关卡正文的全部增强 */
export function enhanceStageHtml(html: string, linkers: StageContentLinkers, edition: Edition = 'base'): string {
    const linked = linkLootItems(formatRosters(html, linkers.character), linkers.item);
    return colorSides(linked, edition, (name) => linkers.character(name) !== null);
}

/** 正文里攻略注解（StageGuide）的个数 */
export function countStageGuides(html: string): number {
    return html.match(/<details class="stage-guide"/g)?.length ?? 0;
}
