import { BATTLE_MAPS, SHOPS, type BattleMap, type Shop, type ShopItemKind } from '../data/shops.ts';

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
