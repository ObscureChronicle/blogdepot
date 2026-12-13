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
    /** 特性名 → 词条 level（1 顶级、2 专属、3 负面）；只列本卡带 level 的特性，卡面上色用 */
    traitLevels?: Record<string, number>;
    classNames?: string[];
    /** 仅兵种卡 */
    description?: string;
    /** 构建时算好的拼音排序键，客户端不再打包 pinyin-pro */
    sortKey: string;
}

/** 包裹类型：下品（3 张）、中品（3 张）、上品（3 张）、逸群（1 张） */
export type PackKey = 'base:3' | 'rare:3' | 'elite:3' | 'gold:1';

/** 跨包累计的保底计数：各值表示距离上次命中已抽的张数 */
export interface PityState {
    sr: number;
    ssr: number;
    ur: number;
    /** 是否已经抽到过 UR；首张 UR 的保底为 50，之后为 80 */
    urSeen: boolean;
}

export interface TimersState {
    /** 举孝廉下一次累积的起点 */
    baseAt: number;
    /** 当前货架所属的时间片；-1 表示尚未生成 */
    shelfSlot: number;
    shelf: PackKey[];
    shelfClaimed: number[];
    /** 每日求贤令所属的日期键（本地时间） */
    daily: string;
    dailyClaimed: boolean;
}

/** 等级与当前等级内的经验；升到下一级所需经验见 `expToNextLevel`（当前等级 × 2） */
export interface LevelState {
    lv: number;
    exp: number;
}

/** 一条抽卡记录，只保留最近若干条 */
export interface DrawHistoryEntry {
    cardId: string;
    rarity: Rarity;
    pack: PackKey;
    at: number;
}

/** 历史计数；奖杯与记录页读取这些值 */
export interface GachaStats {
    packsOpened: number;
    packCounts: Record<PackKey, number>;
    rarityPulls: Record<Rarity, number>;
    /** 开出 3 张的求贤令数量；沿用旧字段名，避免旧存档失效 */
    tenPulls: number;
    goldPacks: number;
    rarePacks: number;
    twin: number;
    /** 当前连续开出 R+ 的包数 */
    hot: number;
    hotMax: number;
    nightPacks: number;
    dawnPacks: number;
    streak: number;
    /** 最近一次开包的本地日期键 */
    lastPackDay: string;
    shelfClaims: number;
    dailyClaims: number;
    giftPacks: number;
    exchanges: number;
    jadeEarned: number;
    chestsOpened: number;
}

export type TrophyGrade = 0 | 1 | 2 | 3 | 4;

export interface TrophyStep {
    goal: number;
    grade: TrophyGrade;
}

/** 奖杯统计；每个奖杯阶梯读取其中一个数值 */
export interface TrophyStats {
    packsOpened: number;
    cards: number;
    level: number;
    n: number;
    r: number;
    sr: number;
    ssr: number;
    ur: number;
    rainbow: number;
    baseChars: number;
    dlcChars: number;
    classCards: number;
    traits: number;
    multiform: number;
    peak: number;
    tenPulls: number;
    goldPacks: number;
    rarePacks: number;
    twin: number;
    hotMax: number;
    nightPacks: number;
    dawnPacks: number;
    streak: number;
    shelfClaims: number;
    dailyClaims: number;
    giftPacks: number;
    exchanges: number;
    jadeEarned: number;
    chestsOpened: number;
    kinds: number;
    favorites: number;
    total: number;
}

export interface TrophyTrack {
    id: string;
    name: string;
    metric: keyof TrophyStats;
    describe: (goal: number) => string;
    /** 稀有度轨道：里程视图把描述拆成「收集 N 位」+ 等级字 + 「级人才」，等级字按此上色 */
    rarity?: Rarity;
    steps: TrophyStep[];
}

export type TrophySeen = Record<string, number>;

export interface TrophyGain {
    trackId: string;
    name: string;
    goal: number;
    grade: TrophyGrade;
    exp: number;
}

export interface GachaSave {
    version: 4;
    /** 卡号 → 持有数量 */
    owned: Record<string, number>;
    jade: number;
    draws: number;
    /** 各类型包裹的库存 */
    packs: Record<PackKey, number>;
    pity: PityState;
    timers: TimersState;
    level: LevelState;
    /** 尚未开启的清议 */
    chests: number;
    stats: GachaStats;
    /** 收藏的卡号 */
    favorites: string[];
    /** 最近抽卡记录，新的在后 */
    history: DrawHistoryEntry[];
    /** 各奖杯轨道已领取的阶梯数 */
    trophies: TrophySeen;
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
