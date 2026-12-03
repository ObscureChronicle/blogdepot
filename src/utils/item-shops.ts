import { BATTLE_MAPS, DLC_AFFINITY_PERSONS, DLC_SHOPS, SHOPS, type BattleMap, type DlcShop, type Shop, type ShopItemKind } from '../data/shops.ts';

/** 一个设施对某件物品的出售方式；出售条件相同的多个据点合并成一行 */
export interface ItemSale {
    facility: string;
    /** 功勋兑换时所需功勋；用金钱购买时省略 */
    merit?: number;
    /** 每次出现时的限购数量；不限时省略 */
    stock?: number;
    conditional: boolean;
    /** 按游戏内地图顺序排列 */
    maps: BattleMap[];
}

export interface ChapterMaps {
    chapter: string;
    maps: BattleMap[];
}

/** 查找出售某件物品的设施与关卡；未收录的地图编号会被忽略，没有收录地图的条目不出现 */
export function getItemSales(
    name: string,
    kind: ShopItemKind = 'item',
    shops: readonly Shop[] = SHOPS,
    battleMaps: readonly BattleMap[] = BATTLE_MAPS
): ItemSale[] {
    const order = new Map(battleMaps.map((map, index) => [map.id, index]));
    const merged = new Map<string, { sale: ItemSale; ids: Set<number> }>();

    for (const shop of shops) {
        for (const entry of shop.entries) {
            if (entry.kind !== kind || entry.name !== name) continue;
            const ids = (entry.maps ?? shop.maps).filter((id) => order.has(id));
            if (ids.length === 0) continue;

            const sale: ItemSale = { facility: shop.facility, conditional: entry.conditional === true, maps: [] };
            if (shop.merit) sale.merit = entry.merit ?? 0;
            if (entry.stock) sale.stock = entry.stock;

            const key = JSON.stringify([sale.facility, sale.merit, sale.stock, sale.conditional]);
            const existing = merged.get(key);
            if (existing) ids.forEach((id) => existing.ids.add(id));
            else merged.set(key, { sale, ids: new Set(ids) });
        }
    }

    const position = (id: number) => order.get(id) ?? Number.MAX_SAFE_INTEGER;
    return [...merged.values()]
        .map(({ sale, ids }) => ({
            ...sale,
            maps: [...ids].sort((a, b) => position(a) - position(b)).map((id) => battleMaps[position(id)])
        }))
        .sort((a, b) => position(a.maps[0].id) - position(b.maps[0].id) || a.facility.localeCompare(b.facility, 'zh'));
}

/** 出售某件物品的设施名，按首次出现的关卡排序、去重 */
export function getItemFacilities(
    name: string,
    kind: ShopItemKind = 'item',
    shops: readonly Shop[] = SHOPS,
    battleMaps: readonly BattleMap[] = BATTLE_MAPS
): string[] {
    return [...new Set(getItemSales(name, kind, shops, battleMaps).map((sale) => sale.facility))];
}

/** 把关卡按章节分组，保持原有顺序 */
export function groupMapsByChapter(maps: readonly BattleMap[]): ChapterMaps[] {
    const groups: ChapterMaps[] = [];
    for (const map of maps) {
        const last = groups.at(-1);
        if (last && last.chapter === map.chapter) last.maps.push(map);
        else groups.push({ chapter: map.chapter, maps: [map] });
    }
    return groups;
}

/** 星命诀中某件物品开始出售所需的好感度：变量编号见 DLC_AFFINITY_PERSONS */
export interface AffinityThreshold {
    variable: number;
    min: number;
}

/** 星命诀设施对某件物品的出售方式：设施不按地图出现，同一设施各档中出售条件相同的记录合并成一行 */
export interface DlcItemSale {
    facility: string;
    /** 功勋兑换时所需功勋；用金钱购买时省略 */
    merit?: number;
    /** 限购数量；不限时省略 */
    stock?: number;
    conditional: boolean;
    /** 设施按好感度分档、最低一档不卖这件物品时，各好感度变量下开始出售的门槛（满足其一即可） */
    affinity?: AffinityThreshold[];
}

/** 查找星命诀中出售某件物品的设施，按设施在工程文件中首次出现的顺序排列 */
export function getDlcItemSales(name: string, kind: ShopItemKind = 'item', shops: readonly DlcShop[] = DLC_SHOPS): DlcItemSale[] {
    // 每行另记各好感度变量下出现过的最低门槛；出现在不分档或最低一档的记录里时为 0，即无门槛
    const merged = new Map<string, { sale: DlcItemSale; minima: Map<number, number> }>();
    for (const shop of shops) {
        for (const entry of shop.entries) {
            if (entry.kind !== kind || entry.name !== name) continue;
            const sale: DlcItemSale = { facility: shop.facility, conditional: entry.conditional === true };
            if (shop.merit) sale.merit = entry.merit ?? 0;
            if (entry.stock) sale.stock = entry.stock;
            const key = JSON.stringify([sale.facility, sale.merit, sale.stock, sale.conditional]);
            const row = merged.get(key) ?? { sale, minima: new Map<number, number>() };
            merged.set(key, row);

            const variable = shop.affinity?.variable ?? -1;
            const min = shop.affinity?.min ?? 0;
            row.minima.set(variable, Math.min(min, row.minima.get(variable) ?? min));
        }
    }
    return [...merged.values()].map(({ sale, minima }) => {
        const thresholds = [...minima].map(([variable, min]) => ({ variable, min }));
        return thresholds.some((t) => t.min === 0) ? sale : { ...sale, affinity: thresholds };
    });
}

/** 好感度门槛的显示文字，如「好感度 40」；人物登记在 DLC_AFFINITY_PERSONS，相同文字只显示一次 */
export function describeAffinity(thresholds: readonly AffinityThreshold[], persons: Readonly<Record<number, string>> = DLC_AFFINITY_PERSONS): string {
    return [...new Set(thresholds.map(({ variable, min }) => `${persons[variable] ?? ''}好感度 ${min}`))].join('或');
}

/** 星命诀中出售某件物品的设施名，去重 */
export function getDlcItemFacilities(name: string, kind: ShopItemKind = 'item', shops: readonly DlcShop[] = DLC_SHOPS): string[] {
    return [...new Set(getDlcItemSales(name, kind, shops).map((sale) => sale.facility))];
}
