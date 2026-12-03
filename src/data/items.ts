// 本传的道具（消耗品与内政用品）：由 SRPG Studio 工程文件（.srpgs）的道具数据库整理而来。
//
// - `description` 照录游戏内说明；`price` 为数据库中的基础价格，`uses` 为使用次数（0 表示不可使用）。
// - `effects` 取自道具自定义参数里写明的使用效果；`priceVariable` 是价格随之浮动的施政变量（自定义参数 raise_price）。
// - 星命诀（DLC）的道具不在本传工程文件里，未收录。

export type ItemGroupId = 'seal' | 'supply' | 'ammo' | 'command' | 'recruit' | 'training' | 'gift' | 'misc';

export interface ItemGroup {
    id: ItemGroupId;
    title: string;
    description: string;
}

export interface ItemData {
    name: string;
    group: ItemGroupId;
    description: string;
    price: number;
    uses: number;
    /** 使用一次对施政变量的影响，如「民心+1」 */
    effects?: readonly string[];
    /** 价格随之浮动的施政变量 */
    priceVariable?: string;
    note?: string;
}

export const ITEM_GROUPS: readonly ItemGroup[] = [
    { id: 'seal', title: '转职印绶', description: '用于兵种转职，在军功所以功勋兑换。' },
    { id: 'supply', title: '军粮与伤药', description: '回复兵力或解除不良状态。' },
    { id: 'ammo', title: '弹药', description: '补充远程武器与攻城器械的弹药。' },
    { id: 'command', title: '军令', description: '金鼓旗帜等军令用品，可为我军附加有利状态、为敌军附加不良状态，或解除不良状态。' },
    { id: 'recruit', title: '征兵', description: '征召士兵编入特殊兵种部队，使用后军队整饬度下降。' },
    { id: 'training', title: '练兵与屯田', description: '使主将获得技能点，或增强辎重队的恢复能力。' },
    { id: 'gift', title: '赠礼', description: '用于提升部分角色的好感度。' },
    { id: 'misc', title: '杂项', description: '其他物品。' }
];

/** 键为道具词条的 slug（src/content/projects/item/ 下的文件名）。 */
export const ITEMS: Readonly<Record<string, ItemData>> = {
    daobingyinshou: { name: '刀兵印绶', group: 'seal', description: '用于为刀兵转职的消耗品。', price: 590, uses: 1 },
    maobingyinshou: {
        name: '矛兵印绶',
        group: 'seal',
        description: '用于为矛兵转职的消耗品。',
        price: 590,
        uses: 1,
        note: '另有一枚同名的廖豪专用印绶，说明为「特殊的印绶，可以将矛兵转职为矛骑兵。（廖豪专用）」，用于将矛兵转职为矛骑兵。'
    },
    gongbingyinshou: { name: '弓兵印绶', group: 'seal', description: '用于为弓兵转职的消耗品。', price: 590, uses: 1 },
    daoqibingyinshou: { name: '刀骑兵印绶', group: 'seal', description: '用于为刀骑兵转职的消耗品。', price: 590, uses: 1 },
    maoqibingyinshou: { name: '矛骑兵印绶', group: 'seal', description: '用于为矛骑兵转职的消耗品。', price: 590, uses: 1 },
    gongqibingyinshou: { name: '弓骑兵印绶', group: 'seal', description: '用于为弓骑兵转职的消耗品。', price: 590, uses: 1 },
    zizhongduiyinshou: { name: '辎重队印绶', group: 'seal', description: '用于为辎重队转职的消耗品。', price: 590, uses: 1 },
    jinjiedaobingyinshou: { name: '进阶刀兵印绶', group: 'seal', description: '用于为中阶刀兵转职的消耗品。', price: 590, uses: 1 },
    jinjiemaobingyinshou: { name: '进阶矛兵印绶', group: 'seal', description: '用于为中阶矛兵转职的消耗品。（姜维专用）', price: 590, uses: 1 },
    jinjiegongbingyinshou: { name: '进阶弓兵印绶', group: 'seal', description: '用于为中阶弓兵转职的消耗品。（文彧专用）', price: 590, uses: 1 },
    jinjiedaoqibingyinshou: { name: '进阶刀骑兵印绶', group: 'seal', description: '用于为中阶刀骑兵转职的消耗品。（夏侯霸专用）', price: 590, uses: 1 },
    jinjiemaoqibingyinshou: { name: '进阶矛骑兵印绶', group: 'seal', description: '用于为中阶矛骑兵转职的消耗品。（廖豪专用）', price: 590, uses: 1 },
    jinjiegongqibingyinshou: { name: '进阶弓骑兵印绶', group: 'seal', description: '用于为中阶弓骑兵转职的消耗品。（沮授专用）', price: 590, uses: 1 },
    xiangbingyinshou: {
        name: '象兵印绶',
        group: 'seal',
        description: '用于为中阶矛骑兵转职的消耗品。（廖豪专用）',
        price: 590,
        uses: 1,
        note: '游戏内说明与进阶矛骑兵印绶相同，此处照录。'
    },
    jianliangguanyinxin: { name: '监粮官印信', group: 'seal', description: '特殊的印绶，可以将弓兵转职为辎重队或中阶弓兵。（沮鹄专用）', price: 590, uses: 1 },
    xiaojunliang: { name: '小军粮', group: 'supply', description: '回复少量兵力。', price: 430, uses: 8, priceVariable: '民心' },
    zhongjunliang: { name: '中军粮', group: 'supply', description: '回复中量兵力。', price: 1050, uses: 8, priceVariable: '民心' },
    dajunliang: { name: '大军粮', group: 'supply', description: '回复大量兵力。', price: 3080, uses: 8, priceVariable: '民心' },
    niurou: { name: '牛肉', group: 'supply', description: '八百里分麾下炙，(*^_^*)。', price: 6666, uses: 3 },
    yangrou: { name: '羊肉', group: 'supply', description: '此间乐，不思蜀，(*/ω＼*)。', price: 6666, uses: 4 },
    'yangrou-2': { name: '羊肉？', group: 'supply', description: '……据说是。', price: 6666, uses: 4 },
    shangyao: { name: '伤药', group: 'supply', description: '解除部队的重伤、中毒、濒死状态。', price: 1280, uses: 2 },
    jiantuo: { name: '箭橐', group: 'ammo', description: '补充弓类武器的弹药。无法在对方装备兵法书时补给。', price: 870, uses: 5 },
    shinang: { name: '矢囊', group: 'ammo', description: '补充弩类武器的弹药。无法在对方装备兵法书时补给。', price: 1130, uses: 6 },
    shitanbao: { name: '石弹包', group: 'ammo', description: '补充发石车类武器的弹药。无法在对方装备兵法书时补给。', price: 550, uses: 4 },
    jushidai: { name: '巨矢袋', group: 'ammo', description: '补充床弩类武器的弹药。无法在对方装备兵法书时补给。', price: 1690, uses: 4 },
    dajiantuo: { name: '大箭橐', group: 'ammo', description: '完全补充弓类武器的弹药。无法在对方装备兵法书时补给。', price: 1540, uses: 5 },
    dashinang: { name: '大矢囊', group: 'ammo', description: '完全补充弩类武器的弹药。无法在对方装备兵法书时补给。', price: 2150, uses: 6 },
    dashitanbao: { name: '大石弹包', group: 'ammo', description: '完全补充发石车类武器的弹药。无法在对方装备兵法书时补给。', price: 1080, uses: 4 },
    dajushidai: { name: '大巨矢袋', group: 'ammo', description: '完全补充床弩类武器的弹药。无法在对方装备兵法书时补给。', price: 3070, uses: 4 },
    gu: { name: '鼓', group: 'command', description: '使我军一支部队战意高昂。', price: 1060, uses: 4 },
    chunjiu: { name: '醇酒', group: 'command', description: '……会须一饮三百杯？', price: 2110, uses: 2 },
    zheng: { name: '鉦', group: 'command', description: '使我军一支部队谨慎行军。', price: 930, uses: 4 },
    jiao: { name: '角', group: 'command', description: '使我军一支部队准备作战。', price: 1440, uses: 4 },
    jia: { name: '笳', group: 'command', description: '使敌军一支部队战意低落。', price: 1980, uses: 3 },
    xiao: { name: '箫', group: 'command', description: '使敌军一支部队心乱畏战。', price: 2020, uses: 3 },
    jing: { name: '旌', group: 'command', description: '解除部队的哗变、惊扰、混乱、内讧、讙譁状态。', price: 1370, uses: 5 },
    hui: { name: '麾', group: 'command', description: '解除部队的疲惫、止行、惊惧、愤怒、骄兵状态。', price: 1510, uses: 5 },
    fan: { name: '幡', group: 'command', description: '使敌军一支部队轻敌冒进。', price: 1750, uses: 3 },
    kuai: { name: '旝', group: 'command', description: '使敌军一支部队阵势自乱。', price: 1750, uses: 3 },
    dao: { name: '纛', group: 'command', description: '使我军一支远程部队准备威慑敌军。', price: 1440, uses: 5 },
    mao: { name: '旄', group: 'command', description: '使我军一支部队再度行动。', price: 2560, uses: 2 },
    qingbing: {
        name: '轻兵',
        group: 'recruit',
        description: '征召的无甲步兵，可以编入轻步兵队中。',
        price: 3000,
        uses: 1,
        effects: ['军队整饬度−2'],
        priceVariable: '军队整饬度'
    },
    qingqi: {
        name: '轻骑',
        group: 'recruit',
        description: '征召的轻装骑手，可以编入轻骑兵队中，对胡服骑兵无效。',
        price: 5000,
        uses: 1,
        effects: ['军队整饬度−1'],
        priceVariable: '军队整饬度'
    },
    jiashi: {
        name: '甲士',
        group: 'recruit',
        description: '征召的带甲步兵，可以编入重步兵队中和器械队中。',
        price: 6000,
        uses: 1,
        effects: ['军队整饬度−1'],
        priceVariable: '军队整饬度'
    },
    jiaqi: {
        name: '甲骑',
        group: 'recruit',
        description: '征召的带甲骑手，可以编入重骑兵队中，对象兵无效。',
        price: 8000,
        uses: 1,
        effects: ['军队整饬度−1'],
        priceVariable: '军队整饬度'
    },
    xiangfu: {
        name: '象伕',
        group: 'recruit',
        description: '征召的驾驭大象的蛮族，可以编入象兵队中。',
        price: 8000,
        uses: 1,
        effects: ['军队整饬度−1'],
        priceVariable: '异族容忍度'
    },
    bingfu: {
        name: '兵符',
        group: 'training',
        description: '用于训练士兵，可以使主将获得技能点。',
        price: 5000,
        uses: 1,
        effects: ['军队整饬度+1'],
        priceVariable: '军队整饬度'
    },
    manbingfashi: {
        name: '蛮兵法式',
        group: 'training',
        description: '用于训练异族士兵，可以使主将获得技能点。',
        price: 5500,
        uses: 1,
        effects: ['异族容忍度+1'],
        priceVariable: '异族容忍度'
    },
    gongchengyaolve: {
        name: '攻城要略',
        group: 'training',
        description: '用于训练攻城器械，可以使主将获得技能点。',
        price: 5000,
        uses: 1,
        effects: ['军队整饬度+1'],
        priceVariable: '军队整饬度'
    },
    tuntianling: {
        name: '屯田令',
        group: 'training',
        description: '遣散部分士兵，使主将获得较多技能点。',
        price: 3500,
        uses: 1,
        effects: ['民心+1'],
        priceVariable: '军队整饬度'
    },
    wunongling: {
        name: '务农令',
        group: 'training',
        description: '遣散部分士兵，可以使主将获得更多技能点。',
        price: 3000,
        uses: 1,
        effects: ['民心+1'],
        priceVariable: '军队整饬度'
    },
    xirongling: {
        name: '徙戎令',
        group: 'training',
        description: '遣散异族士兵，可以使主将获得大量技能点。',
        price: 3000,
        uses: 1,
        priceVariable: '异族容忍度'
    },
    quannongshu: {
        name: '劝农书',
        group: 'training',
        description: '用于增强辎重队的恢复能力。',
        price: 3800,
        uses: 1,
        effects: ['民心+1'],
        priceVariable: '民心'
    },
    sichou: { name: '丝绸', group: 'gift', description: '用于提升部分角色的好感度。', price: 4800, uses: 1, effects: ['专制度−1'], priceVariable: '民心' },
    xiyujuanzhou: {
        name: '西域卷轴',
        group: 'gift',
        description: '用于提升部分角色的好感度。',
        price: 4800,
        uses: 1,
        effects: ['专制度−1'],
        priceVariable: '民心'
    },
    xiyuwuqi: {
        name: '西域武器',
        group: 'gift',
        description: '用于提升部分角色的好感度。',
        price: 4800,
        uses: 1,
        effects: ['专制度−1'],
        priceVariable: '民心'
    },
    xiyufangju: {
        name: '西域防具',
        group: 'gift',
        description: '用于提升部分角色的好感度。',
        price: 4800,
        uses: 1,
        effects: ['专制度−1'],
        priceVariable: '民心'
    },
    putaojiu: { name: '蒲桃酒', group: 'gift', description: '用于提升部分角色的好感度。', price: 4800, uses: 1, effects: ['专制度−1'], priceVariable: '民心' },
    taishanyu: { name: '泰山玉', group: 'misc', description: '泰山郡古产宝玉，虽无实用，但或许可以买个好价钱。', price: 15000, uses: 0 },
    xianyu: { name: '咸鱼', group: 'misc', description: '乐安、东莱郡临海，有鱼盐之利。抛开气味不谈，此物或许可资军用罢。', price: 910, uses: 3 }
};
