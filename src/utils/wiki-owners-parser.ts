/**
 * 特性 / 兵种「持有人」名单的生成逻辑（纯函数）
 *
 * 从人物 MDX 原始文本里读取 baseForms 各形态的 traits、traitsDLC、baseclass / dlcclass，
 * 反向汇总成「特性或兵种 → 本传 / 星命诀持有人」。不依赖 import.meta.glob，
 * 可以直接用 node:test 测试；读取文件的部分在 wiki-owners.ts。
 */
import { extractBaseForms } from './bio-forms-parser.ts';
import { comparePaths, extractTitle } from './wiki-link-parser.ts';

export type OwnerLists = { base: string[]; dlc: string[] };
export type OwnersByName = Record<string, OwnerLists>;

/** 持有人名单在本传 / 星命诀各占一行时的总行数；两个版本都没有持有人时也保留一行占位 */
export function ownerRowCount(lists?: Partial<OwnerLists>): number {
    const rows = Number((lists?.base?.length ?? 0) > 0) + Number((lists?.dlc?.length ?? 0) > 0);
    return Math.max(1, rows);
}

/**
 * 标题为「本名（别名）」的人物在本传 / 星命诀里使用的名字不同（如韩荀在本传中叫韩猛），
 * 词条数据里推不出来，所以在这里登记。没有登记的版本显示完整标题。
 * 这些名字都在 wiki-link-parser 自动拆出的别名里，仍然能链接到人物词条。
 */
export const OWNER_DISPLAY_NAMES: Record<string, Partial<Record<keyof OwnerLists, string>>> = {
    '韩荀（韩猛）': { base: '韩猛', dlc: '韩荀' },
    '於夫罗（挛鞮於夫罗）': { base: '於夫罗', dlc: '挛鞮於夫罗' },
    '呼厨泉（挛鞮呼厨泉）': { dlc: '挛鞮呼厨泉' },
    '去卑（挛鞮去卑）': { dlc: '挛鞮去卑' },
    '柯回（姚柯回）': { base: '柯回' },
    '令狐浚（令狐愚）': { base: '令狐愚' },
    '陆逊（陆议）': { base: '陆逊' },
    '马忠（狐笃）': { base: '马忠' },
    '文俶（文鸯）': { base: '文鸯' }
};

/**
 * 强化别名归一化：带结尾星号的名字（如「豪桀*」）按去星后的词条聚合，
 * 星号只用来标记持有人的强化形态，不单独成行。
 */
export function normalizeTraitName(name: string): string {
    return name.replace(/\*+$/, '');
}

/** 是否为强化别名（结尾带 *） */
export function isEnhancedTraitName(name: string): boolean {
    return /\*+$/.test(name);
}

/** 读取 JSX 字符串数组属性，如 traitsDLC={['中原', '武库*']} → ['中原', '武库*']；没有该属性返回 [] */
export function extractStringArray(raw: string, field: string): string[] {
    const m = raw.match(new RegExp(`\\b${field}\\s*=\\s*\\{\\s*\\[([^\\]]*)\\]`));
    if (!m) return [];
    return [...m[1].matchAll(/(['"])(.*?)\1/g)].map((s) => s[2].trim()).filter(Boolean);
}

/**
 * @param rawFiles 人物文件路径 → MDX 原始文本
 * @returns 特性持有人（本传含所有形态的 traits）、兵种持有人，
 *          以及强化别名持有人（记录哪些人在该特性上用了带 * 的名字）。
 *          名单按人物文件名排序，与之前脚本按目录顺序扫描的结果一致。
 */
export function buildOwners(rawFiles: Record<string, string>): {
    traits: OwnersByName;
    classes: OwnersByName;
    enhancedTraits: OwnersByName;
} {
    const traits: OwnersByName = {};
    const classes: OwnersByName = {};
    const enhancedTraits: OwnersByName = {};

    const add = (owners: OwnersByName, key: string, side: keyof OwnerLists, person: string) => {
        const lists = (owners[key] ??= { base: [], dlc: [] });
        const name = OWNER_DISPLAY_NAMES[person]?.[side] ?? person;
        if (!lists[side].includes(name)) lists[side].push(name);
    };

    const addTrait = (rawName: string, side: keyof OwnerLists, person: string) => {
        add(traits, normalizeTraitName(rawName), side, person);
        // 强化别名额外记一份持有人，供词条页在人名后标 *
        if (isEnhancedTraitName(rawName)) add(enhancedTraits, normalizeTraitName(rawName), side, person);
    };

    for (const [file, raw] of Object.entries(rawFiles).sort(comparePaths)) {
        const person = extractTitle(raw) ?? file.replace(/\\/g, '/').split('/').pop()!.replace(/\.mdx$/, '');

        // 括号不配对时抛错让构建失败：持有人名单静默缺人比报错更难发现
        for (const trait of (extractBaseForms(raw) ?? []).flatMap((form) => form.traits)) addTrait(trait, 'base', person);
        for (const trait of extractStringArray(raw, 'traitsDLC')) addTrait(trait, 'dlc', person);
        for (const cls of extractStringArray(raw, 'baseclass')) add(classes, cls, 'base', person);
        for (const cls of extractStringArray(raw, 'dlcclass')) add(classes, cls, 'dlc', person);
    }

    return { traits, classes, enhancedTraits };
}

/**
 * 某个词条的持有人：合并所有链接到该词条的名字（如特性「关陇」「关中」都链接到 guanzhong），
 * 按名字在 links 里的顺序拼接、去重。特性、兵种词条都不再手写 baseOwner / dlcOwner，由此从人物数据生成。
 * @param entryLink 词条地址，如 '/projects/trait/guanzhong/'
 * @param links 名字 → 词条链接（如 TRAIT_MAP 的 link、CLASS_MAP）
 */
export function ownersOfEntry(entryLink: string, links: Record<string, string>, owners: OwnersByName): OwnerLists {
    const result: OwnerLists = { base: [], dlc: [] };
    for (const [name, link] of Object.entries(links)) {
        if (link !== entryLink) continue;
        for (const side of ['base', 'dlc'] as const) {
            for (const person of owners[name]?.[side] ?? []) if (!result[side].includes(person)) result[side].push(person);
        }
    }
    return result;
}

/** 特性词条（按文件名 slug，如 'guanzhong'）的持有人 */
export function ownersOfTraitEntry(slug: string, links: Record<string, string>, owners: OwnersByName): OwnerLists {
    return ownersOfEntry(`/projects/trait/${slug}/`, links, owners);
}

/** 兵种词条（按文件名 slug，如 'changjibing'）的持有人 */
export function ownersOfClassEntry(slug: string, links: Record<string, string>, owners: OwnersByName): OwnerLists {
    return ownersOfEntry(`/projects/class/${slug}/`, links, owners);
}
