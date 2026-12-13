/**
 * 特性名的展示呈现：颜色、顶级发光、词条链接、强化别名（带 *）去星。
 *
 * 服务端（Table_TraitOwners.astro）与浏览器端（Table_Traits.jsx、TraitChips.tsx）共用同一份判定，
 * 只依赖 trait-meta.ts，不引入构建期数据，两端各自把结果映射成 style 字符串或样式对象。
 */
import { TRAIT_MAP, TraitColor, traitColorFromLevel } from '../data/trait-meta.ts';

export type TraitPresentation = {
    /** 原始名字（可能带 *） */
    name: string;
    /** 去星后的干净名字，用于显示与词条链接 */
    bareName: string;
    /** 是否为强化别名（带 *） */
    strengthened: boolean;
    /** 词条链接；没有登记时为 undefined */
    href?: string;
    /** 展示配色；undefined 表示普通特性，不染色 */
    color?: string;
    /** 顶级特性加发光 */
    glow: boolean;
    /** 地域特性（trait-meta 里带 region） */
    regional: boolean;
};

/** 发光样式：顶级特性统一用这组阴影 */
const glowShadow = (color: string) => `0 0 8px ${color}, 0 0 12px ${color}`;

/**
 * 特性名 → 展示呈现。
 * 颜色取 trait-meta 登记的强化配色，否则按词条 level 派生（1 顶级、2 专属、3 负面、其余不染色）；
 * 发光与顶级配色同源，避免有人用「level === 1」另写一份判定。
 */
export function traitPresentation(name: string, levels: Record<string, number> = {}): TraitPresentation {
    const info = TRAIT_MAP[name];
    const color = info?.color ?? traitColorFromLevel(levels[name]);
    const strengthened = name.endsWith('*');
    return {
        name,
        bareName: strengthened ? name.slice(0, -1) : name,
        strengthened,
        href: info?.link,
        color,
        glow: color === TraitColor.Ordinary,
        regional: !!info?.region
    };
}

/** 服务端用：拼成 style 属性值；不染色时返回 undefined（不输出 style 属性） */
export function traitStyleAttr(presentation: TraitPresentation): string | undefined {
    const { color, glow } = presentation;
    if (!color) return undefined;
    return `color: ${color}${glow ? `; text-shadow: ${glowShadow(color)}` : ''}`;
}

/** 浏览器端用：React 的样式对象；不染色时返回 undefined */
export function traitStyleObject(presentation: TraitPresentation): { color: string; textShadow?: string } | undefined {
    const { color, glow } = presentation;
    if (!color) return undefined;
    return glow ? { color, textShadow: glowShadow(color) } : { color };
}
