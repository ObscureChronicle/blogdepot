// 本传队友的军略成长（军略领悟顺序、各级所需等级）与特质习得等级。
// 数据在 src/data/art-of-war-growth.ts，由 scripts/import-art-of-war-growth.ts 从成长表生成；这里放类型与纯函数。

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
    name: string;
    /** 习得等级；入队时自带写 `初始` */
    level: number | '初始';
    /** 习得后替代的特质，如「悬壶」替代「针砭」 */
    replaces?: string;
};

export type GrowthRoute = {
    /** 路线名，如「武勇路线」；只有一条路线时省略 */
    route?: string;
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
