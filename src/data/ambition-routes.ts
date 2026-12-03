// 本传隐藏数值「野心」的三线走势：整理自关卡词条里 zgzilmm 攻略注解（版本 E1.27）的「当前野心」记录。
//
// - 定军山之战战后判定：野心 88–100 习得「霸道Ⅲ」，45–54 习得「王道Ⅲ」，0–9 习得「帝道Ⅲ」。
//   注解按三个目标各给一条参考路线，逐个决策点记下所选选项与选后的野心值。
// - 初始野心为 50（寿张之战「野心-3」后为 47）。
// - 注解是数据来源：tests/ambition-routes.test.ts 会读出各关卡 MDX 里的「当前野心：N」，与这里逐一核对；
//   注解改了数值，这里要一起改。
// - policy 是注解里随选项注明的「施政倾向-政策」变化，只记写明的。

export type AmbitionRoute = 'ba' | 'wang' | 'di';

export interface AmbitionRouteInfo {
    id: AmbitionRoute;
    /** 路线名，即目标终极军略 */
    name: string;
    /** 判定区间（含两端） */
    band: readonly [number, number];
}

export const AMBITION_ROUTES: readonly AmbitionRouteInfo[] = [
    { id: 'ba', name: '霸道Ⅲ', band: [88, 100] },
    { id: 'wang', name: '王道Ⅲ', band: [45, 54] },
    { id: 'di', name: '帝道Ⅲ', band: [0, 9] }
];

export interface AmbitionChoice {
    /** 所选选项（照录注解）；没有选项的节点（如战场条件）写成条件本身 */
    choice: string;
    /** 选后的野心值 */
    value: number;
    /** 「施政倾向-政策」变为… */
    policy?: string;
}

export interface AmbitionPoint {
    /** 关卡词条 slug；初始值为 null */
    stage: string | null;
    /** 关卡名（图上的横轴标注） */
    stageTitle: string;
    /** 决策点说明 */
    event: string;
    routes: Readonly<Record<AmbitionRoute, AmbitionChoice>>;
    /** 注解只写了一个「当前野心」（三条路线相同） */
    writtenOnce?: true;
}

/** 三条路线做相同选择的节点 */
function same(choice: string, value: number, policy?: string): Record<AmbitionRoute, AmbitionChoice> {
    const entry = policy ? { choice, value, policy } : { choice, value };
    return { ba: entry, wang: entry, di: entry };
}

/** 判定所在关卡 */
export const AMBITION_JUDGMENT_STAGE = 'stage_27';

export const AMBITION_POINTS: readonly AmbitionPoint[] = [
    { stage: null, stageTitle: '初始', event: '初始值', routes: same('—', 50) },
    { stage: 'stage_05', stageTitle: '寿张之战', event: '占领寿张城（击破敌军＜5）', routes: same('击破敌军＜5', 47), writtenOnce: true },
    { stage: 'stage_05', stageTitle: '寿张之战', event: '战后：徐州屠城', routes: same('杀戮过重……', 37, '仁政') },
    { stage: 'stage_08', stageTitle: '平阳之战', event: '战后：亲自前往', routes: same('亲自前往-尝试劝说', 41), writtenOnce: true },
    { stage: 'stage_09', stageTitle: '小沛之战', event: '战前：枣祗对话', routes: same('敬则屯田之法……', 45, '儒法') },
    { stage: 'stage_11', stageTitle: '北海之战', event: '传国玉玺', routes: same('私藏玉玺', 75, '刑名') },
    {
        stage: 'stage_14',
        stageTitle: '邯郸之战',
        event: '战后：是否应许沮授离开',
        routes: {
            ba: { choice: '允许', value: 100, policy: '霸道' },
            wang: { choice: '拒绝', value: 45, policy: '儒法' },
            di: { choice: '拒绝', value: 45, policy: '儒法' }
        }
    },
    {
        stage: 'stage_16',
        stageTitle: '南皮之战',
        event: '战场：敌辎重队出城',
        routes: {
            ba: { choice: '趁乱杀入城内', value: 100 },
            wang: { choice: '趁乱杀入城内', value: 51 },
            di: { choice: '放任百姓离去', value: 36, policy: '仁政' }
        }
    },
    {
        stage: 'stage_16',
        stageTitle: '南皮之战',
        event: '战后',
        routes: { ba: { choice: '……', value: 95 }, wang: { choice: '……', value: 46 }, di: { choice: '……', value: 31 } }
    },
    {
        stage: 'stage_21',
        stageTitle: '汉中之战（一）',
        event: '剧情：天子圣威',
        routes: {
            ba: { choice: '确实是天子圣威', value: 90 },
            wang: { choice: '确实是天子圣威', value: 41, policy: '仁政' },
            di: { choice: '确实是天子圣威', value: 26, policy: '黄老' }
        }
    },
    {
        stage: 'stage_22',
        stageTitle: '潼关之战（上）',
        event: '战场：韩籁三问',
        routes: {
            ba: { choice: '怀柔即可 / 以力破之 / ……', value: 92 },
            wang: { choice: '那是自然 / 以力破之 / ……', value: 49, policy: '儒法' },
            di: { choice: '怀柔即可 / 以力破之 / ……', value: 28, policy: '黄老' }
        }
    },
    {
        stage: 'stage_23',
        stageTitle: '潼关之战（下）',
        event: '战场：马超出击',
        routes: {
            ba: { choice: '好……', value: 85 },
            wang: { choice: '好……', value: 42, policy: '仁政' },
            di: { choice: '好……', value: 21 }
        }
    },
    {
        stage: 'stage_23',
        stageTitle: '潼关之战（下）',
        event: '战后：曹操进魏公',
        routes: { ba: { choice: '……', value: 79 }, wang: { choice: '……', value: 36 }, di: { choice: '……', value: 15 } }
    },
    {
        stage: 'stage_23',
        stageTitle: '潼关之战（下）',
        event: '战后：营救荀彧',
        routes: {
            ba: { choice: '吊民伐罪', value: 84 },
            wang: { choice: '吊民伐罪', value: 41 },
            di: { choice: '直言强谏', value: 10, policy: '无为' }
        }
    },
    {
        stage: 'stage_25',
        stageTitle: '冀城争夺战',
        event: '战后：麹演事件',
        routes: {
            ba: { choice: '笼络麹演', value: 89 },
            wang: { choice: '笼络麹演', value: 46, policy: '儒法' },
            di: { choice: '笼络麹演', value: 15 }
        }
    },
    {
        stage: 'stage_27',
        stageTitle: '定军山之战',
        event: '战场：郭淮请廖豪接管指挥',
        routes: {
            ba: { choice: '同意', value: 91 },
            wang: { choice: '拒绝', value: 38 },
            di: { choice: '拒绝', value: 7, policy: '无为' }
        }
    },
    {
        stage: 'stage_27',
        stageTitle: '定军山之战',
        event: '战后：判定',
        routes: {
            ba: { choice: '割据凉州', value: 100 },
            wang: { choice: '割据凉州', value: 48, policy: '儒法' },
            di: { choice: '上表陈说', value: 0 }
        }
    }
];
