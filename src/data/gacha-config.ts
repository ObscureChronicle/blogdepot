import type { PackKey, Rarity } from '../utils/gacha-types.ts';

/**
 * 抽卡配置。全部是静态数据，客户端与构建期共用。
 *
 * 定档规则（用户口径）：
 * - 稀有度只看统御、武勇、智略、魅力，气运不参与；
 * - 有多形态的人物，数值最高的形态提一档（封顶 UR），其余形态降一档（下限 SR，保证 R 只留给无属性人物）。
 */

/** 四个有效属性的下标（data 顺序为 统御、气运、武勇、智略、魅力） */
export const SCORE_STAT_INDEXES = [0, 2, 3, 4] as const;

/** 基础档位阈值：四维之和 ≥ 360 为 UR，≥ 330 为 SSR，其余为 SR */
export const BASE_RARITY_THRESHOLDS = { ur: 360, ssr: 330 } as const;

/**
 * 人工覆盖表：卡号 → 稀有度。首版留空，只保留结构。
 * 例：`'bio:caocao:base:0': 'UR'`
 */
export const CARD_RARITY_OVERRIDES: Record<string, Rarity> = {};

/** 基础包（全卡池包裹）的概率，合计 100；等级不改变概率 */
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

/** 每级所需经验（固定 10，与原作一致） */
export const LEVEL_EXP = 10;

/** 每提升 10 级送 1 个黄金包 */
export const GOLD_PACK_MILESTONE = 10;

/** 抽卡记录最多保留多少条 */
export const HISTORY_LIMIT = 100;

/** 奖杯「极致」判定：五维中任意一项达到该值 */
export const PEAK_STAT_THRESHOLD = 90;

/** 升级宝箱的掉落表：基础包 60%、基础三连包 20%、稀有包 10%、超稀有包 5%、黄金包 5% */
export const CHEST_TABLE: ReadonlyArray<{ pack: PackKey; weight: number }> = [
    { pack: 'base:1', weight: 60 },
    { pack: 'base:3', weight: 20 },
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
    /** 最低可得稀有度，用于展示 */
    floor: Rarity;
    /** 十连包：第 10 张若前 9 张没有 SR+ 则补 SR+ */
    tenFloor?: boolean;
    note?: string;
}

export const PACK_TYPES: Record<PackKey, PackType> = {
    'base:1': { key: 'base:1', label: '基础求贤令', size: 1, odds: DRAW_ODDS, floor: 'N', note: '全卡池' },
    'base:3': { key: 'base:3', label: '基础三连求贤令', size: 3, odds: DRAW_ODDS, floor: 'N', note: '全卡池' },
    'base:10': { key: 'base:10', label: '基础十连求贤令', size: 10, odds: DRAW_ODDS, floor: 'N', tenFloor: true, note: '第 10 张才以上' },
    'rare:3': { key: 'rare:3', label: '稀有求贤令', size: 3, odds: { R: 50, SR: 35, SSR: 12, UR: 3 }, floor: 'R', note: '众以上' },
    'elite:3': { key: 'elite:3', label: '超稀有求贤令', size: 3, odds: { SR: 70, SSR: 25, UR: 5 }, floor: 'SR', note: '才以上' },
    'gold:1': { key: 'gold:1', label: '黄金求贤令', size: 1, odds: { SSR: 90, UR: 10 }, floor: 'SSR', note: '英以上' }
};

/** 包裹展示顺序 */
export const PACK_ORDER: PackKey[] = ['base:1', 'base:3', 'base:10', 'rare:3', 'elite:3', 'gold:1'];

/** 货架：每 30 分钟刷新 3 个包裹，按权重抽取 */
export const SHELF_PACKS: PackKey[] = ['base:3', 'rare:3', 'elite:3', 'gold:1'];
export const SHELF_WEIGHTS: Record<PackKey, number> = {
    'base:1': 0,
    'base:3': 30,
    'base:10': 0,
    'rare:3': 12,
    'elite:3': 6,
    'gold:1': 2
};
export const SHELF_OFFERS = 3;
export const SHELF_INTERVAL = 30 * 60 * 1000;

/** 基础补给：每 5 分钟 1 个基础包，最多存 6 个 */
export const BASE_GIFT_PACK: PackKey = 'base:1';
export const BASE_GIFT_INTERVAL = 5 * 60 * 1000;
export const BASE_GIFT_CAP = 6;

/** 每日可领一个基础十连包 */
export const DAILY_PACK: PackKey = 'base:10';

/** 玉璧购买随机十连包的价格 */
export const SHOP_TEN_PULL_PRICE = 100;

/** 保底：SR 10 抽、SSR 50 抽、UR 首张 50 抽、之后 80 抽 */
export const PITY = { sr: 10, ssr: 50, urFirst: 50, ur: 80 } as const;

export const TEN_PULL_SIZE = 10;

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

export const CHARACTER_LINK_LABEL = '查看人物列传';
export const CLASS_LINK_LABEL = '查看兵种词条';

/** 存档 key 与版本；旧版本存档直接回退为空存档 */
export const GACHA_SAVE_KEY = 'hohan-gacha-save';
export const GACHA_SAVE_VERSION = 4;
