// 本传地形数据：由 SRPG Studio 工程文件（.srpgs）的地形数据库整理而来。
//
// - 以「地形标识」图块组为准；其余图块组独有的地形一并收录，`source` 记录取值来源（图块组#地形 ID）。
// - 城墙类按 城阶 / 城墙（可通行）/ 墙壁（不可通行）三分，取自「城墙」图块组。
// - 「大川」为特例：取水域图块组（!3海）的数值（贼兵 +50、民兵可通行），不取「地形标识」组的全兵种不可通行。
// - 移动类型只保留 1 号步兵、3 号骑兵、5 号民兵、8 号器械，其余在游戏中已废弃。

/** 地形克度（custom parameter 的 pow_0~7）对应的兵种，顺序即数组下标。 */
export const TERRAIN_UNIT_TYPES = ['贼兵', '刀兵', '矛兵', '弓兵', '刀骑兵', '矛骑兵', '弓骑兵', '器械'] as const;

/** 移动消耗对应的移动类型，顺序即数组下标。 */
export const TERRAIN_MOVE_TYPES = ['步兵', '骑兵', '民兵', '器械'] as const;

/** 汉文化地域特性（pow_10~17）：持有该特性的将领在此地形获得额外克度。 */
export type TerrainRegion = '中原' | '巴蜀' | '荆扬' | '河北' | '关中' | '雍凉' | '幽并' | '青徐';

type UnitBonus = readonly [number, number, number, number, number, number, number, number];
type MoveCost = readonly [number | null, number | null, number | null, number | null];

export interface Terrain {
    name: string;
    /** 守备加值 */
    defense: number;
    /** 地形克度（%），按 TERRAIN_UNIT_TYPES 顺序；省略表示全为 0 */
    unitBonus?: UnitBonus;
    /** 地域特性的额外克度（%），只列非零项 */
    regionBonus?: Partial<Record<TerrainRegion, number>>;
    /** 地形标注（effectRemarks），如「高地」「恢复伤兵」 */
    remarks?: readonly string[];
    /** 每回合兵力变化比率（%）：正数为伤兵恢复，负数为兵力损伤 */
    rate?: number;
    /** 移动消耗，按 TERRAIN_MOVE_TYPES 顺序；null 为不可通行 */
    moveCost: MoveCost;
    /** 数据来源：图块组#地形 ID */
    source: string;
}

export interface TerrainGroup {
    title: string;
    terrains: readonly Terrain[];
}

export const TERRAIN_GROUPS: readonly TerrainGroup[] = [
    {
        title: '平地',
        terrains: [
            { name: '平原', defense: 0, unitBonus: [0, 0, 0, 0, 10, 10, 10, 0], moveCost: [1, 1, 1, 1], source: '地形标识#1' },
            { name: '草道', defense: 0, unitBonus: [0, 0, 0, 0, 10, 10, 10, 5], moveCost: [1, 1, 1, 1], source: '地形标识#3' },
            { name: '沙道', defense: 0, moveCost: [1, 1, 1, 1], source: '地形标识#4' },
            { name: '道路', defense: 0, moveCost: [1, 1, 1, 1], source: '基础地形#1' },
            { name: '驰道', defense: -5, unitBonus: [0, 0, 0, 0, 10, 10, 10, 15], moveCost: [1, 1, 1, 1], source: '地面なじませ1透明#1' },
            { name: '田地', defense: 20, unitBonus: [40, 0, 0, 0, -10, -10, -10, -10], moveCost: [1, 2, 2, 2], source: 'フィールド自然まとめ1#0' },
            { name: '荒漠', defense: 0, unitBonus: [10, 0, 0, 0, 0, 0, 0, 0], moveCost: [1, 1, 1, 1], source: '地形标识#14' },
            { name: '沙漠', defense: -10, unitBonus: [0, -10, -10, -10, -5, -5, -5, 0], moveCost: [2, 2, 1, 2], source: '地面なじませ1透明#4' },
            { name: '沙丘', defense: 0, moveCost: [1, 1, 1, 1], source: '地形标识#13' },
            { name: '遗迹', defense: 0, moveCost: [1, 1, 1, 1], source: '地形标识#15' }
        ]
    },
    {
        title: '林地',
        terrains: [
            { name: '林地', defense: 20, unitBonus: [30, 20, 20, 20, -20, -20, -10, -20], moveCost: [2, 3, 2, 2], source: '地形标识#5' },
            { name: '疏林', defense: 13, unitBonus: [30, 20, 20, 20, -20, -20, -10, -20], moveCost: [2, 3, 2, 2], source: '地形标识#22' },
            { name: '密林', defense: 25, unitBonus: [30, 20, 20, 20, -20, -20, -10, -20], moveCost: [2, 3, 2, 2], source: '地形标识#23' }
        ]
    },
    {
        title: '山地',
        terrains: [
            { name: '丘陵', defense: -7, unitBonus: [30, 0, 0, 0, -25, -25, -12, 0], remarks: ['高地'], moveCost: [2, 3, 1, 2], source: '地形标识#21' },
            { name: '山地', defense: -10, unitBonus: [30, 0, 0, 0, -30, -30, -15, 0], remarks: ['高地'], moveCost: [2, 3, 1, 2], source: '地形标识#2' },
            { name: '高山', defense: 0, moveCost: [null, null, null, null], source: '基础地形#7' },
            { name: '危岩', defense: -40, moveCost: [null, null, null, null], source: '地形标识#7' },
            { name: '悬崖', defense: 0, moveCost: [null, null, null, null], source: '地形标识#12' },
            { name: '沙崖', defense: 0, remarks: ['高地'], moveCost: [1, 1, 1, 1], source: '地形标识#19' },
            { name: '沙崖墙', defense: 0, moveCost: [null, null, null, null], source: '地形标识#20' }
        ]
    },
    {
        title: '雪地',
        terrains: [
            { name: '雪原', defense: -5, unitBonus: [20, 0, 0, 0, -15, -15, -10, -5], moveCost: [1, 2, 1, 2], source: '地形标识#29' },
            { name: '雪道', defense: 0, unitBonus: [0, 0, 0, 0, 10, 10, 10, 0], moveCost: [1, 1, 1, 1], source: '地形标识#32' },
            { name: '雪林', defense: 10, unitBonus: [20, 10, 10, 10, -25, -25, -15, -15], moveCost: [2, 3, 2, 2], source: '地形标识#24' },
            { name: '疏林（雪）', defense: 6, unitBonus: [20, 10, 10, 10, -25, -25, -15, -15], moveCost: [2, 3, 2, 2], source: '地形标识#30' },
            { name: '雪森', defense: 10, unitBonus: [20, 10, 10, 10, -25, -25, -15, -15], moveCost: [2, 3, 2, 2], source: 'フィールド自然まとめ1#7' },
            { name: '雪山', defense: -13, unitBonus: [30, 0, 0, 0, -35, -35, -20, 0], remarks: ['高地'], moveCost: [2, 3, 1, 2], source: '地形标识#31' },
            { name: '雪岩', defense: -40, moveCost: [null, null, null, null], source: 'フィールド自然まとめ1#9' }
        ]
    },
    {
        title: '水域',
        terrains: [
            { name: '河流', defense: 0, moveCost: [null, null, null, null], source: '地形标识#6' },
            { name: '大川', defense: 0, unitBonus: [50, 0, 0, 0, 0, 0, 0, 0], moveCost: [null, null, 3, null], source: '!3海#1' },
            { name: '浅滩', defense: -15, unitBonus: [0, -10, -10, -10, -15, -15, -15, 0], moveCost: [2, 2, 2, 2], source: '地面なじませ1透明#5' },
            { name: '沼地', defense: -15, unitBonus: [-10, -30, -30, -25, -40, -40, -35, -40], moveCost: [3, 4, 1, 4], source: '地形#1' },
            { name: '桥', defense: 0, moveCost: [1, 1, 1, 1], source: '地形标识#11' },
            { name: '浮桥', defense: -10, unitBonus: [0, 0, 0, 0, -30, -30, -30, -20], regionBonus: { 荆扬: 10 }, moveCost: [1, 1, 1, 1], source: '砦#2' },
            { name: '堤坝', defense: 0, moveCost: [null, null, null, null], source: '地形标识#28' },
            { name: '船只', defense: -20, unitBonus: [0, 0, 0, 0, -50, -50, -50, 0], regionBonus: { 荆扬: 20 }, moveCost: [2, 3, 1, 2], source: '砦#3' },
            { name: '船帆', defense: 0, moveCost: [null, null, null, null], source: '砦#4' }
        ]
    },
    {
        title: '城池与建筑',
        terrains: [
            { name: '城内', defense: 0, unitBonus: [0, 0, 0, 0, -5, -5, -5, 0], moveCost: [1, 1, 1, 1], source: '地形标识#8' },
            { name: '市区', defense: 0, moveCost: [1, 1, 1, 1], source: '雪#6' },
            { name: '民房', defense: 5, unitBonus: [10, 5, 5, 5, -10, -10, -10, -5], moveCost: [1, 2, 1, 2], source: '地形标识#16' },
            { name: '城阶', defense: 15, moveCost: [1, null, 1, 1], source: '城墙#0' },
            { name: '城墙（可通行）', defense: 20, remarks: ['高地'], moveCost: [1, null, null, 1], source: '城墙#1' },
            { name: '墙壁（不可通行）', defense: 0, moveCost: [null, null, null, null], source: '城墙#2' },
            { name: '宫墙', defense: 0, moveCost: [null, null, null, null], source: 'RTP改変補足1#3' },
            { name: '关卡（城楼）', defense: 25, remarks: ['高地'], moveCost: [1, 1, 1, 1], source: '地形标识#17' },
            { name: '关卡（墙体）', defense: 25, moveCost: [null, null, null, null], source: '地形标识#18' },
            { name: '砦', defense: 0, moveCost: [null, null, null, null], source: '地形标识#27' },
            {
                name: '据点',
                defense: 15,
                unitBonus: [20, 20, 20, 20, 20, 20, 20, 20],
                remarks: ['恢复伤兵'],
                rate: 10,
                moveCost: [1, 1, 1, 1],
                source: '地形标识#25'
            },
            {
                name: '据点（魏）',
                defense: 15,
                unitBonus: [20, 20, 20, 20, 20, 20, 20, 20],
                remarks: ['恢复伤兵'],
                rate: 10,
                moveCost: [1, 1, 1, 1],
                source: '据点#2'
            },
            {
                name: '据点（蜀）',
                defense: 15,
                unitBonus: [20, 20, 20, 20, 20, 20, 20, 20],
                remarks: ['恢复伤兵'],
                rate: 10,
                moveCost: [1, 1, 1, 1],
                source: '据点#3'
            }
        ]
    },
    {
        title: '特殊',
        terrains: [
            {
                name: '火',
                defense: -30,
                unitBonus: [0, -30, -30, -30, -50, -50, -50, -80],
                remarks: ['造成兵力损伤'],
                rate: -7,
                moveCost: [3, 3, 3, 3],
                source: '!3#アニメ炎c1#0'
            }
        ]
    }
];
