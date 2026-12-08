import { DRAW_ODDS, DUPLICATE_JADE, EXCHANGE_PRICE, TEN_PULL_FLOOR_ODDS, TEN_PULL_SIZE } from '../data/gacha-config.ts';
import {
    RARITY_ORDER,
    type DrawOutcome,
    type DrawResult,
    type GachaCard,
    type GachaCardKind,
    type GachaEdition,
    type GachaSave,
    type Rarity
} from './gacha-types.ts';

export interface GachaPool {
    all: GachaCard[];
    byRarity: Record<Rarity, GachaCard[]>;
    byId: Map<string, GachaCard>;
}

export interface CardFilter {
    query?: string;
    rarity?: Rarity | 'all';
    edition?: GachaEdition | 'all';
    kind?: GachaCardKind | 'all';
    ownedOnly?: boolean;
}

export type ExchangeResult = { ok: true; save: GachaSave } | { ok: false; reason: 'owned' | 'jade'; save: GachaSave };

export function buildPool(cards: GachaCard[]): GachaPool {
    const byRarity: Record<Rarity, GachaCard[]> = { N: [], R: [], SR: [], SSR: [], UR: [] };
    const byId = new Map<string, GachaCard>();
    for (const card of cards) {
        byRarity[card.rarity].push(card);
        byId.set(card.id, card);
    }
    return { all: cards, byRarity, byId };
}

/** 按权重掷出一个稀有度；rng 返回 [0, 1) */
export function rollRarity(rng: () => number, odds: Partial<Record<Rarity, number>> = DRAW_ODDS): Rarity {
    const entries = RARITY_ORDER.map((rarity) => [rarity, odds[rarity] ?? 0] as const).filter(([, weight]) => weight > 0);
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = rng() * total;
    for (const [rarity, weight] of entries) {
        roll -= weight;
        if (roll < 0) return rarity;
    }
    return entries[entries.length - 1]?.[0] ?? 'N';
}

/** 十连第 10 张的 SR+ 保底 */
export function rollTenPullFloor(rng: () => number): Rarity {
    return rollRarity(rng, TEN_PULL_FLOOR_ODDS);
}

export function pickCard(pool: GachaPool, rarity: Rarity, rng: () => number): GachaCard {
    const list = pool.byRarity[rarity];
    const candidates = list.length > 0 ? list : pool.all;
    if (candidates.length === 0) throw new Error('卡池为空');
    return candidates[Math.min(candidates.length - 1, Math.floor(rng() * candidates.length))];
}

function drawRarities(count: number, rng: () => number): Rarity[] {
    const rarities: Rarity[] = [];
    for (let i = 0; i < count; i++) {
        rarities.push(i === count - 1 && count === TEN_PULL_SIZE ? rollTenPullFloor(rng) : rollRarity(rng));
    }
    return rarities;
}

/**
 * 抽 count 张并结算重复：
 * - 十连时第 10 张强制 SR+；
 * - 同一张卡在同一抽里第二次出现也算重复。
 */
export function drawCards(pool: GachaPool, save: GachaSave, count: number, rng: () => number = Math.random): DrawResult {
    if (!Number.isInteger(count) || count <= 0) throw new Error('抽卡数量必须是正整数');
    const owned = { ...save.owned };
    let jade = save.jade;
    const outcomes: DrawOutcome[] = [];

    for (const rarity of drawRarities(count, rng)) {
        const card = pickCard(pool, rarity, rng);
        const ownedBefore = owned[card.id] ?? 0;
        const duplicate = ownedBefore > 0;
        const jadeGained = duplicate ? DUPLICATE_JADE[card.rarity] : 0;
        owned[card.id] = ownedBefore + 1;
        jade += jadeGained;
        outcomes.push({ card, duplicate, jadeGained });
    }

    return {
        save: { ...save, owned, jade, draws: save.draws + count },
        outcomes
    };
}

export function exchangeCard(save: GachaSave, card: GachaCard): ExchangeResult {
    if ((save.owned[card.id] ?? 0) > 0) return { ok: false, reason: 'owned', save };
    const price = EXCHANGE_PRICE[card.rarity];
    if (save.jade < price) return { ok: false, reason: 'jade', save };
    return {
        ok: true,
        save: { ...save, jade: save.jade - price, owned: { ...save.owned, [card.id]: 1 } }
    };
}

export function collectionProgress(cards: GachaCard[], save: GachaSave): { owned: number; total: number } {
    return { owned: cards.filter((card) => (save.owned[card.id] ?? 0) > 0).length, total: cards.length };
}

export function filterCards(cards: GachaCard[], save: GachaSave, filter: CardFilter = {}): GachaCard[] {
    const query = filter.query?.trim().toLowerCase() ?? '';
    return cards.filter((card) => {
        if (filter.rarity && filter.rarity !== 'all' && card.rarity !== filter.rarity) return false;
        if (filter.edition && filter.edition !== 'all' && card.edition !== filter.edition) return false;
        if (filter.kind && filter.kind !== 'all' && card.kind !== filter.kind) return false;
        if (filter.ownedOnly && (save.owned[card.id] ?? 0) === 0) return false;
        if (!query) return true;
        const haystack = [card.name, card.subtitle, card.description, ...(card.traits ?? []), ...(card.classNames ?? [])].join(' ').toLowerCase();
        return haystack.includes(query);
    });
}

export function sortCards(cards: GachaCard[]): GachaCard[] {
    return [...cards].sort((a, b) => a.sortKey.localeCompare(b.sortKey, 'zh-Hans-CN'));
}

export function sortCardsByRarity(cards: GachaCard[]): GachaCard[] {
    return [...cards].sort((a, b) => {
        const rank = RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity);
        return rank !== 0 ? rank : a.sortKey.localeCompare(b.sortKey, 'zh-Hans-CN');
    });
}
