import type { GachaCardKind, GachaEdition, PackKey, Rarity } from '../utils/gacha-types.ts';
import { RARITY_ORDER } from '../utils/gacha-types.ts';

/**
 * 抽卡配置。全部是静态数据，客户端与构建期共用。
 *
 * 定档规则（用户口径）：
 * - 人物卡看胆识+冷静与特质分，见 BASE_RARITY_RULES；
 * - 特质分按特性词条的 level 累加（TRAIT_SCORE_BY_LEVEL），带 * 的强化别名按去星后的词条计；
 * - 有多形态的人物，各形态分别定档：四维之和最高的形态保留原档，其余形态只有算成奇时降到英，其他档位不变；
 * - 兵种固定 N，无属性人物固定 R。
 */

/** 四个有效属性的下标（data 顺序为 统御、气运、武勇、智略、魅力）；只用来挑多形态人物里数值最高的形态 */
export const SCORE_STAT_INDEXES = [0, 2, 3, 4] as const;

/** 特质分：顶级（level 1）5 分、专属（level 2）3 分、负面（level 3）0.5 分 */
export const TRAIT_SCORE_BY_LEVEL: Record<number, number> = { 1: 5, 2: 3, 3: 0.5 };

/** 没有设置 level 的普通特性 */
export const TRAIT_SCORE_DEFAULT = 1;

/** 带 * 的强化别名（豪桀*、辅弼* 等）不设 level，计分时按专属算 */
export const TRAIT_SCORE_ENHANCED = TRAIT_SCORE_BY_LEVEL[2];

export interface RarityCondition {
    /** 胆识+冷静的下限 */
    secondary: number;
    /** 特质分的下限 */
    traits: number;
}

export interface RarityRule {
    rarity: Rarity;
    /** 满足其中任意一条即命中该档 */
    conditions: RarityCondition[];
}

/** 人物卡定档条件，从高到低排列；都不满足时为 R */
export const BASE_RARITY_RULES: RarityRule[] = [
    {
        rarity: 'UR',
        conditions: [
            { secondary: 16, traits: 5 },
            { secondary: 13, traits: 6 }
        ]
    },
    {
        rarity: 'SSR',
        conditions: [
            { secondary: 13, traits: 4 },
            { secondary: 10, traits: 5 }
        ]
    },
    { rarity: 'SR', conditions: [{ secondary: 10, traits: 2 }] }
];

/**
 * 人工覆盖表：卡号 → 稀有度。首版留空，只保留结构。
 * 例：`'bio:caocao:base:0': 'UR'`
 */
export const CARD_RARITY_OVERRIDES: Record<string, Rarity> = {};

/** 不计入卡池的兵种词条 slug：长虫、城门不参与抽卡 */
export const EXCLUDED_CLASS_SLUGS: ReadonlySet<string> = new Set(['changchong', 'chengmen']);

/** 下品（全卡池包裹）的概率，合计 100；等级不改变概率 */
export const DRAW_ODDS: Record<Rarity, number> = {
    N: 70,
    R: 15,
    SR: 10,
    SSR: 4,
    UR: 1
};

/** 每张卡给的经验：N 1 / R 2 / SR 5 / SSR 10 / UR 50，重复卡同样计算 */
export const EXP_BY_RARITY: Record<Rarity, number> = {
    N: 1,
    R: 2,
    SR: 5,
    SSR: 10,
    UR: 50
};

/** 升级经验系数：升到下一级所需经验 = 当前等级 × 该系数（1 级 2 点、2 级 4 点，依次递增） */
export const LEVEL_EXP_FACTOR = 2;

/** 每提升 10 级送 1 个逸群 */
export const GOLD_PACK_MILESTONE = 10;

/** 抽卡记录最多保留多少条 */
export const HISTORY_LIMIT = 100;

/** 奖杯「极致」判定：五维中任意一项达到该值 */
export const PEAK_STAT_THRESHOLD = 90;

/** 清议的掉落表：下品 80%、中品 10%、上品 5%、逸群 5% */
export const CHEST_TABLE: ReadonlyArray<{ pack: PackKey; weight: number }> = [
    { pack: 'base:3', weight: 80 },
    { pack: 'rare:3', weight: 10 },
    { pack: 'elite:3', weight: 5 },
    { pack: 'gold:1', weight: 5 }
];

export interface PackType {
    key: PackKey;
    label: string;
    /** 一包开出几张 */
    size: number;
    /** 各稀有度权重；未列出的档位不会出现 */
    odds: Partial<Record<Rarity, number>>;
    note?: string;
}

export const PACK_TYPES: Record<PackKey, PackType> = {
    'base:3': { key: 'base:3', label: '下品', size: 3, odds: DRAW_ODDS, note: '全卡池' },
    'rare:3': { key: 'rare:3', label: '中品', size: 3, odds: { R: 50, SR: 35, SSR: 12, UR: 3 }, note: '众以上' },
    'elite:3': { key: 'elite:3', label: '上品', size: 3, odds: { SR: 70, SSR: 25, UR: 5 }, note: '才以上' },
    'gold:1': { key: 'gold:1', label: '逸群', size: 1, odds: { SSR: 90, UR: 10 }, note: '英以上' }
};

/** 包裹展示顺序 */
export const PACK_ORDER: PackKey[] = ['base:3', 'rare:3', 'elite:3', 'gold:1'];

/** 货架：每 30 分钟刷新 3 个包裹，按权重抽取 */
export const SHELF_PACKS: PackKey[] = ['base:3', 'rare:3', 'elite:3', 'gold:1'];
export const SHELF_WEIGHTS: Record<PackKey, number> = {
    'base:3': 30,
    'rare:3': 12,
    'elite:3': 6,
    'gold:1': 2
};
export const SHELF_OFFERS = 3;
export const SHELF_INTERVAL = 30 * 60 * 1000;

/** 举孝廉：每 5 分钟 1 个下品，最多存 6 个 */
export const BASE_GIFT_PACK: PackKey = 'base:3';
export const BASE_GIFT_INTERVAL = 5 * 60 * 1000;
export const BASE_GIFT_CAP = 6;

/** 每日可领一个中品 */
export const DAILY_PACK: PackKey = 'rare:3';

/** 玉璧购买一个中品的价格（与每日领取的是同一种） */
export const SHOP_PACK_PRICE = 100;

/** 保底：SR 10 抽、SSR 50 抽、UR 首张 50 抽、之后 80 抽 */
export const PITY = { sr: 10, ssr: 50, urFirst: 50, ur: 80 } as const;

/** 重复卡返还的玉璧 */
export const DUPLICATE_JADE: Record<Rarity, number> = {
    N: 1,
    R: 2,
    SR: 5,
    SSR: 20,
    UR: 100
};

/** 玉璧兑换指定卡的价格 */
export const EXCHANGE_PRICE: Record<Rarity, number> = {
    N: 10,
    R: 25,
    SR: 80,
    SSR: 250,
    UR: 800
};

export const RARITY_LABELS: Record<Rarity, string> = {
    N: '庸',
    R: '众',
    SR: '才',
    SSR: '英',
    UR: '奇'
};

export const STAT_LABELS = ['统御', '气运', '武勇', '智略', '魅力'] as const;
export const SECONDARY_STAT_LABELS = ['胆识', '冷静'] as const;

/** 图鉴 / 兑换页筛选下拉的选项；各页面只负责选中值，选项与文案集中在这里 */
export type FilterOption<T extends string> = { value: T; label: string };

/** 稀有度筛选项：图鉴按 N → UR 升序 */
export const RARITY_FILTER_OPTIONS: FilterOption<Rarity | 'all'>[] = [
    { value: 'all', label: '全部' },
    ...RARITY_ORDER.map((rarity) => ({ value: rarity, label: RARITY_LABELS[rarity] }))
];

/** 兑换页按高稀有度优先排列 */
export const RARITY_FILTER_OPTIONS_DESC: FilterOption<Rarity | 'all'>[] = [
    { value: 'all', label: '全部' },
    ...[...RARITY_ORDER].reverse().map((rarity) => ({ value: rarity, label: RARITY_LABELS[rarity] }))
];

export const EDITION_FILTER_OPTIONS: FilterOption<GachaEdition | 'all'>[] = [
    { value: 'all', label: '全部' },
    { value: 'base', label: '本传' },
    { value: 'dlc', label: '星命诀' }
];

export const KIND_FILTER_OPTIONS: FilterOption<GachaCardKind | 'all'>[] = [
    { value: 'all', label: '全部' },
    { value: 'character', label: '人物' },
    { value: 'class', label: '兵种' }
];

export const OWNERSHIP_FILTER_OPTIONS: FilterOption<'all' | 'owned' | 'unowned'>[] = [
    { value: 'all', label: '全部' },
    { value: 'owned', label: '已收集' },
    { value: 'unowned', label: '未收集' }
];

export const SORT_FILTER_OPTIONS: FilterOption<'name' | 'rarity'>[] = [
    { value: 'name', label: '名称' },
    { value: 'rarity', label: '稀有度' }
];

export const CHARACTER_LINK_LABEL = '查看人物列传';
export const CLASS_LINK_LABEL = '查看兵种词条';

/** 存档 key 与版本；旧版本存档直接回退为空存档 */
export const GACHA_SAVE_KEY = 'hohan-gacha-save';
export const GACHA_SAVE_VERSION = 4;
