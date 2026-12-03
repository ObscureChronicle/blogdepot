// 各关卡的胜败条件：由 SRPG Studio 工程文件（.srpgs）的地图数据与「变更胜利/败北条件」事件整理而来。
// 本传取自本传工程文件，星命诀（stage_DLC_*）取自星命诀工程文件。
//
// - 文字照录游戏原文，只去掉句末的「。」；「？？？」是游戏内隐藏的条件，原样保留。
// - `changes` 是战斗中由事件改写的条件，按通常的触发先后排列；某一侧省略表示该侧不变。
// - 本传的难度分支取自事件里的难度条件：敉宁、信步为一组，履冰为一组，危亡及以上为一组。
// - 星命诀的难度由变量判定，工程文件里只能看出条件写在「难度设定」事件里，无法确定对应哪一档难度，故注为「视难度而定」。
// - 星命诀的「星命之夜」（stage_DLC_10）没有战斗，「官渡之战（袁绍方）」（stage_DLC_13）是分支导览页，均不登记；
//   工程文件里的「东武阳围城战」尚无词条，未收录。

export interface StageObjectiveSet {
    /** 胜利条件，省略表示不变 */
    victory?: readonly string[];
    /** 败北条件，省略表示不变 */
    defeat?: readonly string[];
}

export interface StageObjectiveChange extends StageObjectiveSet {
    /** 触发时机 */
    trigger: string;
    /** 仅在部分难度下生效时注明，如「履冰及以上」 */
    difficulty?: string;
}

export interface StageObjectives {
    initial: Required<StageObjectiveSet>;
    changes?: readonly StageObjectiveChange[];
}

const LIAOHAO = '廖豪败退';
const CAOCAO = '曹操败退';
const JUSHOU = '沮授败退';
const YUANSHAO = '袁绍败退';
const DLC_DIFFICULTY = '视难度而定';

/** 键为关卡词条的 slug（src/content/projects/stage/ 下的文件名）。 */
export const STAGE_OBJECTIVES: Readonly<Record<string, StageObjectives>> = {
    stage_01: { initial: { victory: ['击退敌首领', '击退所有敌军'], defeat: [LIAOHAO] } },
    stage_02: { initial: { victory: ['击退徐荣', '曹操脱逃至安全地点'], defeat: [LIAOHAO, CAOCAO] } },
    stage_03: { initial: { victory: ['击退白绕'], defeat: [LIAOHAO, CAOCAO] } },
    stage_04: {
        initial: { victory: ['占领黑山贼本阵', '击退白绕'], defeat: [CAOCAO, LIAOHAO] },
        changes: [
            { trigger: '占领贼砦后', victory: ['等待黑山贼到来'] },
            { trigger: '眭固、於夫罗回师（计策成功）', victory: ['击退眭固'] },
            { trigger: '传令兵逃脱（计策失败）', victory: ['击退眭固、白绕、於夫罗'] }
        ]
    },
    stage_05: {
        initial: { victory: ['占领寿张城'], defeat: [LIAOHAO, CAOCAO] },
        changes: [{ trigger: '占领寿张城、袁术军到来后', victory: ['击败袁术'] }]
    },
    stage_06: { initial: { victory: ['坚守20回合', '击退吕布'], defeat: [LIAOHAO, '荀彧败退（危亡难度限定）', '鄄城陷落'] } },
    stage_07: { initial: { victory: ['坚持20回合', '击退吕布'], defeat: [LIAOHAO, CAOCAO] } },
    stage_08: { initial: { victory: ['击退臧霸'], defeat: [LIAOHAO] } },
    stage_09: {
        initial: { victory: ['击退高顺'], defeat: [LIAOHAO, '夏侯惇败退', '刘备败退'] },
        changes: [
            { trigger: '夏侯惇与高顺交战负伤后', victory: ['夏侯惇撤退至指定地点', '击败高顺'] },
            { trigger: '夏侯惇撤退后选择「救援刘备」（选「撤退」则直接胜利）', victory: ['击败高顺'], defeat: [LIAOHAO, '刘备败退'] }
        ]
    },
    stage_10: { initial: { victory: ['击退吕布'], defeat: [LIAOHAO, CAOCAO] } },
    stage_11: { initial: { victory: ['击退袁谭'], defeat: [LIAOHAO] } },
    stage_12: { initial: { victory: ['占领蓼城', '击退袁谭'], defeat: [LIAOHAO] } },
    stage_13: { initial: { victory: ['击退袁绍'], defeat: [LIAOHAO, CAOCAO] } },
    stage_14: {
        initial: { victory: ['占领邯郸城'], defeat: [LIAOHAO] },
        changes: [{ trigger: '袁谭军登场后', defeat: [LIAOHAO, '邯郸城被袁谭军占领'] }]
    },
    stage_15: {
        initial: { victory: ['占领邺城'], defeat: [LIAOHAO] },
        changes: [{ trigger: '开场', difficulty: '危亡及以上', victory: ['占领邺城，且击退审配、沮授'] }]
    },
    stage_16: { initial: { victory: ['击退袁谭'], defeat: [LIAOHAO] } },
    stage_17: { initial: { victory: ['击退所有敌军', '击退蹋顿'], defeat: [LIAOHAO, CAOCAO] } },
    stage_18: {
        initial: { victory: ['击退刘表'], defeat: [LIAOHAO] },
        changes: [{ trigger: '第十回合，刘琮决定投降后', victory: ['与刘琮对话'] }]
    },
    stage_19: { initial: { victory: ['击退刘备'], defeat: [LIAOHAO, '刘备脱逃至指定地点'] } },
    stage_20: { initial: { victory: ['曹操抵达指定地点'], defeat: [LIAOHAO, CAOCAO] } },
    stage_21: { initial: { victory: ['击退张鲁'], defeat: [LIAOHAO] } },
    stage_22: { initial: { victory: ['击退马超', '坚持20回合'], defeat: [LIAOHAO, '夏侯渊败退（危亡难度限定）'] } },
    stage_23: { initial: { victory: ['击退马超、韩遂'], defeat: [LIAOHAO, CAOCAO, '夏侯渊败退（危亡难度限定）'] } },
    stage_24: { initial: { victory: ['击退马超'], defeat: [LIAOHAO, '韩籁败退（危亡难度限定）'] } },
    stage_25: {
        initial: { victory: ['占领冀城'], defeat: [LIAOHAO] },
        changes: [
            { trigger: '姜维与杨阜对话、杨阜投诚后', victory: ['击退马超、马岱、庞德'], defeat: [LIAOHAO, '杨阜败退', '冀城陷落'] },
            { trigger: '姜维未与杨阜对话即被击退后', victory: ['击退马超、马岱、庞德'], defeat: [LIAOHAO, '冀城陷落'] }
        ]
    },
    stage_26: { initial: { victory: ['击退张鲁'], defeat: [LIAOHAO] } },
    stage_27: {
        initial: { victory: ['击退黄忠', '占领定军山'], defeat: [LIAOHAO] },
        changes: [
            { trigger: '夏侯渊阵亡后', difficulty: '敉宁、信步', victory: ['坚守20回合', '击退刘备'] },
            { trigger: '夏侯渊阵亡后', difficulty: '履冰及以上', victory: ['坚守30回合', '击退刘备'] }
        ]
    },
    stage_28: {
        initial: { victory: ['进军玉门关', '击退张进'], defeat: [LIAOHAO, '曹真败退'] },
        changes: [{ trigger: '廖豪与沮授对话、叛变后', victory: ['击退曹真'], defeat: [LIAOHAO] }]
    },
    stage_29: {
        initial: { victory: ['击退曹丕'], defeat: [LIAOHAO] },
        changes: [{ trigger: '徐晃断后、廖豪突击曹丕时', defeat: [LIAOHAO, '曹丕撤退至指定地点'] }]
    },
    stage_30: {
        initial: { victory: ['廖豪抵达指定地点'], defeat: [LIAOHAO, '沮授败退（危亡难度限定）'] },
        changes: [{ trigger: '遭遇马岱伏兵、张郃加入后', victory: ['廖豪抵达指定地点', '击退魏延'] }]
    },
    stage_31: { initial: { victory: ['击退诸葛亮'], defeat: [LIAOHAO, '曹真败退', '郭淮败退（危亡难度限定）'] } },
    stage_31ex: {
        initial: { victory: ['击退唐蹏'], defeat: [LIAOHAO, '郝昭败退'] },
        changes: [{ trigger: '麹演不在队时', victory: ['击退麹英'] }]
    },
    stage_32: {
        initial: { victory: ['坚持30回合', '击退魏延'], defeat: ['郝昭败退', '南郑城陷落'] },
        changes: [
            { trigger: '开场', difficulty: '敉宁、信步', victory: ['坚持20回合', '击退魏延'] },
            { trigger: '诸葛亮、王双到来后', difficulty: '敉宁、信步', victory: ['坚持20回合', '击退诸葛亮'] },
            { trigger: '诸葛亮、王双到来后', difficulty: '履冰及以上', victory: ['坚持30回合', '击退诸葛亮'] }
        ]
    },
    stage_33: {
        initial: {
            victory: ['坚持20回合，且至少占领两处据点', '击退陈式', '所有据点全部被我军占领'],
            defeat: [LIAOHAO, '所有据点全部遭蜀军占领', '沮授败退（危亡难度限定）']
        }
    },
    stage_34: { initial: { victory: ['击退诸葛亮', '进军阳平关'], defeat: [LIAOHAO, '曹真败退（危亡难度限定）'] } },
    stage_35: { initial: { victory: ['击退蒋琬、费祎'], defeat: [LIAOHAO, '姜维败退（危亡难度限定）'] } },
    stage_36: { initial: { victory: ['设法劝降刘禅', '击退刘禅'], defeat: [LIAOHAO] } },
    stage_37: { initial: { victory: ['击退陆逊'], defeat: [LIAOHAO, '两处我军据点均被敌军占据'] } },
    stage_37ex: { initial: { victory: ['占领全部蜀军据点', '与游楚对话'], defeat: [LIAOHAO, '文彧败退'] } },
    stage_38: { initial: { victory: ['击退曹爽'], defeat: ['沮授败退', '文彧败退'] } },
    stage_39: {
        initial: { victory: ['击退王昶，并占领襄阳城'], defeat: [LIAOHAO] },
        changes: [{ trigger: '攻入襄阳城、邓艾封城点火后', victory: ['坚持20回合'] }]
    },
    stage_39ex: { initial: { victory: ['击退郭淮、费曜'], defeat: ['沮授败退', '文彧败退', '夏侯霸败退（危亡难度限定）'] } },
    stage_40: { initial: { victory: ['廖豪抵达西北方指定地点'], defeat: [LIAOHAO, '沮授败退'] } },
    stage_41: { initial: { victory: ['击退郭淮'], defeat: [LIAOHAO, '沮授败退', '文彧败退（危亡难度限定）'] } },
    stage_42: {
        initial: { victory: ['击退王昶，且占领陈仓城'], defeat: [LIAOHAO] },
        changes: [
            { trigger: '陈泰毁坏第四处桥梁后', difficulty: '敉宁、信步', victory: ['占领军粮库'], defeat: [LIAOHAO, '超过30回合'] },
            { trigger: '陈泰毁坏第四处桥梁后', difficulty: '履冰及以上', victory: ['占领军粮库'], defeat: [LIAOHAO, '超过15回合'] },
            { trigger: '占领军粮库或陈仓城、司马懿军出现后', victory: ['廖豪撤退至指定地点', '击退司马懿、邓艾、牛金'], defeat: [LIAOHAO] }
        ]
    },
    stage_43: { initial: { victory: ['击退司马懿'], defeat: [LIAOHAO] } },
    stage_44: {
        initial: { victory: ['坚持20回合', '击退谯周、张翼、陈式'], defeat: ['姜维败退'] },
        changes: [{ trigger: '第八回合，沮授等人来援后', victory: ['？？？', '？？？', '击退谯周'], defeat: ['沮授败退'] }]
    },
    stage_44ex: {
        initial: { victory: ['坚持10回合'], defeat: ['郝昭败退', '所有城门均被击破'] },
        changes: [{ trigger: '第十回合，廖豪来援后', victory: ['击退孙綝'], defeat: [LIAOHAO, '郝昭败退', '所有城门均被击破'] }]
    },
    stage_45: {
        initial: { victory: ['？？？'], defeat: ['曹髦败退'] },
        changes: [
            { trigger: '司马昭军变为敌军后', victory: ['击退司马昭'], defeat: ['曹髦败退', '夏侯和败退', '夏侯玄败退'] },
            { trigger: '夏侯玄与刘陶对话后', victory: ['设法使夏侯和脱逃至地图西侧'], defeat: ['夏侯和败退'] }
        ]
    },
    stage_45ex: {
        initial: { victory: ['坚持20回合', '击退司马师', '？？？'], defeat: ['毌丘俭败退'] },
        changes: [
            { trigger: '文鸯阵亡、文虎以「文鸯」之名出击后', defeat: ['毌丘俭败退', '「文鸯」败退'] },
            { trigger: '诸葛诞到来后', victory: ['「文鸯」撤退至指定地点'], defeat: ['「文鸯」败退', '廖纮败退'] }
        ]
    },
    stage_46: {
        initial: { victory: ['廖纮抵达西南方指定地点', '？？？'], defeat: ['超过30回合'] },
        changes: [
            { trigger: '我军接近西南脱逃点后', difficulty: '敉宁、信步、履冰', victory: ['击退王昶，且廖纮抵达西南角', '？？？'], defeat: ['廖纮败退'] },
            { trigger: '我军接近西南脱逃点后', difficulty: '危亡及以上', victory: ['击退西南晋军，且廖纮抵达西南角', '？？？'], defeat: ['廖纮败退'] }
        ]
    },
    stage_DLC_01: { initial: { victory: ['击退曹操'], defeat: [YUANSHAO] } },
    stage_DLC_02: {
        initial: { victory: ['击退挛鞮於夫罗'], defeat: [JUSHOU] },
        changes: [{ trigger: '开场（「难度设定」事件）', difficulty: DLC_DIFFICULTY, defeat: [JUSHOU, '麹义败退'] }]
    },
    stage_DLC_03: {
        initial: { victory: ['坚持15回合', '击退麹义'], defeat: [JUSHOU, '耿武、闵纯、郭图均败退'] },
        changes: [{ trigger: '公孙瓒到来后', victory: ['坚守15回合', '击退公孙瓒'] }]
    },
    stage_DLC_04: {
        initial: { victory: ['击退眭固、白绕'], defeat: [JUSHOU] },
        changes: [{ trigger: '开场（「难度设定」事件）', difficulty: DLC_DIFFICULTY, defeat: [JUSHOU, CAOCAO] }]
    },
    stage_DLC_05: {
        initial: { victory: ['坚持15回合', '击退公孙瓒'], defeat: [JUSHOU] },
        changes: [{ trigger: '开场（「难度设定」事件）', difficulty: DLC_DIFFICULTY, defeat: [YUANSHAO, JUSHOU] }]
    },
    stage_DLC_06: {
        initial: { victory: ['击退所有敌军'], defeat: [JUSHOU] },
        changes: [{ trigger: '打通黑山两处道路后', victory: ['击退张燕'] }]
    },
    stage_DLC_08: {
        initial: { victory: ['击退公孙瓒'], defeat: [JUSHOU, '麹义败退'] },
        changes: [
            { trigger: '田畴到来后', victory: ['保护田畴'], defeat: [JUSHOU, '麹义败退', '田畴败退'] },
            { trigger: '田畴攻破易京城门后', victory: ['击退公孙纪'], defeat: [JUSHOU, '麹义败退', '田畴败退'] }
        ]
    },
    stage_DLC_09: {
        initial: { victory: ['突破易京', '击退公孙瓒'], defeat: [JUSHOU, YUANSHAO] },
        changes: [{ trigger: '田畴的地道完成后', victory: ['击退公孙瓒'] }]
    },
    stage_DLC_11: {
        initial: { victory: ['击退黎阳守军'], defeat: [JUSHOU, '颜良败退'] },
        changes: [
            { trigger: '攻下黎阳、准备渡河后（或曹操先行到来时）', victory: ['击退白马守军'] },
            { trigger: '看破曹操伏兵后', victory: ['击退曹操'] }
        ]
    },
    stage_DLC_12: { initial: { victory: ['击退曹操'], defeat: [JUSHOU, '文丑败退', '刘备败退'] } },
    stage_DLC_13_1: { initial: { victory: ['击退曹操'], defeat: [YUANSHAO] } },
    stage_DLC_13_2: { initial: { victory: ['击退曹军所有主帅'], defeat: [YUANSHAO, JUSHOU] } },
    stage_DLC_13_3: { initial: { victory: ['击退曹操、夏侯惇', '击退荀彧、廖豪'], defeat: [YUANSHAO, JUSHOU] } }
};
