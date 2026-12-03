// 本传队友的军略成长：军略领悟顺序、各技能等级的所需等级，以及特质的习得等级。
// 由 scripts/import-art-of-war-growth.ts 从成长表生成，请勿手改；表格更新后重新运行脚本。
// 军略的持续、冷却与数值以军略词条为准，不在这里。
import type { CharacterGrowth } from '../utils/art-of-war-growth';

export const ART_OF_WAR_GROWTH: Readonly<Record<string, CharacterGrowth>> = {
    liaohao: {
        name: '廖豪',
        routes: [
            {
                route: '武勇路线',
                arts: [
                    { name: '鼓舞', levels: ['剧情', 5, 22] },
                    { name: '练兵', levels: [3, 9] },
                    { name: '威吓', levels: [7, 16] },
                    { name: '猛进', levels: [11, 31, 41] },
                    { name: '喝阻', levels: [14, 25, 35] },
                    { name: '神速', levels: [null, null, '剧情'] },
                    { name: '突袭', levels: [27, 39, 46] },
                    { name: '冲阵', levels: ['33/剧情', '43/剧情', '48/剧情', '仅剧情', '仅剧情', '仅剧情', '仅剧情', null, '仅剧情'] },
                    { name: '死战', levels: [37, 44, 50] },
                    { name: ['霸道', '王道', '帝道'], levels: ['剧情', '剧情', '剧情'], note: '剧情领悟，按能力值判定为霸道、王道或帝道' }
                ],
                traits: [
                    { name: '青徐', level: '初始' },
                    { name: '豪桀', level: '初始' },
                    { name: '长驱', level: 19 },
                    { name: '骁勇', level: 29 }
                ]
            },
            {
                route: '智略路线',
                arts: [
                    { name: '奇袭', levels: ['剧情', 34, 44] },
                    { name: '练兵', levels: [3, 9] },
                    { name: '扬威', levels: [7, 16, 39] },
                    { name: '猛进', levels: [11, 31, 41] },
                    { name: '挑衅', levels: [14, 25, 35] },
                    { name: '神速', levels: [null, null, '剧情'] },
                    { name: '伏兵', levels: [37, 41] },
                    { name: '冲阵', levels: ['33/剧情', '43/剧情', '48/剧情', '仅剧情', '仅剧情', '仅剧情', '仅剧情', null, '仅剧情'] },
                    { name: '饬令', levels: [37, 45, 49] },
                    { name: ['霸道', '王道', '帝道'], levels: ['剧情', '剧情', '剧情'], note: '剧情领悟，按能力值判定为霸道、王道或帝道' }
                ],
                traits: [
                    { name: '青徐', level: '初始' },
                    { name: '豪桀', level: '初始' },
                    { name: '明候', level: 19 },
                    { name: '审慎', level: 29 }
                ]
            }
        ]
    },
    zaozhi: {
        name: '枣祗',
        routes: [
            {
                arts: [
                    { name: '坚壁', levels: [14, 21] },
                    { name: '怀迩', levels: [17, 29] },
                    { name: '訾詈', levels: [25] }
                ],
                traits: [
                    { name: '中原', level: '初始' },
                    { name: '能吏', level: 2 },
                    { name: '审慎', level: 6 },
                    { name: '饶用', level: 10 }
                ]
            }
        ]
    },
    xunyu: {
        name: '荀彧',
        routes: [
            {
                arts: [
                    { name: '建言', levels: [null, '初始', 20] },
                    { name: '回归', levels: [null, null, '初始'] },
                    { name: '伪报', levels: [4, 16, 28] },
                    { name: '牵制', levels: [6, 12, 30] },
                    { name: '离间', levels: [14, 25] },
                    { name: '眩惑', levels: [18, 40] },
                    { name: '劝诱', levels: [24, 27] },
                    { name: '心战', levels: [32, 42, 46] },
                    { name: '攻心', levels: [34, 44, 50] },
                    { name: '劝谕', levels: [36, 38, 48] }
                ],
                traits: [
                    { name: '中原', level: '初始' },
                    { name: '世家', level: 2 },
                    { name: '机鉴', level: 10 }
                ]
            }
        ]
    },
    lidian: {
        name: '李典',
        routes: [
            {
                arts: [
                    { name: '坚壁', levels: [3, 9, 36] },
                    { name: '翼出', levels: [5, 13] },
                    { name: '佯败', levels: [7, 17] },
                    { name: '突袭', levels: [11, 19] },
                    { name: '劳师', levels: [15, 21] },
                    { name: '洞见', levels: [24, 28] },
                    { name: '建言', levels: [30, 33] },
                    { name: '勘破', levels: [39, 42] }
                ],
                traits: [
                    { name: '中原', level: '初始' },
                    { name: '豪桀', level: '初始' },
                    { name: '掎角', level: 22 },
                    { name: '审慎', level: 26 }
                ]
            }
        ]
    },
    changba: {
        name: '昌霸',
        routes: [
            {
                arts: [
                    { name: '秣马', levels: [6, 14, 24] },
                    { name: '强袭', levels: [8, 17] },
                    { name: '兵锋', levels: [20] },
                    { name: '破竹', levels: [22, 34] },
                    { name: '治军', levels: [39] },
                    { name: '督战', levels: [44] }
                ],
                traits: [
                    { name: '青徐', level: '初始' },
                    { name: '狼顾', level: '初始' },
                    { name: '景从', level: 4 },
                    { name: '侵攻', level: 11 }
                ]
            }
        ]
    },
    zangba: {
        name: '臧霸',
        routes: [
            {
                arts: [
                    { name: '强攻', levels: [5, 12, 23] },
                    { name: '喝阻', levels: [9, 16, 29] },
                    { name: '砥砺', levels: [19, 33, 40] },
                    { name: '叱咤', levels: [26, 37] },
                    { name: '虎威', levels: [44] }
                ],
                traits: [
                    { name: '中原', level: '初始' },
                    { name: '豪桀', level: '初始' }
                ]
            }
        ]
    },
    liuye: {
        name: '刘晔',
        routes: [
            {
                arts: [
                    { name: '建言', levels: ['初始', 22] },
                    { name: '流言', levels: [3, 9, 38] },
                    { name: '暗杀', levels: [5, 16] },
                    { name: '挑衅', levels: [7, 11, 24] },
                    { name: '扬威', levels: [13, 30, 44] },
                    { name: '破橹', levels: [18, 40, 47] },
                    { name: '洞见', levels: [20, 32, 46] },
                    { name: '兵诈', levels: [26, 34, 47] },
                    { name: '空城', levels: [28] },
                    { name: '霹雳', levels: [36, 42, 50] }
                ],
                traits: [
                    { name: '荆扬', level: '初始' },
                    { name: '先识', level: 14 },
                    { name: '绳准', level: 31 }
                ]
            }
        ]
    },
    yuejin: {
        name: '乐进',
        routes: [
            {
                arts: [
                    { name: '秣马', levels: [5, 18, 33] },
                    { name: '猛进', levels: [8, 21, 36] },
                    { name: '叱咤', levels: [15, 27, 42] },
                    { name: '批亢', levels: [24] },
                    { name: '闯阵', levels: [30, 39] }
                ],
                traits: [
                    { name: '河北', level: '初始' },
                    { name: '当先', level: 2 },
                    { name: '先登', level: 11 }
                ]
            }
        ]
    },
    jushou: {
        name: '沮授',
        routes: [
            {
                route: '监军路线',
                arts: [
                    { name: '监军', levels: [5, 14, 45] },
                    { name: '严阵', levels: [8, 16, 35] },
                    { name: '激励', levels: [9, 22, 32] },
                    { name: '治军', levels: [10, 19, 30] },
                    { name: '奋战', levels: [12, 27] },
                    { name: '绸缪', levels: [17, 33, 48] },
                    { name: '委蛇', levels: [21, 42] },
                    { name: '深垒', levels: [24, 40, 46] },
                    { name: '佯败', levels: [26, 36] },
                    { name: '八阵', levels: [43, 50] }
                ],
                traits: [
                    { name: '河北', level: '初始' },
                    { name: '景从', level: 3 },
                    { name: '赤心', level: 29 }
                ]
            },
            {
                route: '忠志路线',
                arts: [
                    { name: '监军', levels: [5, 14, 45] },
                    { name: '建言', levels: [8, 16, 35] },
                    { name: '激励', levels: [9, 22, 32] },
                    { name: '督战', levels: [10, 19, 30] },
                    { name: '奋战', levels: [12, 27] },
                    { name: '绸缪', levels: [17, 33, 48] },
                    { name: '委蛇', levels: [21, 42] },
                    { name: '深垒', levels: [24, 40, 46] },
                    { name: '佯败', levels: [26, 36] },
                    { name: '饬令', levels: [44, 50] }
                ],
                traits: [
                    { name: '河北', level: '初始' },
                    { name: '赤心', level: 29 },
                    { name: '忠志', level: 38 },
                    { name: '齐心', level: 43 }
                ]
            },
            {
                route: '谋士路线',
                arts: [
                    { name: '监军', levels: [5, 14, 45] },
                    { name: '建言', levels: [8, 16, 35] },
                    { name: '激励', levels: [9, 22, 32] },
                    { name: '治军', levels: [10, 19, 30] },
                    { name: '奋战', levels: [12, 27] },
                    { name: '绸缪', levels: [17, 33, 48] },
                    { name: '委蛇', levels: [21, 42] },
                    { name: '深垒', levels: [24, 40, 46] },
                    { name: '佯败', levels: [26, 36] },
                    { name: '勘破', levels: [44, 50] }
                ],
                traits: [
                    { name: '河北', level: '初始' },
                    { name: '赤心', level: 29 },
                    { name: '掎角', level: 38 },
                    { name: '辅弼', level: 43 }
                ]
            }
        ]
    },
    juhu: {
        name: '沮鹄',
        routes: [
            {
                arts: [
                    { name: '坚壁', levels: ['初始', 16, 49] },
                    { name: '伪报', levels: [9, 31, 48] },
                    { name: '眩惑', levels: [22, 47] },
                    { name: '监军', levels: [35, 42] },
                    { name: '昂扬', levels: [39, 45] }
                ],
                traits: [
                    { name: '河北', level: '初始' },
                    { name: '输送', level: 18 },
                    { name: '处下', level: 27 },
                    { name: '心眼', level: 50 }
                ]
            }
        ]
    },
    zhongyao: {
        name: '钟繇',
        routes: [
            {
                arts: [
                    { name: '都护', levels: [7] },
                    { name: '建言', levels: [10, 27] },
                    { name: '柔远', levels: [13, 30, 40] },
                    { name: '宣慰', levels: [16, 33] },
                    { name: '羁縻', levels: [22, 43] },
                    { name: '推敲', levels: [36, 46] }
                ],
                traits: [
                    { name: '关中', level: '初始' },
                    { name: '世家', level: '初始' },
                    { name: '募兵', level: 4 },
                    { name: '书蠹', level: 19 },
                    { name: '齐心', level: 24, replaces: '募兵' }
                ]
            }
        ]
    },
    haozhao: {
        name: '郝昭',
        routes: [
            {
                arts: [
                    { name: '坚壁', levels: ['初始', 12, 30] },
                    { name: '奋起', levels: [5, 16] },
                    { name: '墨守', levels: [8, 20, 39] },
                    { name: '牵制', levels: [10, 26] },
                    { name: '严阵', levels: [14, 28, 32] },
                    { name: '兵锋', levels: [22, 37, 42] },
                    { name: '画圉', levels: ['剧情', 34, 48] },
                    { name: '绸缪', levels: [35, 44] },
                    { name: '完璧', levels: [41, 46, 50] }
                ],
                traits: [
                    { name: '幽并', level: '初始' },
                    { name: '刚胆', level: 3 },
                    { name: '一心', level: 18 },
                    { name: '铁壁', level: 24 }
                ]
            }
        ]
    },
    zhanghe: {
        name: '张郃',
        routes: [
            {
                arts: [
                    { name: '盘桓', levels: [3, 11, 24] },
                    { name: '神速', levels: [5, 18] },
                    { name: '牵制', levels: [9, 20] },
                    { name: '深垒', levels: [13, 30] },
                    { name: '虚实', levels: [16, 39] },
                    { name: '奇袭', levels: [22, 34, 44] },
                    { name: '伏兵', levels: [28, 36, 46] },
                    { name: '嚄唶', levels: [32, 42, 49] }
                ],
                traits: [
                    { name: '河北', level: '初始' },
                    { name: '九变', level: 7 },
                    { name: '堪舆', level: 26 }
                ]
            }
        ]
    },
    xiahouba: {
        name: '夏侯霸',
        routes: [
            {
                arts: [
                    { name: '秣马', levels: [4, 10, 31] },
                    { name: '喝阻', levels: [7, 16] },
                    { name: '猛进', levels: [13, 25] },
                    { name: '掠袭', levels: [19, 37, 46], note: 'Ⅲ：领悟剽掠则代替该技能' },
                    { name: '闯阵', levels: [28, 40, 48] },
                    { name: '嚄唶', levels: [34, 43, 50] },
                    { name: '剽掠', levels: [null, null, '剧情'] }
                ],
                traits: [
                    { name: '中原', level: '初始' },
                    { name: '当先', level: 22 }
                ]
            }
        ]
    },
    hanlai: {
        name: '韩籁',
        routes: [
            {
                arts: [
                    { name: '回归', levels: [3, 23] },
                    { name: '怀迩', levels: [9, 15, 25] },
                    { name: '招抚', levels: [11, 19, 43] },
                    { name: '劝诱', levels: [13, 29, 41] },
                    { name: '昂扬', levels: [17, 35] },
                    { name: '巧言', levels: [31, 45] },
                    { name: '羁縻', levels: [33, 39, 47] },
                    { name: '劝谕', levels: [37, 50] }
                ],
                traits: [
                    { name: '雍凉', level: '初始' },
                    { name: '世家', level: '初始' },
                    { name: '和衷', level: 5 },
                    { name: '针砭', level: 7 },
                    { name: '悬壶', level: 21, replaces: '针砭' },
                    { name: '回天', level: 27, replaces: '悬壶' }
                ]
            }
        ]
    },
    majun: {
        name: '马钧',
        routes: [
            {
                arts: [
                    { name: '机杼', levels: [3, 11, 22] },
                    { name: '技击', levels: [6, 16, 40] },
                    { name: '格物', levels: [14, 34, 43] },
                    { name: '发微', levels: [19, 32, 45] },
                    { name: '流转', levels: [25, 36, 48] },
                    { name: '天工', levels: [28, 38, 50] }
                ],
                traits: [
                    { name: '关中', level: '初始' },
                    { name: '稽考', level: '初始' },
                    { name: '巧匠', level: 9 },
                    { name: '神工', level: 30 }
                ]
            }
        ]
    },
    quyan: {
        name: '麹演',
        routes: [
            {
                arts: [
                    { name: '强攻', levels: [14, 20, 45] },
                    { name: '叱咤', levels: [16, 29] },
                    { name: '猛进', levels: [18, 33, 41] },
                    { name: '掠袭', levels: [25, 35, 50] },
                    { name: '死战', levels: [38, 48] }
                ],
                traits: [
                    { name: '西羌', level: '初始' },
                    { name: '狼顾', level: 4 },
                    { name: '羌战', level: 7 },
                    { name: '景从', level: 10 },
                    { name: '跖道', level: 25 }
                ]
            }
        ]
    },
    yanpu: {
        name: '阎圃',
        routes: [
            {
                arts: [
                    { name: '言谶', levels: [3, 12, 20] },
                    { name: '激励', levels: [9, 31] },
                    { name: '劝诱', levels: [11, 16, 26] },
                    { name: '祈禳', levels: [14, 24, 36] },
                    { name: '诅楚', levels: [18, 38, 47] },
                    { name: '厌胜', levels: [27, 40, 45] },
                    { name: '钦天', levels: [29, 34, 41] },
                    { name: '巫蛊', levels: [32, 43, 49] }
                ],
                traits: [
                    { name: '巴蜀', level: '初始' },
                    { name: '鬼道', level: 5 },
                    { name: '针砭', level: 7 },
                    { name: '悬壶', level: 22, replaces: '针砭' }
                ]
            }
        ]
    },
    jiangwei: {
        name: '姜维',
        routes: [
            {
                arts: [
                    { name: '翼出', levels: [3, 17, 29] },
                    { name: '挑衅', levels: [5, 15, 21] },
                    { name: '空城', levels: [7, 13] },
                    { name: '虚实', levels: [9, 27, 37] },
                    { name: '奇正', levels: [19, 31, 47] },
                    { name: '兵诈', levels: [23, 33, 43] },
                    { name: '突袭', levels: [35, 41, 45] },
                    { name: '死战', levels: [39, 49] }
                ],
                traits: [
                    { name: '雍凉', level: '初始' },
                    { name: '忠志', level: 11 },
                    { name: '夙慧', level: 25 }
                ]
            }
        ]
    },
    juheng: {
        name: '沮蘅',
        routes: [
            {
                arts: [
                    { name: '破竹', levels: [3, 13, 33] },
                    { name: '劝诱', levels: [5, 17, 31] },
                    { name: '守心', levels: [7, 25, 44] },
                    { name: '扬威', levels: [9, 23, 35] },
                    { name: '神速', levels: [11, 38] },
                    { name: '空城', levels: [15, 21, 40] },
                    { name: '夺气', levels: [27, 42, 48] },
                    { name: '冲阵', levels: [29] },
                    { name: '暗杀', levels: [37, 46, 50] }
                ],
                traits: [
                    { name: '雍凉', level: '初始' },
                    { name: '心涟', level: '初始' },
                    { name: '当先', level: 19 }
                ]
            }
        ]
    },
    wuqiujian: {
        name: '毋丘俭',
        routes: [
            {
                arts: [
                    { name: '强袭', levels: [6, 12, 22] },
                    { name: '奋战', levels: [8, 20, 28] },
                    { name: '破竹', levels: [10, 24, 42] },
                    { name: '伏兵', levels: [14] },
                    { name: '浴血', levels: [17, 36, 46] },
                    { name: '兵锋', levels: [29, 44] },
                    { name: '奋臂', levels: [33, 40, 48] },
                    { name: '决死', levels: [38, 50] }
                ],
                traits: [
                    { name: '中原', level: '初始' },
                    { name: '能吏', level: 4 },
                    { name: '忠志', level: 26 },
                    { name: '刚烈', level: 31 }
                ]
            }
        ]
    },
    liyan: {
        name: '李严',
        routes: [
            {
                arts: [
                    { name: '强袭', levels: [null, 16] },
                    { name: '严阵', levels: [null, 20, 38] },
                    { name: '盘桓', levels: [null, 23] },
                    { name: '威吓', levels: [null, 26] },
                    { name: '伪报', levels: [29, 32, 44] },
                    { name: '练兵', levels: [35, 47] },
                    { name: '流言', levels: [41, 50] }
                ],
                traits: [
                    { name: '荆扬', level: '初始' },
                    { name: '能吏', level: 5 },
                    { name: '狼顾', level: 9 },
                    { name: '自矜', level: 13 }
                ]
            }
        ]
    },
    liaohong: {
        name: '廖纮',
        routes: [
            {
                arts: [
                    { name: '翼出', levels: [4, 12, 36] },
                    { name: '推敲', levels: [6, 14, 40] },
                    { name: '盘桓', levels: [8, 22, 41] },
                    { name: '守心', levels: [10, 24] },
                    { name: '洞见', levels: [16, 30] },
                    { name: '楚歌', levels: [18, 33] },
                    { name: '绸缪', levels: [20, 35] },
                    { name: '勘破', levels: [26, 37, 43] },
                    { name: '八阵', levels: [28, 39] },
                    { name: '帝道', levels: [null, null, 48] }
                ],
                traits: [
                    { name: '雍凉', level: '初始' },
                    { name: '夙慧', level: 3 },
                    { name: '识破', level: 31 }
                ]
            }
        ]
    },
    wangguang: {
        name: '王广',
        routes: [
            {
                arts: [
                    { name: '强袭', levels: [null, null, 16] },
                    { name: '怀迩', levels: [null, 20] },
                    { name: '反躬', levels: [24, 40] },
                    { name: '昂扬', levels: [28] },
                    { name: '劳师', levels: [30, 38] },
                    { name: '流言', levels: [32, 36, 42] },
                    { name: '勘破', levels: [34, 46] },
                    { name: '駮斥', levels: [44, 48] }
                ],
                traits: [
                    { name: '河北', level: '初始' },
                    { name: '名士', level: '初始' },
                    { name: '心眼', level: 10 },
                    { name: '同雠', level: 26 }
                ]
            }
        ]
    },
    xiahouhe: {
        name: '夏侯和',
        routes: [
            {
                arts: [
                    { name: '疑兵', levels: [null, 40] },
                    { name: '都护', levels: [null, null, 40] },
                    { name: '柔远', levels: [null, null, 40] },
                    { name: '流言', levels: [null, 40] },
                    { name: '訾詈', levels: [null, null, 40] },
                    { name: '巧言', levels: [null, null, 40] },
                    { name: '绸缪', levels: [null, 47] }
                ],
                traits: [
                    { name: '中原', level: '初始' },
                    { name: '堪舆', level: 36 },
                    { name: '饶用', level: 37 }
                ]
            }
        ]
    },
    liutao: {
        name: '刘陶',
        routes: [
            {
                arts: [
                    { name: '建言', levels: [2, 25] },
                    { name: '流言', levels: [4, 11, 36] },
                    { name: '羁縻', levels: [6, 19] },
                    { name: '挑衅', levels: [8, 13, 27] },
                    { name: '扬威', levels: [15, 38, 46] },
                    { name: '伪报', levels: [21, 40, 48] },
                    { name: '巧言', levels: [23] },
                    { name: '諀言', levels: [29, 31, 44] },
                    { name: '霹雳', levels: [34, 42, 50] }
                ],
                traits: [
                    { name: '荆扬', level: '初始' },
                    { name: '明悟', level: 17 }
                ]
            }
        ]
    },
    wenhu: {
        name: '文虎',
        routes: [
            {
                arts: [
                    { name: '虎威', levels: [5, 9, 31] },
                    { name: '冲阵', levels: [13, 28, 44] },
                    { name: '批亢', levels: [17, 37, 47] },
                    { name: '致师', levels: [21, 40, 50] }
                ],
                traits: [
                    { name: '中原', level: '初始' },
                    { name: '神恙', level: '初始' },
                    { name: '飞将', level: '初始' },
                    { name: '披靡', level: 25 },
                    { name: '貔貅', level: 34 }
                ]
            }
        ]
    },
    caomao: {
        name: '曹髦',
        routes: [
            {
                arts: [
                    { name: '委蛇', levels: [null, null, 11] },
                    { name: '宣慰', levels: [null, null, 11] },
                    { name: '伪报', levels: [null, 11] },
                    { name: '舍身', levels: [null, null, 11] },
                    { name: '慨忼', levels: [null, null, 11] },
                    { name: '駮斥', levels: [null, 11] },
                    { name: '饬令', levels: [null, 11] },
                    { name: '王道', levels: [null, 11] }
                ],
                traits: [
                    { name: '中原', level: '初始' },
                    { name: '明悟', level: 3 },
                    { name: '景从', level: 13 },
                    { name: '皇图', level: 25 }
                ]
            }
        ]
    },
    xiahouxuan: {
        name: '夏侯玄',
        routes: [
            {
                arts: [
                    { name: '昂扬', levels: [null, null, 33] },
                    { name: '回归', levels: [38] },
                    { name: '都护', levels: [null, null, 41] },
                    { name: '宣慰', levels: [null, null, 44] },
                    { name: '守心', levels: [null, '初始'] },
                    { name: '劝谕', levels: [null, 43, 47] },
                    { name: '反躬', levels: [null, null, 44] },
                    { name: '帝道', levels: [null, 45, 50] }
                ],
                traits: [
                    { name: '中原', level: '初始' },
                    { name: '名士', level: '初始' },
                    { name: '忠志', level: 27 },
                    { name: '雅望', level: 30 },
                    { name: '凛然', level: 35 },
                    { name: '玄音', level: 45, replaces: '名士' }
                ]
            }
        ]
    },
    wuqiudian: {
        name: '毋丘甸',
        routes: [
            {
                arts: [
                    { name: '秣马', levels: [6] },
                    { name: '奋起', levels: [8] },
                    { name: '牵制', levels: [10] },
                    { name: '绸缪', levels: [14] },
                    { name: '磐石', levels: [17] },
                    { name: '挑衅', levels: [29] },
                    { name: '奋臂', levels: [33, 40, 48] },
                    { name: '决死', levels: [38, 50] }
                ],
                traits: [
                    { name: '中原', level: '初始' },
                    { name: '高义', level: 4 },
                    { name: '忠志', level: 26 }
                ]
            }
        ]
    }
};
