/** 抽卡小游戏的共享类型；客户端与服务端都能安全导入。 */

export const RARITY_ORDER = ['N', 'R', 'SR', 'SSR', 'UR'] as const;
export type Rarity = (typeof RARITY_ORDER)[number];

export type GachaCardKind = 'character' | 'class';
export type GachaEdition = 'base' | 'dlc';

/** /gacha/cards.json 里的一张卡；构建时由人物、兵种词条生成 */
export interface GachaCard {
    /** 卡号：bio:<slug>:base:<序号> / bio:<slug>:dlc / bio:<slug>:none / class:<slug> */
    id: string;
    kind: GachaCardKind;
    rarity: Rarity;
    name: string;
    /** 形态名、星命诀或兵种类型 */
    subtitle?: string;
    edition?: GachaEdition;
    /** 对应词条地址，构建时生成，结尾带斜杠 */
    href: string;
    /** 五维：[统御, 气运, 武勇, 智略, 魅力] */
    data?: number[];
    /** [胆识, 冷静] */
    data2?: number[];
    traits?: string[];
    classNames?: string[];
    /** 仅兵种卡 */
    description?: string;
    /** 构建时算好的拼音排序键，客户端不再打包 pinyin-pro */
    sortKey: string;
}

export interface GachaSave {
    version: 1;
    /** 卡号 → 持有数量 */
    owned: Record<string, number>;
    jade: number;
    draws: number;
}

export interface DrawOutcome {
    card: GachaCard;
    duplicate: boolean;
    jadeGained: number;
}

export interface DrawResult {
    save: GachaSave;
    outcomes: DrawOutcome[];
}

export interface GachaData {
    cards: GachaCard[];
}
