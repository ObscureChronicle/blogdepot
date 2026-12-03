// 据点设施出售的物品，照录游戏工程文件的商店数据（各章节据点的军械所、军令所、校场等）。
// - 地图编号是工程文件中的地图 ID，名称与对应关卡词条见 BATTLE_MAPS；未做关卡词条的地图 stage 留空。
// - 工程文件中还有地图 64、65 出现在终章部分设施的出现地图里，但无法确定是哪一关，暂不收录；
//   地图列表为 -1（不与任何关卡绑定）的「补给站」也未收录。
// - 军功所与「功勋」版校场用功勋兑换，merit 为所需功勋；其余设施按物品价格用金钱购买。
// - stock 为每次出现时的限购数量，省略表示不限；maps 为仅在其中出现的地图；conditional 表示另有出现条件。

export interface BattleMap {
    id: number;
    name: string;
    chapter: string;
    /** 本传关卡词条 slug（src/content/projects/stage/），没有词条时省略 */
    stage?: string;
}

/** 按游戏内地图列表的顺序排列 */
export const BATTLE_MAPS: readonly BattleMap[] = [
    { id: 0, name: '蓼城之战', chapter: '序章', stage: 'stage_01' },
    { id: 1, name: '荥阳之战', chapter: '序章', stage: 'stage_02' },
    { id: 2, name: '濮阳之战（一）', chapter: '序章', stage: 'stage_03' },
    { id: 3, name: '黑山之战', chapter: '序章', stage: 'stage_04' },
    { id: 5, name: '寿张之战', chapter: '第一章', stage: 'stage_05' },
    { id: 6, name: '鄄城守卫战', chapter: '第一章', stage: 'stage_06' },
    { id: 7, name: '濮阳之战（二）', chapter: '第一章', stage: 'stage_07' },
    { id: 10, name: '平阳之战', chapter: '第一章', stage: 'stage_08' },
    { id: 24, name: '濮阳之战（三）', chapter: '第一章' },
    { id: 11, name: '小沛之战', chapter: '第一章', stage: 'stage_09' },
    { id: 12, name: '下邳之战', chapter: '第一章', stage: 'stage_10' },
    { id: 13, name: '北海之战', chapter: '第一章', stage: 'stage_11' },
    { id: 14, name: '蓼城之战（二）', chapter: '第一章', stage: 'stage_12' },
    { id: 15, name: '官渡之战', chapter: '第一章', stage: 'stage_13' },
    { id: 16, name: '仓亭之战', chapter: '第一章' },
    { id: 18, name: '黎阳之战', chapter: '第一章' },
    { id: 19, name: '邯郸之战', chapter: '第一章', stage: 'stage_14' },
    { id: 20, name: '邺城之战', chapter: '第一章', stage: 'stage_15' },
    { id: 21, name: '南皮之战', chapter: '第一章', stage: 'stage_16' },
    { id: 22, name: '壶关之战', chapter: '第一章' },
    { id: 23, name: '白狼山之战', chapter: '第一章', stage: 'stage_17' },
    { id: 25, name: '襄阳突袭战', chapter: '第二章', stage: 'stage_18' },
    { id: 4, name: '长坂坡之战', chapter: '第二章', stage: 'stage_19' },
    { id: 26, name: '赤壁救援战', chapter: '第二章', stage: 'stage_20' },
    { id: 27, name: '汉中之战（一）', chapter: '第二章', stage: 'stage_21' },
    { id: 28, name: '潼关之战（上）', chapter: '第二章', stage: 'stage_22' },
    { id: 29, name: '潼关之战（下）', chapter: '第二章', stage: 'stage_23' },
    { id: 30, name: '安定之战', chapter: '第二章' },
    { id: 31, name: '武功之战', chapter: '第二章', stage: 'stage_24' },
    { id: 32, name: '冀城争夺战', chapter: '第二章', stage: 'stage_25' },
    { id: 33, name: '兴国之战（二）', chapter: '第二章' },
    { id: 35, name: '汉中之战（二）', chapter: '第二章', stage: 'stage_26' },
    { id: 36, name: '定军山之战', chapter: '第二章', stage: 'stage_27' },
    { id: 37, name: '玉门关之战', chapter: '第二章', stage: 'stage_28' },
    { id: 38, name: '天水之战（一）', chapter: '第二章', stage: 'stage_29' },
    { id: 39, name: '天水之战（二）', chapter: '第三章', stage: 'stage_30' },
    { id: 40, name: '汉中之战（三）', chapter: '第三章', stage: 'stage_31' },
    { id: 47, name: '西平平叛战', chapter: '第三章', stage: 'stage_31ex' },
    { id: 41, name: '南郑守卫战', chapter: '第三章', stage: 'stage_32' },
    { id: 43, name: '阴平之战', chapter: '第三章', stage: 'stage_33' },
    { id: 45, name: '阳平关之战', chapter: '第三章', stage: 'stage_34' },
    { id: 46, name: '绵竹关之战', chapter: '第三章', stage: 'stage_35' },
    { id: 48, name: '成都攻略战', chapter: '第三章', stage: 'stage_36' },
    { id: 44, name: '剑阁包围战', chapter: '第三章' },
    { id: 49, name: '南中征伐战', chapter: '第三章', stage: 'stage_37ex' },
    { id: 51, name: '夷陵之战', chapter: '第三章', stage: 'stage_37' },
    { id: 42, name: '骆谷之役', chapter: '第三章', stage: 'stage_38' },
    { id: 52, name: '襄阳潜袭战', chapter: '第三章', stage: 'stage_39' },
    { id: 57, name: '骆谷解围战', chapter: '第三章', stage: 'stage_39ex' },
    { id: 53, name: '襄阳驰援战', chapter: '第三章', stage: 'stage_40' },
    { id: 54, name: '武功之战（二）', chapter: '终章', stage: 'stage_41' },
    { id: 55, name: '陈仓之战', chapter: '终章', stage: 'stage_42' },
    { id: 56, name: '天水之战（三）', chapter: '终章', stage: 'stage_43' },
    { id: 58, name: '秭归救援战', chapter: '终章', stage: 'stage_44ex' },
    { id: 59, name: '成都平叛战', chapter: '终章', stage: 'stage_44' },
    { id: 60, name: '淮南之乱', chapter: '终章', stage: 'stage_45ex' },
    { id: 61, name: '冀城夺还战', chapter: '终章' },
    { id: 62, name: '洛阳之变', chapter: '终章', stage: 'stage_45' },
    { id: 63, name: '武威决死战', chapter: '终章', stage: 'stage_46' }
];

export type ShopItemKind = 'weapon' | 'item';

export interface ShopEntry {
    kind: ShopItemKind;
    name: string;
    stock?: number;
    merit?: number;
    maps?: readonly number[];
    conditional?: boolean;
}

export interface Shop {
    facility: string;
    /** 用功勋兑换（军功所、功勋版校场） */
    merit?: boolean;
    maps: readonly number[];
    entries: readonly ShopEntry[];
}

export const SHOPS: readonly Shop[] = [
    {
        facility: '军械所',
        maps: [0, 1, 2],
        entries: [
            { kind: 'weapon', name: '铜剑', stock: 2 },
            { kind: 'weapon', name: '短矛', stock: 2 },
            { kind: 'weapon', name: '短戈', stock: 2 },
            { kind: 'item', name: '箭橐', stock: 1 },
            { kind: 'weapon', name: '短弓', stock: 2 }
        ]
    },
    {
        facility: '军械所',
        maps: [3, 5],
        entries: [
            { kind: 'weapon', name: '铜剑' },
            { kind: 'weapon', name: '短弓' },
            { kind: 'weapon', name: '短戈' },
            { kind: 'weapon', name: '长弓' },
            { kind: 'weapon', name: '短矛' },
            { kind: 'item', name: '箭橐' }
        ]
    },
    {
        facility: '军械所',
        maps: [6, 7, 10, 24, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23],
        entries: [
            { kind: 'weapon', name: '铁剑' },
            { kind: 'weapon', name: '短弓' },
            { kind: 'weapon', name: '短戟' },
            { kind: 'weapon', name: '长弓' },
            { kind: 'weapon', name: '短矛' },
            { kind: 'item', name: '箭橐' },
            { kind: 'item', name: '大箭橐' },
            { kind: 'weapon', name: '手戟' }
        ]
    },
    {
        facility: '军备所',
        maps: [21, 22, 23],
        entries: [{ kind: 'weapon', name: '长弓' }]
    },
    {
        facility: '军令所',
        maps: [3, 5, 6, 7, 10],
        entries: [
            { kind: 'item', name: '鼓' },
            { kind: 'item', name: '鉦' }
        ]
    },
    {
        facility: '军令所',
        maps: [11, 12, 13, 14],
        entries: [
            { kind: 'item', name: '鼓' },
            { kind: 'item', name: '鉦' },
            { kind: 'item', name: '旌' }
        ]
    },
    {
        facility: '军令所',
        maps: [15, 16, 18, 19, 20, 21, 22],
        entries: [
            { kind: 'item', name: '鼓' },
            { kind: 'item', name: '鉦' },
            { kind: 'item', name: '旌' }
        ]
    },
    {
        facility: '军令所',
        maps: [23],
        entries: [
            { kind: 'item', name: '鼓' },
            { kind: 'item', name: '鉦' },
            { kind: 'item', name: '旌' },
            { kind: 'item', name: '角' }
        ]
    },
    {
        facility: '军粮所',
        maps: [2, 3, 5, 6, 7],
        entries: [{ kind: 'item', name: '小军粮', stock: 7 }]
    },
    {
        facility: '军粮所',
        maps: [10, 24, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22],
        entries: [
            { kind: 'item', name: '小军粮' },
            { kind: 'item', name: '中军粮' },
            { kind: 'item', name: '伤药' }
        ]
    },
    {
        facility: '攻城器械所',
        maps: [13, 14, 15, 16, 18, 19, 20, 21, 22, 23],
        entries: [
            { kind: 'weapon', name: '轻型发石车' },
            { kind: 'item', name: '石弹包' }
        ]
    },
    {
        facility: '军械所',
        maps: [25, 4, 26, 27, 28, 29],
        entries: [
            { kind: 'weapon', name: '铁刀' },
            { kind: 'weapon', name: '长弓' },
            { kind: 'weapon', name: '铍' },
            { kind: 'weapon', name: '良弓' },
            { kind: 'weapon', name: '小弩' },
            { kind: 'weapon', name: '铁矛' },
            { kind: 'item', name: '箭橐' },
            { kind: 'item', name: '矢囊' },
            { kind: 'item', name: '大箭橐' },
            { kind: 'item', name: '大矢囊' },
            { kind: 'weapon', name: '手戟' },
            { kind: 'weapon', name: '短刀' }
        ]
    },
    {
        facility: '军械所',
        maps: [30, 31, 32, 33, 35, 36, 37, 38],
        entries: [
            { kind: 'weapon', name: '铁刀' },
            { kind: 'weapon', name: '长弓' },
            { kind: 'weapon', name: '铍' },
            { kind: 'weapon', name: '良弓' },
            { kind: 'weapon', name: '小弩' },
            { kind: 'weapon', name: '长矛' },
            { kind: 'weapon', name: '两刃矛' },
            { kind: 'item', name: '箭橐' },
            { kind: 'item', name: '矢囊' },
            { kind: 'item', name: '大箭橐' },
            { kind: 'item', name: '大矢囊' },
            { kind: 'weapon', name: '手戟' },
            { kind: 'weapon', name: '短刀' }
        ]
    },
    {
        facility: '军备所',
        maps: [25, 4, 26, 27, 28, 29],
        entries: [{ kind: 'weapon', name: '长弓' }]
    },
    {
        facility: '军备所',
        maps: [30, 31, 32, 33, 35, 36, 37, 38],
        entries: [{ kind: 'weapon', name: '长弓' }]
    },
    {
        facility: '军令所',
        maps: [25],
        entries: [
            { kind: 'item', name: '鼓' },
            { kind: 'item', name: '鉦' },
            { kind: 'item', name: '旌' },
            { kind: 'item', name: '角' }
        ]
    },
    {
        facility: '军令所',
        maps: [4, 26, 27],
        entries: [
            { kind: 'item', name: '鼓' },
            { kind: 'item', name: '鉦' },
            { kind: 'item', name: '旌' },
            { kind: 'item', name: '角' }
        ]
    },
    {
        facility: '军令所',
        maps: [28, 29, 31, 32, 36],
        entries: [
            { kind: 'item', name: '鼓' },
            { kind: 'item', name: '鉦' },
            { kind: 'item', name: '旌' },
            { kind: 'item', name: '角' },
            { kind: 'item', name: '麾' }
        ]
    },
    {
        facility: '军令所',
        maps: [35, 37],
        entries: [
            { kind: 'item', name: '鼓' },
            { kind: 'item', name: '鉦' },
            { kind: 'item', name: '旌' },
            { kind: 'item', name: '角' },
            { kind: 'item', name: '麾' }
        ]
    },
    {
        facility: '军粮所',
        maps: [25, 4, 26, 27, 28, 29, 30, 31, 32, 33, 35, 36],
        entries: [
            { kind: 'item', name: '小军粮' },
            { kind: 'item', name: '中军粮' },
            { kind: 'item', name: '伤药' }
        ]
    },
    {
        facility: '军粮所',
        maps: [37],
        entries: [
            { kind: 'item', name: '小军粮' },
            { kind: 'item', name: '中军粮' },
            { kind: 'item', name: '伤药' },
            { kind: 'item', name: '大军粮' }
        ]
    },
    {
        facility: '军粮所',
        maps: [38],
        entries: [
            { kind: 'item', name: '小军粮', stock: 3 },
            { kind: 'item', name: '中军粮', stock: 2 },
            { kind: 'item', name: '伤药' },
            { kind: 'item', name: '大军粮', stock: 2 }
        ]
    },
    {
        facility: '攻城器械所',
        maps: [25, 4, 26, 27, 28, 29, 30, 31],
        entries: [
            { kind: 'weapon', name: '轻型发石车' },
            { kind: 'weapon', name: '中型发石车' },
            { kind: 'item', name: '石弹包' },
            { kind: 'item', name: '大石弹包' }
        ]
    },
    {
        facility: '攻城器械所',
        maps: [32, 33, 35, 36],
        entries: [
            { kind: 'weapon', name: '轻型发石车' },
            { kind: 'weapon', name: '中型发石车' },
            { kind: 'weapon', name: '轻型床弩' },
            { kind: 'weapon', name: '中型床弩' },
            { kind: 'item', name: '石弹包' },
            { kind: 'item', name: '巨矢袋' },
            { kind: 'item', name: '大石弹包' },
            { kind: 'item', name: '大巨矢袋' }
        ]
    },
    {
        facility: '攻城器械所',
        maps: [37, 38],
        entries: [
            { kind: 'item', name: '巨矢袋' },
            { kind: 'item', name: '大巨矢袋' },
            { kind: 'weapon', name: '轻型床弩' },
            { kind: 'weapon', name: '中型床弩' }
        ]
    },
    {
        facility: '工坊',
        maps: [37, 38],
        entries: [{ kind: 'weapon', name: '轻型床弩' }]
    },
    {
        facility: '军械所',
        maps: [39, 47, 40, 41, 43, 45, 46, 48, 44, 49, 51, 42, 52, 57, 53],
        entries: [
            { kind: 'weapon', name: '钢刀' },
            { kind: 'weapon', name: '侧竹弓', conditional: true },
            { kind: 'weapon', name: '长戟' },
            { kind: 'weapon', name: '良弓' },
            { kind: 'weapon', name: '小弩' },
            { kind: 'weapon', name: '长矛' },
            { kind: 'weapon', name: '两刃矛' },
            { kind: 'item', name: '箭橐' },
            { kind: 'item', name: '矢囊' },
            { kind: 'item', name: '大箭橐' },
            { kind: 'item', name: '大矢囊' },
            { kind: 'weapon', name: '反曲弓' },
            { kind: 'weapon', name: '劲弩' },
            { kind: 'weapon', name: '投矛' },
            { kind: 'weapon', name: '手戟' },
            { kind: 'weapon', name: '殳' },
            { kind: 'weapon', name: '铁椎' }
        ]
    },
    {
        facility: '军备所',
        maps: [39, 47, 40, 41, 43, 45, 46, 48, 44, 49, 51, 42, 52, 57, 53],
        entries: [{ kind: 'weapon', name: '长弓' }]
    },
    {
        facility: '军令所',
        maps: [38, 39, 47, 40, 41, 43, 45, 46, 48, 44, 49, 51, 42],
        entries: [
            { kind: 'item', name: '鼓' },
            { kind: 'item', name: '鉦' },
            { kind: 'item', name: '旌' },
            { kind: 'item', name: '角' },
            { kind: 'item', name: '麾' },
            { kind: 'item', name: '幡' }
        ]
    },
    {
        facility: '军令所',
        maps: [52, 57, 53],
        entries: [
            { kind: 'item', name: '鼓' },
            { kind: 'item', name: '鉦' },
            { kind: 'item', name: '旌' },
            { kind: 'item', name: '角' },
            { kind: 'item', name: '麾' },
            { kind: 'item', name: '幡' },
            { kind: 'item', name: '笳' }
        ]
    },
    {
        facility: '军粮所',
        maps: [39, 47, 40, 41, 43, 45, 46, 44],
        entries: [
            { kind: 'item', name: '小军粮', stock: 20 },
            { kind: 'item', name: '中军粮', stock: 15 },
            { kind: 'item', name: '伤药' },
            { kind: 'item', name: '大军粮', stock: 9 }
        ]
    },
    {
        facility: '军粮所',
        maps: [48, 49],
        entries: [
            { kind: 'item', name: '小军粮' },
            { kind: 'item', name: '中军粮' },
            { kind: 'item', name: '伤药' },
            { kind: 'item', name: '大军粮' }
        ]
    },
    {
        facility: '军粮所',
        maps: [51, 42, 52, 57, 53],
        entries: [
            { kind: 'item', name: '小军粮' },
            { kind: 'item', name: '中军粮' },
            { kind: 'item', name: '伤药' },
            { kind: 'item', name: '大军粮' }
        ]
    },
    {
        facility: '攻城器械所',
        maps: [39, 47, 40, 41, 43, 45, 46, 48, 44, 49, 51, 42],
        entries: [
            { kind: 'item', name: '巨矢袋' },
            { kind: 'item', name: '大巨矢袋' },
            { kind: 'weapon', name: '轻型床弩' },
            { kind: 'weapon', name: '中型床弩' }
        ]
    },
    {
        facility: '攻城器械所',
        maps: [52, 57, 53],
        entries: [
            { kind: 'item', name: '巨矢袋' },
            { kind: 'item', name: '大巨矢袋' },
            { kind: 'weapon', name: '轻型床弩' },
            { kind: 'weapon', name: '中型床弩' }
        ]
    },
    {
        facility: '攻城器械所',
        maps: [52, 57, 53],
        entries: [
            { kind: 'item', name: '巨矢袋' },
            { kind: 'item', name: '大巨矢袋' },
            { kind: 'weapon', name: '轻型床弩' },
            { kind: 'weapon', name: '中型床弩' },
            { kind: 'weapon', name: '轻型发石车' },
            { kind: 'weapon', name: '中型发石车' },
            { kind: 'item', name: '石弹包' },
            { kind: 'item', name: '大石弹包' }
        ]
    },
    {
        facility: '冶炼所',
        maps: [40, 41, 43, 45, 46, 48, 44, 49, 51, 42, 52, 57, 53],
        entries: [
            { kind: 'item', name: '倚天·改', stock: 1 },
            { kind: 'item', name: '倚天·改（附诗「天命反侧，何罚何祐？」）', stock: 1 },
            { kind: 'item', name: '赮虹', stock: 1 },
            { kind: 'item', name: '绿沉', stock: 1, maps: [41, 43, 45, 46, 48, 51, 42, 52, 57, 53] },
            { kind: 'weapon', name: '飞石车', stock: 1, maps: [43, 45, 46, 48, 44, 49, 51, 42, 52, 57, 53], conditional: true },
            { kind: 'item', name: '逐龙', stock: 1, maps: [51, 42, 52, 57, 53] },
            { kind: 'weapon', name: '诸葛连弩·改', stock: 1, maps: [51, 42, 52, 57, 53], conditional: true }
        ]
    },
    {
        facility: '工坊',
        maps: [39, 47, 40, 41, 43, 45, 46, 48, 44, 49, 51, 42, 52, 57, 53],
        entries: [{ kind: 'weapon', name: '轻型床弩' }]
    },
    {
        facility: '校场',
        maps: [39, 47, 40, 41, 43, 45, 46, 48, 44, 49, 51, 42, 52, 57, 53],
        entries: [
            { kind: 'item', name: '甲骑' },
            { kind: 'item', name: '甲士' },
            { kind: 'item', name: '轻骑' },
            { kind: 'item', name: '轻兵' },
            { kind: 'item', name: '象伕' }
        ]
    },
    {
        facility: '校场',
        maps: [39, 47, 40, 41, 43, 45, 46, 48, 44, 49, 51, 42, 52, 57, 53],
        entries: [
            { kind: 'item', name: '兵符' },
            { kind: 'item', name: '务农令' },
            { kind: 'item', name: '屯田令' },
            { kind: 'item', name: '攻城要略' },
            { kind: 'item', name: '劝农书' },
            { kind: 'item', name: '蛮兵法式' },
            { kind: 'item', name: '徙戎令' }
        ]
    },
    {
        facility: '军械所',
        maps: [54, 55, 56, 58, 59, 60, 61, 62, 63],
        entries: [
            { kind: 'weapon', name: '百辟刀' },
            { kind: 'weapon', name: '侧竹弓', conditional: true },
            { kind: 'weapon', name: '长刀' },
            { kind: 'weapon', name: '良弓' },
            { kind: 'weapon', name: '小弩' },
            { kind: 'weapon', name: '长矛' },
            { kind: 'weapon', name: '槊' },
            { kind: 'item', name: '箭橐' },
            { kind: 'item', name: '矢囊' },
            { kind: 'item', name: '大箭橐' },
            { kind: 'item', name: '大矢囊' },
            { kind: 'weapon', name: '反曲弓' },
            { kind: 'weapon', name: '劲弩' },
            { kind: 'weapon', name: '投矛' },
            { kind: 'weapon', name: '手戟' },
            { kind: 'weapon', name: '长铩' },
            { kind: 'weapon', name: '良弩' },
            { kind: 'weapon', name: '连弩' },
            { kind: 'weapon', name: '大斧' },
            { kind: 'weapon', name: '殳' }
        ]
    },
    {
        facility: '军备所',
        maps: [54, 55, 56, 58, 59, 60, 61, 62, 63],
        entries: [{ kind: 'weapon', name: '长弓' }]
    },
    {
        facility: '军令所',
        maps: [54, 55, 56, 58, 59, 60, 61, 62, 63],
        entries: [
            { kind: 'item', name: '鼓' },
            { kind: 'item', name: '鉦' },
            { kind: 'item', name: '旌' },
            { kind: 'item', name: '角' },
            { kind: 'item', name: '麾' },
            { kind: 'item', name: '幡' },
            { kind: 'item', name: '笳' },
            { kind: 'item', name: '箫' },
            { kind: 'item', name: '纛' },
            { kind: 'item', name: '旝', maps: [56, 58, 59, 60, 62, 63] },
            { kind: 'item', name: '旄', maps: [59, 60, 62, 63] }
        ]
    },
    {
        facility: '军粮所',
        maps: [54, 55, 56],
        entries: [
            { kind: 'item', name: '小军粮' },
            { kind: 'item', name: '中军粮' },
            { kind: 'item', name: '伤药' },
            { kind: 'item', name: '大军粮' }
        ]
    },
    {
        facility: '军粮所',
        maps: [58, 59, 60, 61, 62, 63],
        entries: [
            { kind: 'item', name: '小军粮', stock: 13 },
            { kind: 'item', name: '中军粮', stock: 8 },
            { kind: 'item', name: '伤药' },
            { kind: 'item', name: '大军粮', stock: 5 }
        ]
    },
    {
        facility: '坊市',
        maps: [55, 56, 58, 59, 60, 61, 62, 63],
        entries: [
            { kind: 'item', name: '西域武器' },
            { kind: 'item', name: '西域卷轴' },
            { kind: 'item', name: '丝绸' },
            { kind: 'item', name: '蒲桃酒' },
            { kind: 'item', name: '西域防具' }
        ]
    },
    {
        facility: '攻城器械所',
        maps: [54, 55, 56, 58, 59],
        entries: [
            { kind: 'weapon', name: '重型床弩' },
            { kind: 'weapon', name: '中型床弩' },
            { kind: 'weapon', name: '轻型床弩' },
            { kind: 'item', name: '大巨矢袋' },
            { kind: 'item', name: '巨矢袋' }
        ]
    },
    {
        facility: '攻城器械所',
        maps: [54, 55, 56, 58, 59],
        entries: [
            { kind: 'weapon', name: '重型发石车' },
            { kind: 'weapon', name: '中型发石车' },
            { kind: 'weapon', name: '重型床弩' },
            { kind: 'weapon', name: '中型床弩' },
            { kind: 'weapon', name: '轻型发石车' },
            { kind: 'weapon', name: '轻型床弩' },
            { kind: 'item', name: '大石弹包' },
            { kind: 'item', name: '石弹包' },
            { kind: 'item', name: '大巨矢袋' },
            { kind: 'item', name: '巨矢袋' }
        ]
    },
    {
        facility: '攻城器械所',
        maps: [60, 61, 62, 63],
        entries: [
            { kind: 'weapon', name: '中型发石车' },
            { kind: 'weapon', name: '轻型发石车' },
            { kind: 'weapon', name: '重型床弩' },
            { kind: 'weapon', name: '中型床弩' },
            { kind: 'weapon', name: '重型发石车' },
            { kind: 'weapon', name: '轻型床弩' },
            { kind: 'item', name: '大石弹包' },
            { kind: 'item', name: '石弹包' },
            { kind: 'item', name: '大巨矢袋' },
            { kind: 'item', name: '巨矢袋' }
        ]
    },
    {
        facility: '冶炼所',
        maps: [54, 55, 56, 58, 59, 60, 61, 62, 63],
        entries: [
            { kind: 'item', name: '离', stock: 1, maps: [56, 58, 59, 60, 61, 62, 63], conditional: true },
            { kind: 'item', name: '洛川雪', stock: 1, maps: [58, 59, 60, 62, 63] },
            { kind: 'weapon', name: '百炼长刀', stock: 2, maps: [58, 59, 60, 62, 63] },
            { kind: 'weapon', name: '钢槊', stock: 2, maps: [58, 59, 60, 62, 63] },
            { kind: 'weapon', name: '双弓床弩', stock: 1, maps: [56, 58, 59, 60, 62, 63], conditional: true },
            { kind: 'item', name: '引秋', stock: 1, maps: [60, 62, 61, 63], conditional: true },
            { kind: 'item', name: '引秋', stock: 1, maps: [60, 62, 61, 63], conditional: true },
            { kind: 'item', name: '燕云', stock: 1, conditional: true },
            { kind: 'item', name: '偃月·改', stock: 1, maps: [60, 61, 62, 63] },
            { kind: 'item', name: '燚华', stock: 1 },
            { kind: 'item', name: '桃夭', stock: 1 },
            { kind: 'weapon', name: '飞石车', stock: 1, maps: [54, 55, 56, 58, 59, 60, 61, 62, 63], conditional: true },
            { kind: 'weapon', name: '三弓床弩', stock: 1, maps: [56, 58, 59, 60, 62, 63], conditional: true },
            { kind: 'weapon', name: '诸葛连弩·改', stock: 1, maps: [54, 55, 56, 58, 59, 60, 61, 62, 63], conditional: true },
            { kind: 'item', name: '碧落', stock: 1, maps: [55, 56, 58, 59, 60, 61, 62, 63] },
            { kind: 'item', name: '赮虹·改', stock: 1 },
            { kind: 'item', name: '倚天·改（附诗「出车襄猃狁，戎衣关洛定。」）', stock: 1, maps: [58, 59, 60, 61, 62, 63] },
            { kind: 'item', name: '双侧马镫', stock: 1, maps: [58, 59, 60, 61, 62, 63] },
            { kind: 'weapon', name: '椎斧', stock: 2, maps: [58, 59, 60, 62, 63] },
            { kind: 'item', name: '离', stock: 1, maps: [56, 58, 59, 60, 61, 62, 63], conditional: true },
            { kind: 'item', name: '燕云', stock: 1, conditional: true }
        ]
    },
    {
        facility: '冶炼所',
        maps: [54, 55, 56, 58, 59, 60, 61, 62, 63],
        entries: [
            { kind: 'item', name: '离', stock: 1, maps: [56, 58, 59, 60, 61, 62, 63], conditional: true },
            { kind: 'item', name: '洛川雪', stock: 1, maps: [58, 59, 60, 62, 63] },
            { kind: 'item', name: '离', stock: 1, maps: [56, 58, 59, 60, 61, 62, 63], conditional: true },
            { kind: 'item', name: '引秋', stock: 1, maps: [60, 62, 61, 63], conditional: true },
            { kind: 'item', name: '引秋', stock: 1, maps: [60, 62, 61, 63], conditional: true },
            { kind: 'item', name: '偃月·改', stock: 1, maps: [60, 61, 62, 63] },
            { kind: 'item', name: '碧落', stock: 1, maps: [55, 56, 58, 59, 60, 61, 62, 63] }
        ]
    },
    {
        facility: '工坊',
        maps: [54, 55, 56, 58, 59, 60, 61, 62, 63],
        entries: [{ kind: 'weapon', name: '轻型床弩' }]
    },
    {
        facility: '校场',
        maps: [54, 55, 56, 58, 59, 60, 61, 62, 63],
        entries: [
            { kind: 'item', name: '甲骑' },
            { kind: 'item', name: '甲士' },
            { kind: 'item', name: '轻骑' },
            { kind: 'item', name: '轻兵' },
            { kind: 'item', name: '象伕' }
        ]
    },
    {
        facility: '校场',
        maps: [54, 55, 56, 58, 59, 60, 61, 62, 63],
        entries: [
            { kind: 'item', name: '兵符' },
            { kind: 'item', name: '务农令' },
            { kind: 'item', name: '屯田令' },
            { kind: 'item', name: '攻城要略' },
            { kind: 'item', name: '劝农书' },
            { kind: 'item', name: '蛮兵法式' },
            { kind: 'item', name: '徙戎令' }
        ]
    },
    {
        facility: '校场',
        merit: true,
        maps: [39, 47, 40, 41, 43, 45, 46, 48, 44, 49, 51, 42, 52, 57, 53],
        entries: [
            { kind: 'item', name: '甲骑', merit: 0 },
            { kind: 'item', name: '甲士', merit: 0 },
            { kind: 'item', name: '轻骑', merit: 0 },
            { kind: 'item', name: '轻兵', merit: 0 },
            { kind: 'item', name: '象伕', merit: 0 }
        ]
    },
    {
        facility: '校场',
        merit: true,
        maps: [54, 55, 56, 58, 59, 60, 61, 62, 63],
        entries: [
            { kind: 'item', name: '甲骑', merit: 0 },
            { kind: 'item', name: '甲士', merit: 0 },
            { kind: 'item', name: '轻骑', merit: 0 },
            { kind: 'item', name: '轻兵', merit: 0 },
            { kind: 'item', name: '象伕', merit: 0 }
        ]
    },
    {
        facility: '军功所',
        merit: true,
        maps: [25, 4, 26, 27],
        entries: [
            { kind: 'item', name: '刀兵印绶', merit: 50 },
            { kind: 'item', name: '矛骑兵印绶', merit: 80 },
            { kind: 'item', name: '矛兵印绶', merit: 50 },
            { kind: 'item', name: '弓兵印绶', merit: 50 },
            { kind: 'item', name: '弓骑兵印绶', merit: 80 }
        ]
    },
    {
        facility: '军功所',
        merit: true,
        maps: [28, 29, 30, 31, 32, 33, 35, 36, 37, 38, 39, 40, 47, 41, 43, 45, 46, 48],
        entries: [
            { kind: 'item', name: '刀兵印绶', merit: 50 },
            { kind: 'item', name: '矛骑兵印绶', merit: 80 },
            { kind: 'item', name: '矛兵印绶', merit: 50 },
            { kind: 'item', name: '弓兵印绶', merit: 50 },
            { kind: 'item', name: '刀骑兵印绶', merit: 80 },
            { kind: 'item', name: '弓骑兵印绶', merit: 80 }
        ]
    },
    {
        facility: '军功所',
        merit: true,
        maps: [44, 49, 51, 42, 52, 57, 53, 54, 55, 56, 58, 59, 60, 61, 62, 63],
        entries: [
            { kind: 'item', name: '刀兵印绶', merit: 50 },
            { kind: 'item', name: '矛骑兵印绶', merit: 80 },
            { kind: 'item', name: '矛兵印绶', merit: 50 },
            { kind: 'item', name: '弓兵印绶', merit: 50 },
            { kind: 'item', name: '刀骑兵印绶', merit: 80 },
            { kind: 'item', name: '弓骑兵印绶', merit: 80 },
            { kind: 'item', name: '辎重队印绶', merit: 60 }
        ]
    }
];
