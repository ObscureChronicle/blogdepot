// 特性谱系（族）的静态登记：只登记族名与总表的展示顺序。
// 谱系本身写在特性词条的 TraitWiki 上（lineage / rank、dlcLineage / dlcRank），
// 这里不重复成员名单；check:content 用它拦截未登记的族、提示没有词条使用的族，
// 总个人特性表的谱系视图也按这里的顺序排列各族的行。
// 本传与星命诀共用同一套族名：族名统一取「最低档特质的名字 + 系」。

export const TRAIT_LINEAGE_NAMES = [
    '精骑系',
    '当先系',
    '帅才系',
    '将才系',
    '一击系',
    '铁壁系',
    '针砭系',
    '募兵系',
    '豪桀系',
    '通鉴系',
    '书蠹系',
    '裂缯系',
    '内圣系',
    '仁王系',
    '稽考系'
] as const;

/** 特性谱系：族名 + 档位（从 1 起，1 为最弱，族内唯一） */
export type TraitLineage = { lineage: string; rank: number };
