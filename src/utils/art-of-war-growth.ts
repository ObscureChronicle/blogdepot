// 本传队友的军略成长（军略领悟顺序、各级所需等级）与特质习得等级。
// 数据写在人物词条的 growthRoutes 属性里（词条为准）；这里放类型、纯函数，以及从 MDX 原文解析 growthRoutes 的解析器
// （军略词条反查「习得人物」、check:content 校验都读原文，不经过 Astro 渲染）。

/**
 * 某个技能等级的领悟条件：
 * - 数字：达到该等级时领悟
 * - `初始`：入队时自带
 * - `剧情`：剧情领悟
 * - `仅剧情`：只能通过剧情领悟
 * - `33/剧情`：达到 33 级或剧情领悟
 */
export type ArtRequirement = number | '初始' | '剧情' | '仅剧情' | `${number}/剧情`;

export type GrowthArt = {
    /** 军略名；霸道 / 王道 / 帝道 这类三选一的军略写成数组 */
    name: string | readonly string[];
    /** 按技能等级排列（下标 0 为 Ⅰ）；null 表示该人物没有这一级 */
    levels: readonly (ArtRequirement | null)[];
    note?: string;
};

export type GrowthTrait = {
    /** 特质名；与 baseForms 一样，强化版写成「豪桀*」 */
    name: string;
    /** 习得等级；入队时自带写 `初始` */
    level: number | '初始';
    /** 习得后替代的特质，如「悬壶」替代「针砭」 */
    replaces?: string;
};

export type GrowthRoute = {
    /** 路线名，如「武勇路线」；只有一条路线时省略 */
    route?: string;
    /** 对应的 baseForms 形态名（多条路线时）：路线按钮与能力区的形态按钮联动，特质按该形态校验 */
    form?: string;
    /** 按领悟顺序 */
    arts: readonly GrowthArt[];
    traits: readonly GrowthTrait[];
};

export type CharacterGrowth = {
    /** 人物词条标题 */
    name: string;
    routes: readonly GrowthRoute[];
};

export const ROMAN_LEVELS = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ'] as const;

/** 三选一的军略没写 note 时显示的说明 */
export const BRANCH_ART_NOTE = '剧情领悟，按能力值判定为霸道、王道或帝道';

/** 领悟条件的显示文字 */
export function formatRequirement(requirement: ArtRequirement | null): string {
    if (requirement === null) return '—';
    if (typeof requirement === 'number') return `Lv${requirement}`;
    const orStory = /^(\d+)\/剧情$/.exec(requirement);
    if (orStory) return `Lv${orStory[1]} 或剧情`;
    return requirement;
}

/** 习得等级的显示文字 */
export function formatTraitLevel(level: GrowthTrait['level']): string {
    return typeof level === 'number' ? `Lv${level}` : level;
}

export const artNames = (art: GrowthArt): readonly string[] => (typeof art.name === 'string' ? [art.name] : art.name);

/** 军略名的显示文字（三选一的军略用「/」连接） */
export const artLabel = (art: GrowthArt): string => artNames(art).join(' / ');

/** 军略的说明：三选一的军略没写 note 时用通用说明 */
export const artNote = (art: GrowthArt): string | undefined => art.note ?? (typeof art.name === 'string' ? undefined : BRANCH_ART_NOTE);

/** 去掉强化版特质名末尾的星号，得到特质词条名 */
export const plainTraitName = (name: string): string => name.replace(/\*+$/, '');

/** 一条路线的表格需要几列等级：取最高的有数据的等级 */
export function maxLevelCount(arts: readonly GrowthArt[]): number {
    return Math.max(0, ...arts.map((art) => art.levels.reduce<number>((max, req, i) => (req === null ? max : i + 1), 0)));
}

export type ArtLearner = {
    slug: string;
    name: string;
    route?: string;
    /** 在该路线中的领悟顺序（从 1 开始） */
    order: number;
    art: GrowthArt;
};

/** 反查能领悟某个军略的人物（按数据中的人物顺序、路线顺序） */
export function findArtLearners(artName: string, growth: Readonly<Record<string, CharacterGrowth>>): ArtLearner[] {
    const learners: ArtLearner[] = [];
    for (const [slug, character] of Object.entries(growth)) {
        for (const route of character.routes) {
            route.arts.forEach((art, i) => {
                if (artNames(art).includes(artName)) learners.push({ slug, name: character.name, route: route.route, order: i + 1, art });
            });
        }
    }
    return learners;
}

// ---------- 从 MDX 原文解析 growthRoutes ----------

/**
 * 解析 JS 字面量的一个子集：数组、对象（键可不加引号）、单 / 双引号字符串、数字、null、true / false，允许尾逗号和 // 注释。
 * 返回值与结束位置（值之后的下标）。不支持的写法抛错。
 */
function parseLiteral(text: string, start: number): { value: unknown; end: number } {
    let i = start;
    const fail = (msg: string): never => {
        throw new Error(`${msg}（第 ${text.slice(0, i).split('\n').length} 行附近）`);
    };
    const skip = () => {
        for (;;) {
            while (i < text.length && /\s/.test(text[i])) i++;
            if (text.startsWith('//', i)) {
                while (i < text.length && text[i] !== '\n') i++;
            } else return;
        }
    };
    const value = (): unknown => {
        skip();
        const ch = text[i];
        if (ch === '[') {
            i++;
            const arr: unknown[] = [];
            for (;;) {
                skip();
                if (text[i] === ']') return i++, arr;
                arr.push(value());
                skip();
                if (text[i] === ',') i++;
                else if (text[i] !== ']') fail('数组元素之间缺少逗号');
            }
        }
        if (ch === '{') {
            i++;
            const obj: Record<string, unknown> = {};
            for (;;) {
                skip();
                if (text[i] === '}') return i++, obj;
                let key: string;
                if (text[i] === "'" || text[i] === '"') key = str();
                else {
                    key = /^[A-Za-z_$][\w$]*/.exec(text.slice(i))?.[0] ?? fail('无法识别的对象键');
                    i += key.length;
                }
                skip();
                if (text[i] !== ':') fail(`键「${key}」后缺少冒号`);
                i++;
                obj[key] = value();
                skip();
                if (text[i] === ',') i++;
                else if (text[i] !== '}') fail('对象属性之间缺少逗号');
            }
        }
        if (ch === "'" || ch === '"') return str();
        const word = /^(-?\d+(?:\.\d+)?|null|true|false)/.exec(text.slice(i))?.[0];
        if (!word) return fail(`无法识别的值「${text.slice(i, i + 10)}」`);
        i += word.length;
        return word === 'null' ? null : word === 'true' ? true : word === 'false' ? false : Number(word);
    };
    const str = (): string => {
        const quote = text[i++];
        let out = '';
        while (i < text.length && text[i] !== quote) {
            if (text[i] === '\n') fail('字符串没有闭合');
            if (text[i] === '\\') i++;
            out += text[i++];
        }
        if (i >= text.length) fail('字符串没有闭合');
        i++;
        return out;
    };
    const result = value();
    return { value: result, end: i };
}

const isRequirement = (v: unknown): v is ArtRequirement | null =>
    v === null || (typeof v === 'number' && Number.isInteger(v) && v > 0) || v === '初始' || v === '剧情' || v === '仅剧情' || (typeof v === 'string' && /^\d+\/剧情$/.test(v));

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function checkKeys(obj: Record<string, unknown>, allowed: readonly string[], where: string) {
    const extra = Object.keys(obj).filter((k) => !allowed.includes(k));
    if (extra.length) throw new Error(`${where}有未知字段 ${extra.join('、')}`);
}

/** 校验解析出的 growthRoutes 并收窄类型；格式不对时抛错，说明哪一处有问题 */
export function toGrowthRoutes(value: unknown): GrowthRoute[] {
    if (!Array.isArray(value) || value.length === 0) throw new Error('growthRoutes 应为非空数组');
    return value.map((route, ri): GrowthRoute => {
        const where = `growthRoutes 第 ${ri + 1} 条路线`;
        if (!isRecord(route)) throw new Error(`${where}应为对象`);
        checkKeys(route, ['route', 'form', 'arts', 'traits'], where);
        if (route.route !== undefined && typeof route.route !== 'string') throw new Error(`${where}的 route 应为字符串`);
        if (route.form !== undefined && typeof route.form !== 'string') throw new Error(`${where}的 form 应为字符串`);
        if (value.length > 1 && !route.route) throw new Error(`${where}缺少 route（多条路线时用作切换按钮文字）`);
        if (!Array.isArray(route.arts)) throw new Error(`${where}缺少 arts 数组`);
        if (!Array.isArray(route.traits)) throw new Error(`${where}缺少 traits 数组`);
        const arts = route.arts.map((art, ai): GrowthArt => {
            const at = `${where}的第 ${ai + 1} 个军略`;
            if (!isRecord(art)) throw new Error(`${at}应为对象`);
            checkKeys(art, ['name', 'levels', 'note'], at);
            const nameOk = typeof art.name === 'string' || (Array.isArray(art.name) && art.name.length > 0 && art.name.every((n) => typeof n === 'string'));
            if (!nameOk) throw new Error(`${at}的 name 应为字符串或字符串数组`);
            if (!Array.isArray(art.levels) || art.levels.length === 0) throw new Error(`${at}缺少 levels 数组`);
            const bad = art.levels.find((l) => !isRequirement(l));
            if (bad !== undefined) throw new Error(`${at}的所需等级「${String(bad)}」无法识别（数字、'初始'、'剧情'、'仅剧情'、'33/剧情' 或 null）`);
            if (art.note !== undefined && typeof art.note !== 'string') throw new Error(`${at}的 note 应为字符串`);
            return {
                name: art.name as string | string[],
                levels: art.levels as (ArtRequirement | null)[],
                ...(art.note !== undefined ? { note: art.note } : {})
            };
        });
        const traits = route.traits.map((trait, ti): GrowthTrait => {
            const at = `${where}的第 ${ti + 1} 个特质`;
            if (!isRecord(trait)) throw new Error(`${at}应为对象`);
            checkKeys(trait, ['name', 'level', 'replaces'], at);
            if (typeof trait.name !== 'string' || !trait.name) throw new Error(`${at}缺少 name`);
            const levelOk = trait.level === '初始' || (typeof trait.level === 'number' && Number.isInteger(trait.level) && trait.level > 0);
            if (!levelOk) throw new Error(`${at}「${trait.name}」的 level 应为正整数或 '初始'`);
            if (trait.replaces !== undefined && typeof trait.replaces !== 'string') throw new Error(`${at}的 replaces 应为字符串`);
            return { name: trait.name, level: trait.level as GrowthTrait['level'], ...(trait.replaces !== undefined ? { replaces: trait.replaces } : {}) };
        });
        return { ...(route.route !== undefined ? { route: route.route } : {}), ...(route.form !== undefined ? { form: route.form } : {}), arts, traits };
    });
}

/**
 * 从人物 MDX 原文读取 growthRoutes。没有该属性返回 undefined；写法或格式有误时抛错（不静默忽略）。
 */
export function extractGrowthRoutes(raw: string): GrowthRoute[] | undefined {
    const m = /\bgrowthRoutes\s*=\s*\{/.exec(raw);
    if (!m) return undefined;
    const { value, end } = parseLiteral(raw, m.index + m[0].length);
    if (!/^\s*\}/.test(raw.slice(end))) throw new Error('growthRoutes={...} 的花括号没有配对');
    return toGrowthRoutes(value);
}

/**
 * 从一组人物 MDX 原文（键为文件路径，文件名即 slug）汇总成长数据，供军略词条反查「习得人物」。
 * 解析出错直接抛出（check:content 会先报告具体位置）。
 */
export function buildGrowthIndex(rawFiles: Readonly<Record<string, string>>, titleOf: (raw: string) => string | null): Record<string, CharacterGrowth> {
    const index: Record<string, CharacterGrowth> = {};
    for (const [file, raw] of Object.entries(rawFiles).sort(([a], [b]) => a.localeCompare(b))) {
        const routes = extractGrowthRoutes(raw);
        if (!routes) continue;
        const slug = /([^/\\]+)\.mdx$/.exec(file)?.[1];
        if (!slug) continue;
        index[slug] = { name: titleOf(raw) ?? slug, routes };
    }
    return index;
}
