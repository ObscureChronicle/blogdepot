import { RARITY_LABELS } from './gacha-config.ts';
import type { TrophyGrade, TrophyStep, TrophyTrack } from '../utils/gacha-types.ts';

/** 奖杯阶梯的经验奖励：白 1 / 蓝 2 / 紫 5 / 橙 10 / 彩 50 */
export const TROPHY_EXP_BY_GRADE: Record<TrophyGrade, number> = {
    0: 1,
    1: 2,
    2: 5,
    3: 10,
    4: 50
};

export const TROPHY_GRADE_LABELS: Record<TrophyGrade, string> = {
    0: '白',
    1: '蓝',
    2: '紫',
    3: '橙',
    4: '彩'
};

function steps(...entries: Array<[number, TrophyGrade]>): TrophyStep[] {
    return entries.map(([goal, grade]) => ({ goal, grade }));
}

/**
 * 奖杯轨道。每条轨道的数值来自 buildTrophyStats，
 * 阶梯按当前 633 张卡池与长期游玩拟合。
 */
export const TROPHY_TRACKS: TrophyTrack[] = [
    {
        id: 'open',
        name: '开包',
        metric: 'packsOpened',
        describe: (goal) => `开启 ${goal} 个包裹`,
        steps: steps([10, 0], [50, 1], [150, 2], [300, 3], [600, 4])
    },
    {
        id: 'cards',
        name: '收藏',
        metric: 'cards',
        describe: (goal) => `收藏 ${goal} 张卡`,
        steps: steps([50, 0], [150, 1], [300, 2], [450, 3], [600, 4])
    },
    {
        id: 'level',
        name: '等级',
        metric: 'level',
        describe: (goal) => `升到 ${goal} 级`,
        steps: steps([10, 0], [30, 1], [60, 2], [100, 3], [150, 4])
    },
    {
        id: 'n',
        name: `${RARITY_LABELS.N} 收藏`,
        metric: 'n',
        describe: (goal) => `收藏 ${goal} 张${RARITY_LABELS.N}卡`,
        steps: steps([20, 0], [40, 1], [60, 2], [80, 3], [95, 4])
    },
    {
        id: 'r',
        name: `${RARITY_LABELS.R} 收藏`,
        metric: 'r',
        describe: (goal) => `收藏 ${goal} 张${RARITY_LABELS.R}卡`,
        steps: steps([5, 0], [20, 1], [50, 2], [80, 3], [100, 4])
    },
    {
        id: 'sr',
        name: `${RARITY_LABELS.SR} 收藏`,
        metric: 'sr',
        describe: (goal) => `收藏 ${goal} 张${RARITY_LABELS.SR}卡`,
        steps: steps([10, 0], [50, 1], [120, 2], [220, 3], [320, 4])
    },
    {
        id: 'ssr',
        name: `${RARITY_LABELS.SSR} 收藏`,
        metric: 'ssr',
        describe: (goal) => `收藏 ${goal} 张${RARITY_LABELS.SSR}卡`,
        steps: steps([1, 0], [5, 1], [15, 2], [30, 3], [60, 4])
    },
    {
        id: 'ur',
        name: `${RARITY_LABELS.UR} 收藏`,
        metric: 'ur',
        describe: (goal) => `收藏 ${goal} 张${RARITY_LABELS.UR}卡`,
        steps: steps([1, 0], [3, 1], [6, 2], [12, 3], [20, 4])
    },
    {
        id: 'rainbow',
        name: '五色',
        metric: 'rainbow',
        describe: (goal) => `集齐 ${goal} 种稀有度`,
        steps: steps([2, 0], [3, 1], [4, 2], [5, 4])
    },
    {
        id: 'base',
        name: '本传',
        metric: 'baseChars',
        describe: (goal) => `收藏 ${goal} 张本传人物卡`,
        steps: steps([20, 0], [80, 1], [160, 2], [250, 3], [330, 4])
    },
    {
        id: 'dlc',
        name: '星命诀',
        metric: 'dlcChars',
        describe: (goal) => `收藏 ${goal} 张星命诀人物卡`,
        steps: steps([5, 0], [20, 1], [50, 2], [80, 3], [100, 4])
    },
    {
        id: 'class',
        name: '兵种',
        metric: 'classCards',
        describe: (goal) => `收藏 ${goal} 个兵种`,
        steps: steps([5, 0], [20, 1], [50, 2], [75, 3], [95, 4])
    },
    {
        id: 'traits',
        name: '特性',
        metric: 'traits',
        describe: (goal) => `收藏 ${goal} 种特性`,
        steps: steps([10, 0], [30, 1], [60, 2], [100, 3], [150, 4])
    },
    {
        id: 'multiform',
        name: '多面',
        metric: 'multiform',
        describe: (goal) => `集齐 ${goal} 位人物的多个形态`,
        steps: steps([1, 0], [5, 1], [15, 2], [30, 3], [60, 4])
    },
    {
        id: 'peak',
        name: '极致',
        metric: 'peak',
        describe: (goal) => `拥有 ${goal} 张至少一项五维 ≥90 的卡`,
        steps: steps([1, 0], [5, 1], [20, 2], [50, 3], [100, 4])
    },
    {
        id: 'ten',
        name: '十连',
        metric: 'tenPulls',
        describe: (goal) => `开启 ${goal} 个十连求贤令`,
        steps: steps([1, 0], [5, 1], [20, 2], [50, 3], [100, 4])
    },
    {
        id: 'gold',
        name: '黄金',
        metric: 'goldPacks',
        describe: (goal) => `开启 ${goal} 个黄金求贤令`,
        steps: steps([1, 0], [5, 1], [15, 2], [30, 3], [60, 4])
    },
    {
        id: 'rare',
        name: '稀有',
        metric: 'rarePacks',
        describe: (goal) => `开启 ${goal} 个稀有或超稀有求贤令`,
        steps: steps([1, 0], [5, 1], [20, 2], [50, 3], [100, 4])
    },
    {
        id: 'twin',
        name: '双黄',
        metric: 'twin',
        describe: (goal) => `${goal} 次单包开出 2 张以上${RARITY_LABELS.SR}+`,
        steps: steps([1, 0], [5, 1], [15, 2], [30, 3], [60, 4])
    },
    {
        id: 'hot',
        name: '连红',
        metric: 'hotMax',
        describe: (goal) => `连续 ${goal} 包开出${RARITY_LABELS.R}+`,
        steps: steps([2, 0], [4, 1], [7, 2], [14, 3], [20, 4])
    },
    {
        id: 'night',
        name: '夜猫',
        metric: 'nightPacks',
        describe: (goal) => `在凌晨 0–5 点开启 ${goal} 个求贤令`,
        steps: steps([1, 0], [20, 1], [60, 2], [90, 3])
    },
    {
        id: 'dawn',
        name: '早起',
        metric: 'dawnPacks',
        describe: (goal) => `在清晨 5–8 点开启 ${goal} 个求贤令`,
        steps: steps([1, 0], [20, 1], [60, 2], [90, 3])
    },
    {
        id: 'streak',
        name: '坚持',
        metric: 'streak',
        describe: (goal) => `连续 ${goal} 天开包`,
        steps: steps([2, 0], [4, 1], [7, 2], [14, 3], [30, 4])
    },
    {
        id: 'shelf',
        name: '货架',
        metric: 'shelfClaims',
        describe: (goal) => `在货架领取 ${goal} 个求贤令`,
        steps: steps([10, 0], [40, 1], [100, 2], [250, 3], [400, 4])
    },
    {
        id: 'daily',
        name: '每日',
        metric: 'dailyClaims',
        describe: (goal) => `领取 ${goal} 次每日十连`,
        steps: steps([1, 0], [7, 1], [30, 2], [100, 3], [200, 4])
    },
    {
        id: 'gift',
        name: '补给',
        metric: 'giftPacks',
        describe: (goal) => `领取 ${goal} 个基础求贤令`,
        steps: steps([10, 0], [50, 1], [200, 2], [500, 3], [1000, 4])
    },
    {
        id: 'exchange',
        name: '兑换',
        metric: 'exchanges',
        describe: (goal) => `兑换 ${goal} 张指定卡`,
        steps: steps([1, 0], [5, 1], [20, 2], [50, 3], [100, 4])
    },
    {
        id: 'jade',
        name: '玉璧',
        metric: 'jadeEarned',
        describe: (goal) => `累计获得 ${goal} 玉璧`,
        steps: steps([10, 0], [100, 1], [500, 2], [2000, 3], [5000, 4])
    },
    {
        id: 'chests',
        name: '宝箱',
        metric: 'chestsOpened',
        describe: (goal) => `开启 ${goal} 个升级宝箱`,
        steps: steps([1, 0], [10, 1], [50, 2], [150, 3], [300, 4])
    },
    {
        id: 'kinds',
        name: '尝鲜',
        metric: 'kinds',
        describe: (goal) => `使用过 ${goal} 种包裹`,
        steps: steps([1, 0], [2, 0], [3, 1], [4, 2], [5, 3], [6, 4])
    },
    {
        id: 'favorites',
        name: '心头好',
        metric: 'favorites',
        describe: (goal) => `收藏 ${goal} 张最爱卡`,
        steps: steps([1, 0], [5, 1], [20, 2], [50, 3], [100, 4])
    },
    {
        id: 'total',
        name: '奖杯',
        metric: 'total',
        describe: (goal) => `获得 ${goal} 个奖杯`,
        steps: steps([10, 0], [30, 1], [60, 2], [100, 3], [140, 4])
    }
];

export const TROPHY_TRACK_IDS = new Set(TROPHY_TRACKS.map((track) => track.id));

export const TROPHY_TOTAL_STEPS = TROPHY_TRACKS.filter((track) => track.id !== 'total').reduce((sum, track) => sum + track.steps.length, 0);
