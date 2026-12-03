// 道具（消耗品与内政用品）：由 SRPG Studio 工程文件（.srpgs）的道具数据库整理而来，本传取自本传工程文件，星命诀取自星命诀工程文件。
//
// - 同名道具合并为一个词条，`base` / `dlc` 分别是本传与星命诀的数据，没有的版本省略。
// - `description` 照录游戏内说明；`price` 为数据库中的基础价格，`uses` 为使用次数（0 表示不可使用）。
// - `effects` 取自道具自定义参数里写明的使用效果；`priceVariable` 是价格随之浮动的施政变量（自定义参数 raise_price）。
//   星命诀的施政变量编号与本传不同、含义未确认，这两项只收录本传。

export type ItemGroupId = 'seal' | 'official' | 'supply' | 'ammo' | 'command' | 'recruit' | 'training' | 'currency' | 'gift' | 'misc';

export interface ItemGroup {
    id: ItemGroupId;
    title: string;
    description: string;
}

/** 道具在某一版本中的数据 */
export interface ItemEditionData {
    description: string;
    price: number;
    uses: number;
    /** 使用一次对施政变量的影响，如「民心+1」 */
    effects?: readonly string[];
    /** 价格随之浮动的施政变量 */
    priceVariable?: string;
    note?: string;
}

export interface ItemData {
    name: string;
    group: ItemGroupId;
    base?: ItemEditionData;
    dlc?: ItemEditionData;
}

export const ITEM_GROUPS: readonly ItemGroup[] = [
    { id: 'seal', title: '转职印绶', description: '用于兵种转职或解锁转职，以功勋兑换。' },
    { id: 'official', title: '官钤', description: '星命诀中提升主将秩级的钤印，以功勋兑换。' },
    { id: 'supply', title: '军粮与伤药', description: '回复兵力或解除不良状态。' },
    { id: 'ammo', title: '弹药', description: '补充远程武器与攻城器械的弹药。' },
    { id: 'command', title: '军令', description: '金鼓旗帜等军令用品，可为我军附加有利状态、为敌军附加不良状态，或解除不良状态。' },
    { id: 'recruit', title: '征兵', description: '征召士兵编入特殊兵种部队，使用后军队整饬度下降。' },
    { id: 'training', title: '练兵与屯田', description: '使主将获得技能点、调整部曲上限，或增强辎重队的恢复能力。' },
    { id: 'currency', title: '货殖', description: '星命诀中的铸币与盐茶等货物，以功勋兑换。' },
    { id: 'gift', title: '赠礼', description: '用于提升部分角色的好感度。' },
    { id: 'misc', title: '杂项', description: '其他物品。' }
];

/** 键为道具词条的 slug（src/content/projects/item/ 下的文件名）。 */
export const ITEMS: Readonly<Record<string, ItemData>> = {
    daobingyinshou: { name: '刀兵印绶', group: 'seal', base: { description: '用于为刀兵转职的消耗品。', price: 590, uses: 1 } },
    maobingyinshou: {
        name: '矛兵印绶',
        group: 'seal',
        base: {
            description: '用于为矛兵转职的消耗品。',
            price: 590,
            uses: 1,
            note: '另有一枚同名的廖豪专用印绶，说明为「特殊的印绶，可以将矛兵转职为矛骑兵。（廖豪专用）」，用于将矛兵转职为矛骑兵。'
        }
    },
    gongbingyinshou: { name: '弓兵印绶', group: 'seal', base: { description: '用于为弓兵转职的消耗品。', price: 590, uses: 1 } },
    daoqibingyinshou: { name: '刀骑兵印绶', group: 'seal', base: { description: '用于为刀骑兵转职的消耗品。', price: 590, uses: 1 } },
    maoqibingyinshou: { name: '矛骑兵印绶', group: 'seal', base: { description: '用于为矛骑兵转职的消耗品。', price: 590, uses: 1 } },
    gongqibingyinshou: { name: '弓骑兵印绶', group: 'seal', base: { description: '用于为弓骑兵转职的消耗品。', price: 590, uses: 1 } },
    zizhongduiyinshou: { name: '辎重队印绶', group: 'seal', base: { description: '用于为辎重队转职的消耗品。', price: 590, uses: 1 } },
    jinjiedaobingyinshou: { name: '进阶刀兵印绶', group: 'seal', base: { description: '用于为中阶刀兵转职的消耗品。', price: 590, uses: 1 } },
    jinjiemaobingyinshou: { name: '进阶矛兵印绶', group: 'seal', base: { description: '用于为中阶矛兵转职的消耗品。（姜维专用）', price: 590, uses: 1 } },
    jinjiegongbingyinshou: { name: '进阶弓兵印绶', group: 'seal', base: { description: '用于为中阶弓兵转职的消耗品。（文彧专用）', price: 590, uses: 1 } },
    jinjiedaoqibingyinshou: {
        name: '进阶刀骑兵印绶',
        group: 'seal',
        base: { description: '用于为中阶刀骑兵转职的消耗品。（夏侯霸专用）', price: 590, uses: 1 }
    },
    jinjiemaoqibingyinshou: { name: '进阶矛骑兵印绶', group: 'seal', base: { description: '用于为中阶矛骑兵转职的消耗品。（廖豪专用）', price: 590, uses: 1 } },
    jinjiegongqibingyinshou: {
        name: '进阶弓骑兵印绶',
        group: 'seal',
        base: { description: '用于为中阶弓骑兵转职的消耗品。（沮授专用）', price: 590, uses: 1 }
    },
    xiangbingyinshou: {
        name: '象兵印绶',
        group: 'seal',
        base: { description: '用于为中阶矛骑兵转职的消耗品。（廖豪专用）', price: 590, uses: 1, note: '游戏内说明与进阶矛骑兵印绶相同，此处照录。' }
    },
    jianliangguanyinxin: {
        name: '监粮官印信',
        group: 'seal',
        base: { description: '特殊的印绶，可以将弓兵转职为辎重队或中阶弓兵。（沮鹄专用）', price: 590, uses: 1 }
    },
    hubenyingyinshou: { name: '虎贲营印绶', group: 'seal', dlc: { description: '解锁刀兵转职。', price: 1000, uses: 1 } },
    zhongleiyingyinshou: { name: '中垒营印绶', group: 'seal', dlc: { description: '解锁矛兵转职。', price: 1000, uses: 1 } },
    shushengyingyinshou: { name: '射声营印绶', group: 'seal', dlc: { description: '解锁弓兵转职。', price: 1000, uses: 1 } },
    yulinyingyinshou: { name: '羽林营印绶', group: 'seal', dlc: { description: '解锁刀骑兵转职。', price: 1000, uses: 1 } },
    changshuiyingyinshou: { name: '长水营印绶', group: 'seal', dlc: { description: '解锁矛骑兵转职。', price: 1000, uses: 1 } },
    huqiyingyinshou: { name: '胡骑营印绶', group: 'seal', dlc: { description: '解锁弓骑兵转职。', price: 1000, uses: 1 } },
    liangzaoyingyinshou: { name: '良造营印绶', group: 'seal', dlc: { description: '解锁工兵转职。', price: 1000, uses: 1 } },
    diannongyingyinshou: { name: '典农营印绶', group: 'seal', dlc: { description: '解锁辎重队转职。', price: 1000, uses: 1 } },
    guanqian: { name: '官钤', group: 'official', dlc: { description: '提升主将技能点、好感度，并积累阀阅以提升秩级。', price: 1000, uses: 1 } },
    sikeqianyin: { name: '私刻钤印', group: 'official', dlc: { description: '提升主将好感度，并较慢积累阀阅以提升秩级。', price: 1000, uses: 1 } },
    xiaojunliang: { name: '小军粮', group: 'supply', base: { description: '回复少量兵力。', price: 430, uses: 8, priceVariable: '民心' } },
    zhongjunliang: { name: '中军粮', group: 'supply', base: { description: '回复中量兵力。', price: 1050, uses: 8, priceVariable: '民心' } },
    dajunliang: { name: '大军粮', group: 'supply', base: { description: '回复大量兵力。', price: 3080, uses: 8, priceVariable: '民心' } },
    niurou: { name: '牛肉', group: 'supply', base: { description: '八百里分麾下炙，(*^_^*)。', price: 6666, uses: 3 } },
    yangrou: { name: '羊肉', group: 'supply', base: { description: '此间乐，不思蜀，(*/ω＼*)。', price: 6666, uses: 4 } },
    'yangrou-2': { name: '羊肉？', group: 'supply', base: { description: '……据说是。', price: 6666, uses: 4 } },
    shangyao: {
        name: '伤药',
        group: 'supply',
        base: { description: '解除部队的重伤、中毒、濒死状态。', price: 1280, uses: 2 },
        dlc: { description: '解除部队的毒疫、重伤、濒死状态。', price: 1280, uses: 2 }
    },
    shen: { name: '葚', group: 'supply', dlc: { description: '「袁绍之在河北，军人仰食桑椹。」', price: 88, uses: 3 } },
    bang: { name: '蚌', group: 'supply', dlc: { description: '蚌。', price: 66, uses: 2 } },
    shu: { name: '菽', group: 'supply', dlc: { description: '即大豆，汉代时与粟、黍、麦、稻并列为五谷。', price: 430, uses: 8 } },
    mai: {
        name: '麦',
        group: 'supply',
        dlc: {
            description: '两汉时，小麦多直接蒸煮后食用，所制成的麦饭粗粝难食。而自西域传入小麦磨粉术后，麦粉制成的「胡饼」于灵帝时风靡京师。',
            price: 1050,
            uses: 7
        }
    },
    su: {
        name: '粟',
        group: 'supply',
        dlc: { description: '亦称「稷」，即小米，自先秦时即是北方最主要的主食来源。此外，马王堆汉墓中亦曾出现过以粟和黍制成的饼。', price: 3080, uses: 7 }
    },
    xiu: { name: '脩', group: 'supply', dlc: { description: '「自行束脩以上，吾未尝无诲焉。」', price: 6070, uses: 6 } },
    jiantuo: {
        name: '箭橐',
        group: 'ammo',
        base: { description: '补充弓类武器的弹药。无法在对方装备兵法书时补给。', price: 870, uses: 5 },
        dlc: {
            description: '补充弓类、弩类武器的弹药。',
            price: 1130,
            uses: 6,
            note: '本传的箭橐只补充弓类武器；星命诀的箭橐兼补弓、弩，弩类弹药不再单列为矢囊。'
        }
    },
    shinang: { name: '矢囊', group: 'ammo', base: { description: '补充弩类武器的弹药。无法在对方装备兵法书时补给。', price: 1130, uses: 6 } },
    shitanbao: { name: '石弹包', group: 'ammo', base: { description: '补充发石车类武器的弹药。无法在对方装备兵法书时补给。', price: 550, uses: 4 } },
    jushidai: { name: '巨矢袋', group: 'ammo', base: { description: '补充床弩类武器的弹药。无法在对方装备兵法书时补给。', price: 1690, uses: 4 } },
    dajiantuo: {
        name: '大箭橐',
        group: 'ammo',
        base: { description: '完全补充弓类武器的弹药。无法在对方装备兵法书时补给。', price: 1540, uses: 5 },
        dlc: { description: '完全补充弓类、弩类武器的弹药。', price: 2150, uses: 6 }
    },
    dashinang: { name: '大矢囊', group: 'ammo', base: { description: '完全补充弩类武器的弹药。无法在对方装备兵法书时补给。', price: 2150, uses: 6 } },
    dashitanbao: { name: '大石弹包', group: 'ammo', base: { description: '完全补充发石车类武器的弹药。无法在对方装备兵法书时补给。', price: 1080, uses: 4 } },
    dajushidai: { name: '大巨矢袋', group: 'ammo', base: { description: '完全补充床弩类武器的弹药。无法在对方装备兵法书时补给。', price: 3070, uses: 4 } },
    leishibao: { name: '礌石包', group: 'ammo', dlc: { description: '补充发石车类武器的弹药。', price: 550, uses: 3 } },
    daleishibao: { name: '大礌石包', group: 'ammo', dlc: { description: '完全补充发石车类武器的弹药。', price: 1080, uses: 3 } },
    jushinang: { name: '巨矢囊', group: 'ammo', dlc: { description: '补充床弩类武器的弹药。', price: 1690, uses: 4 } },
    dajushinang: { name: '大巨矢囊', group: 'ammo', dlc: { description: '完全补充床弩类武器的弹药。', price: 3070, uses: 4 } },
    gu: {
        name: '鼓',
        group: 'command',
        base: { description: '使我军一支部队战意高昂。', price: 1060, uses: 4 },
        dlc: { description: '使我军一支部队战意高昂。', price: 1060, uses: 4 }
    },
    chunjiu: { name: '醇酒', group: 'command', base: { description: '……会须一饮三百杯？', price: 2110, uses: 2 } },
    zheng: {
        name: '鉦',
        group: 'command',
        base: { description: '使我军一支部队谨慎行军。', price: 930, uses: 4 },
        dlc: { description: '使我军一支部队谨慎行军。', price: 930, uses: 4 }
    },
    jiao: {
        name: '角',
        group: 'command',
        base: { description: '使我军一支部队准备作战。', price: 1440, uses: 4 },
        dlc: { description: '使我军一支部队准备作战。', price: 1440, uses: 4 }
    },
    jia: {
        name: '笳',
        group: 'command',
        base: { description: '使敌军一支部队战意低落。', price: 1980, uses: 3 },
        dlc: { description: '使敌军一支部队战意低落。', price: 3480, uses: 3 }
    },
    xiao: {
        name: '箫',
        group: 'command',
        base: { description: '使敌军一支部队心乱畏战。', price: 2020, uses: 3 },
        dlc: { description: '使敌军一支部队心乱畏战。', price: 3020, uses: 3 }
    },
    jing: {
        name: '旌',
        group: 'command',
        base: { description: '解除部队的哗变、惊扰、混乱、内讧、讙譁状态。', price: 1370, uses: 5 },
        dlc: { description: '解除部队的疲弊、止步、乱阵、内讧状态。', price: 1370, uses: 5 }
    },
    hui: {
        name: '麾',
        group: 'command',
        base: { description: '解除部队的疲惫、止行、惊惧、愤怒、骄兵状态。', price: 1510, uses: 5 },
        dlc: { description: '解除将领的愤恚、畏葸、低落、师心状态。', price: 1510, uses: 5 }
    },
    fan: {
        name: '幡',
        group: 'command',
        base: { description: '使敌军一支部队轻敌冒进。', price: 1750, uses: 3 },
        dlc: { description: '使敌军一支部队轻敌冒进。', price: 3350, uses: 3 }
    },
    kuai: {
        name: '旝',
        group: 'command',
        base: { description: '使敌军一支部队阵势自乱。', price: 1750, uses: 3 },
        dlc: { description: '使我军一支部队再度行动。', price: 2560, uses: 2 }
    },
    dao: {
        name: '纛',
        group: 'command',
        base: { description: '使我军一支远程部队准备威慑敌军。', price: 1440, uses: 5 },
        dlc: { description: '使我军一支部队重新部署。', price: 1440, uses: 5 }
    },
    mao: {
        name: '旄',
        group: 'command',
        base: { description: '使我军一支部队再度行动。', price: 2560, uses: 2 },
        dlc: { description: '使敌军一支部队阵势自乱。', price: 3240, uses: 3 }
    },
    jiu: { name: '酒', group: 'command', dlc: { description: '……会须一饮三百杯？', price: 2110, uses: 2 } },
    qingbing: {
        name: '轻兵',
        group: 'recruit',
        base: { description: '征召的无甲步兵，可以编入轻步兵队中。', price: 3000, uses: 1, effects: ['军队整饬度−2'], priceVariable: '军队整饬度' }
    },
    qingqi: {
        name: '轻骑',
        group: 'recruit',
        base: {
            description: '征召的轻装骑手，可以编入轻骑兵队中，对胡服骑兵无效。',
            price: 5000,
            uses: 1,
            effects: ['军队整饬度−1'],
            priceVariable: '军队整饬度'
        }
    },
    jiashi: {
        name: '甲士',
        group: 'recruit',
        base: { description: '征召的带甲步兵，可以编入重步兵队中和器械队中。', price: 6000, uses: 1, effects: ['军队整饬度−1'], priceVariable: '军队整饬度' }
    },
    jiaqi: {
        name: '甲骑',
        group: 'recruit',
        base: { description: '征召的带甲骑手，可以编入重骑兵队中，对象兵无效。', price: 8000, uses: 1, effects: ['军队整饬度−1'], priceVariable: '军队整饬度' }
    },
    xiangfu: {
        name: '象伕',
        group: 'recruit',
        base: { description: '征召的驾驭大象的蛮族，可以编入象兵队中。', price: 8000, uses: 1, effects: ['军队整饬度−1'], priceVariable: '异族容忍度' }
    },
    bingfu: {
        name: '兵符',
        group: 'training',
        base: { description: '用于训练士兵，可以使主将获得技能点。', price: 5000, uses: 1, effects: ['军队整饬度+1'], priceVariable: '军队整饬度' },
        dlc: { description: '提升主将部曲上限。', price: 5000, uses: 1 }
    },
    manbingfashi: {
        name: '蛮兵法式',
        group: 'training',
        base: { description: '用于训练异族士兵，可以使主将获得技能点。', price: 5500, uses: 1, effects: ['异族容忍度+1'], priceVariable: '异族容忍度' }
    },
    gongchengyaolve: {
        name: '攻城要略',
        group: 'training',
        base: { description: '用于训练攻城器械，可以使主将获得技能点。', price: 5000, uses: 1, effects: ['军队整饬度+1'], priceVariable: '军队整饬度' }
    },
    tuntianling: {
        name: '屯田令',
        group: 'training',
        base: { description: '遣散部分士兵，使主将获得较多技能点。', price: 3500, uses: 1, effects: ['民心+1'], priceVariable: '军队整饬度' }
    },
    wunongling: {
        name: '务农令',
        group: 'training',
        base: { description: '遣散部分士兵，可以使主将获得更多技能点。', price: 3000, uses: 1, effects: ['民心+1'], priceVariable: '军队整饬度' },
        dlc: { description: '降低主将部曲上限，并回复主君好感。（仅冀州籍贯可使用）', price: 5000, uses: 1 }
    },
    xirongling: {
        name: '徙戎令',
        group: 'training',
        base: { description: '遣散异族士兵，可以使主将获得大量技能点。', price: 3000, uses: 1, priceVariable: '异族容忍度' }
    },
    quannongshu: {
        name: '劝农书',
        group: 'training',
        base: { description: '用于增强辎重队的恢复能力。', price: 3800, uses: 1, effects: ['民心+1'], priceVariable: '民心' }
    },
    daquandangqian: {
        name: '大泉当千',
        group: 'currency',
        dlc: {
            description: '三国时期，多有面值远超使用价值的铸币，如「直百五铢」「大泉当千」之俦，于快速掠夺民间财富的同时，亦使商品经济加速凋敝。',
            price: 2000,
            uses: 1
        }
    },
    daquanwuqian: {
        name: '大泉五千',
        group: 'currency',
        dlc: { description: '大泉五千系孙吴曾使用过的高额货币，后因面值过高而失去使用功能，被孙权下诏废止。', price: 10000, uses: 1 }
    },
    yan: {
        name: '盐',
        group: 'currency',
        dlc: { description: '考古所见商代时即有大规模「煮海为盐」之作业处，汉武帝时亦通过桑弘羊「盐铁官营」之策快速蓄集大量财富。', price: 8000, uses: 1 }
    },
    cha: {
        name: '茶',
        group: 'currency',
        dlc: { description: '汉代前，四川即已饮茶。至汉代时，茶已流行至全国，并在南北朝时逐渐传播至中国以外。', price: 12000, uses: 1 }
    },
    bingjin: {
        name: '饼金',
        group: 'currency',
        dlc: { description: '汉末商品经济凋敝，黄金遂逐渐退出流通领域，而更多用于铸造器物饰品。', price: 19998, uses: 1 }
    },
    sichou: {
        name: '丝绸',
        group: 'gift',
        base: { description: '用于提升部分角色的好感度。', price: 4800, uses: 1, effects: ['专制度−1'], priceVariable: '民心' }
    },
    xiyujuanzhou: {
        name: '西域卷轴',
        group: 'gift',
        base: { description: '用于提升部分角色的好感度。', price: 4800, uses: 1, effects: ['专制度−1'], priceVariable: '民心' }
    },
    xiyuwuqi: {
        name: '西域武器',
        group: 'gift',
        base: { description: '用于提升部分角色的好感度。', price: 4800, uses: 1, effects: ['专制度−1'], priceVariable: '民心' }
    },
    xiyufangju: {
        name: '西域防具',
        group: 'gift',
        base: { description: '用于提升部分角色的好感度。', price: 4800, uses: 1, effects: ['专制度−1'], priceVariable: '民心' }
    },
    putaojiu: {
        name: '蒲桃酒',
        group: 'gift',
        base: { description: '用于提升部分角色的好感度。', price: 4800, uses: 1, effects: ['专制度−1'], priceVariable: '民心' }
    },
    taishanyu: { name: '泰山玉', group: 'misc', base: { description: '泰山郡古产宝玉，虽无实用，但或许可以买个好价钱。', price: 15000, uses: 0 } },
    xianyu: { name: '咸鱼', group: 'misc', base: { description: '乐安、东莱郡临海，有鱼盐之利。抛开气味不谈，此物或许可资军用罢。', price: 910, uses: 3 } }
};
