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

/** 包裹类型：基础包（1 / 3 / 十连）、稀有包、超稀有包、黄金包 */
export type PackKey = 'base:1' | 'base:3' | 'base:10' | 'rare:3' | 'elite:3' | 'gold:1';

/** 跨包累计的保底计数：各值表示距离上次命中已抽的张数 */
export interface PityState {
    sr: number;
    ssr: number;
    ur: number;
    /** 是否已经抽到过 UR；首张 UR 的保底为 50，之后为 80 */
    urSeen: boolean;
}

export interface TimersState {
    /** 基础补给下一次累积的起点 */
    baseAt: number;
    /** 当前货架所属的时间片；-1 表示尚未生成 */
    shelfSlot: number;
    shelf: PackKey[];
    shelfClaimed: number[];
    /** 每日十连所属的日期键（本地时间） */
    daily: string;
    dailyClaimed: boolean;
}

/** 等级与当前等级内的经验；每级所需经验见 LEVEL_EXP */
export interface LevelState {
    lv: number;
    exp: number;
}

export interface GachaSave {
    version: 3;
    /** 卡号 → 持有数量 */
    owned: Record<string, number>;
    jade: number;
    draws: number;
    /** 各类型包裹的库存 */
    packs: Record<PackKey, number>;
    pity: PityState;
    timers: TimersState;
    level: LevelState;
    /** 尚未开启的升级宝箱 */
    chests: number;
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
