import type { Rarity } from '../utils/gacha-types.ts';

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

/** 基础概率，合计 100 */
export const DRAW_ODDS: Record<Rarity, number> = {
    N: 70,
    R: 15,
    SR: 10,
    SSR: 4,
    UR: 1
};

/** 十连第 10 张的保底池：只从 SR 及以上抽取，按原概率比例归一化 */
export const TEN_PULL_FLOOR_ODDS: Record<'SR' | 'SSR' | 'UR', number> = {
    SR: 10,
    SSR: 4,
    UR: 1
};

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
    N: 3,
    R: 8,
    SR: 30,
    SSR: 150,
    UR: 600
};

export const RARITY_LABELS: Record<Rarity, string> = {
    N: 'N',
    R: 'R',
    SR: 'SR',
    SSR: 'SSR',
    UR: 'UR'
};

export const STAT_LABELS = ['统御', '气运', '武勇', '智略', '魅力'] as const;
export const SECONDARY_STAT_LABELS = ['胆识', '冷静'] as const;

export const CHARACTER_LINK_LABEL = '查看人物列传';
export const CLASS_LINK_LABEL = '查看兵种词条';

/** 存档 key 与版本；以后改结构时在这里加迁移 */
export const GACHA_SAVE_KEY = 'hohan-gacha-save';
export const GACHA_SAVE_VERSION = 1;
