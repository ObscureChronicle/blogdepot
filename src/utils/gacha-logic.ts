import { DRAW_ODDS, DUPLICATE_JADE, EXCHANGE_PRICE, PACK_TYPES, PITY, RARITY_LABELS } from '../data/gacha-config.ts';
import { advanceBaseClock } from './gacha-economy.ts';
import { applyExp, expFromCards } from './gacha-level.ts';
import { recordExchange, recordPack } from './gacha-stats.ts';
import {
    RARITY_ORDER,
    type DrawOutcome,
    type GachaCard,
    type GachaCardKind,
    type GachaEdition,
    type GachaSave,
    type PackKey,
    type PityState,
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
    trait?: string;
    className?: string;
    ownedOnly?: boolean;
    unownedOnly?: boolean;
    favoriteOnly?: boolean;
}

export type ExchangeResult = { ok: true; save: GachaSave } | { ok: false; reason: 'owned' | 'jade'; save: GachaSave };

export interface OpenPackResult {
    save: GachaSave;
    outcomes: DrawOutcome[];
    /** 本次开包获得的经验 */
    expGained: number;
    levelsGained: number;
    chestsGained: number;
    goldGained: number;
    levelBefore: number;
    levelAfter: number;
}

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

/** 只从指定档位及以上抽取；用于保底 */
function rollRarityAtLeast(rng: () => number, odds: Partial<Record<Rarity, number>>, floor: Rarity | null): Rarity {
    if (!floor) return rollRarity(rng, odds);
    const minIndex = RARITY_ORDER.indexOf(floor);
    const entries = RARITY_ORDER.map((rarity, index) => [rarity, index >= minIndex ? (odds[rarity] ?? 0) : 0] as const).filter(([, weight]) => weight > 0);
    if (entries.length === 0) {
        const available = RARITY_ORDER.filter((rarity) => (odds[rarity] ?? 0) > 0);
        return available[available.length - 1] ?? 'N';
    }
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = rng() * total;
    for (const [rarity, weight] of entries) {
        roll -= weight;
        if (roll < 0) return rarity;
    }
    return entries[entries.length - 1][0];
}

export function pickCard(pool: GachaPool, rarity: Rarity, rng: () => number): GachaCard {
    const list = pool.byRarity[rarity];
    const candidates = list.length > 0 ? list : pool.all;
    if (candidates.length === 0) throw new Error('卡池为空');
    return candidates[Math.min(candidates.length - 1, Math.floor(rng() * candidates.length))];
}

/** UR 保底上限：首张 50 抽，抽到过之后 80 抽 */
export function urPityLimit(pity: PityState): number {
    return pity.urSeen ? PITY.ur : PITY.urFirst;
}

/** 距离各档保底触发还剩多少抽（1 表示下一抽） */
export function pityLeft(pity: PityState): { sr: number; ssr: number; ur: number } {
    return {
        sr: Math.max(1, PITY.sr - pity.sr),
        ssr: Math.max(1, PITY.ssr - pity.ssr),
        ur: Math.max(1, urPityLimit(pity) - pity.ur)
    };
}

/** 概率文案：按稀有度从低到高列出非零档位，如「庸 70% / 众 15% / …」 */
export function formatOdds(odds: Partial<Record<Rarity, number>>): string {
    return RARITY_ORDER.filter((rarity) => (odds[rarity] ?? 0) > 0)
        .map((rarity) => `${RARITY_LABELS[rarity]} ${odds[rarity]}%`)
        .join(' / ');
}

function hasTier(odds: Partial<Record<Rarity, number>>, rarity: Rarity): boolean {
    return (odds[rarity] ?? 0) > 0;
}

function hasAtLeast(odds: Partial<Record<Rarity, number>>, rarity: Rarity): boolean {
    const minIndex = RARITY_ORDER.indexOf(rarity);
    return RARITY_ORDER.some((item, index) => index >= minIndex && (odds[item] ?? 0) > 0);
}

/**
 * 本次抽卡必须达到的最低档位：
 * UR 保底到期且包裹有 UR → UR；否则 SSR 到期且包裹有 SSR+ → SSR；
 * 否则十连最后一张且前 9 张没有 SR+ → SR；否则 SR 到期且包裹有 SR+ → SR。
 * 包裹没有对应档位时保底等待，不用更稀有的档位兑现。
 */
function pityFloorFor(pity: PityState, odds: Partial<Record<Rarity, number>>, tenFloor: boolean): Rarity | null {
    if (pity.ur + 1 >= urPityLimit(pity) && hasTier(odds, 'UR')) return 'UR';
    if (pity.ssr + 1 >= PITY.ssr && hasAtLeast(odds, 'SSR')) return 'SSR';
    if (tenFloor && hasAtLeast(odds, 'SR')) return 'SR';
    if (pity.sr + 1 >= PITY.sr && hasAtLeast(odds, 'SR')) return 'SR';
    return null;
}

/** 记账一次抽卡：命中某档时重置该档及以下的计数器 */
function advancePity(pity: PityState, rarity: Rarity): PityState {
    const tier = RARITY_ORDER.indexOf(rarity);
    const urSeen = pity.urSeen || rarity === 'UR';
    const urLimit = urSeen ? PITY.ur : PITY.urFirst;
    return {
        sr: tier >= 2 ? 0 : Math.min(pity.sr + 1, PITY.sr - 1),
        ssr: tier >= 3 ? 0 : Math.min(pity.ssr + 1, PITY.ssr - 1),
        ur: rarity === 'UR' ? 0 : Math.min(pity.ur + 1, urLimit - 1),
        urSeen
    };
}

/**
 * 开一个包裹并结算重复。
 * - 抽到的档位受跨包保底与十连第 10 张 SR+ 约束；
 * - 同一张卡在同一包里第二次出现也算重复；
 * - 开包会推进基础补给计时，避免满仓后留下过期积压。
 */
export function openPack(pool: GachaPool, save: GachaSave, packKey: PackKey, now: number = Date.now(), rng: () => number = Math.random): OpenPackResult | null {
    const held = save.packs[packKey] ?? 0;
    if (held <= 0) return null;

    const pack = PACK_TYPES[packKey];
    const owned = { ...save.owned };
    let jade = save.jade;
    let pity: PityState = { ...save.pity };
    let hasSrPlus = false;
    const outcomes: DrawOutcome[] = [];

    for (let index = 0; index < pack.size; index++) {
        const isLast = index === pack.size - 1;
        const tenFloor = Boolean(pack.tenFloor) && isLast && !hasSrPlus;
        const rarity = rollRarityAtLeast(rng, pack.odds, pityFloorFor(pity, pack.odds, tenFloor));
        if (RARITY_ORDER.indexOf(rarity) >= RARITY_ORDER.indexOf('SR')) hasSrPlus = true;

        const card = pickCard(pool, rarity, rng);
        const ownedBefore = owned[card.id] ?? 0;
        const duplicate = ownedBefore > 0;
        const jadeGained = duplicate ? DUPLICATE_JADE[card.rarity] : 0;
        owned[card.id] = ownedBefore + 1;
        jade += jadeGained;
        outcomes.push({ card, duplicate, jadeGained });
        pity = advancePity(pity, rarity);
    }

    const packed = recordPack(
        {
            ...save,
            owned,
            jade,
            draws: save.draws + pack.size,
            packs: { ...save.packs, [packKey]: held - 1 },
            pity,
            timers: advanceBaseClock(save.timers, now)
        },
        packKey,
        outcomes,
        now
    );
    const settled = applyExp(packed, expFromCards(outcomes.map((outcome) => outcome.card)));

    return {
        save: settled.save,
        outcomes,
        expGained: settled.expGained,
        levelsGained: settled.levelsGained,
        chestsGained: settled.chestsGained,
        goldGained: settled.goldGained,
        levelBefore: settled.levelBefore,
        levelAfter: settled.levelAfter
    };
}

export function exchangeCard(save: GachaSave, card: GachaCard): ExchangeResult {
    if ((save.owned[card.id] ?? 0) > 0) return { ok: false, reason: 'owned', save };
    const price = EXCHANGE_PRICE[card.rarity];
    if (save.jade < price) return { ok: false, reason: 'jade', save };
    return {
        ok: true,
        save: recordExchange({ ...save, jade: save.jade - price, owned: { ...save.owned, [card.id]: 1 } })
    };
}

/** 切换收藏；未持有的卡不会被收藏 */
export function toggleFavorite(save: GachaSave, cardId: string): GachaSave {
    if ((save.owned[cardId] ?? 0) <= 0) return save;
    const favorites = save.favorites.includes(cardId) ? save.favorites.filter((id) => id !== cardId) : [...save.favorites, cardId];
    return { ...save, favorites };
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
        if (filter.trait && !(card.traits ?? []).some((trait) => trait.replace(/\*$/, '') === filter.trait)) return false;
        if (filter.className && !(card.classNames ?? []).includes(filter.className)) return false;
        if (filter.ownedOnly && (save.owned[card.id] ?? 0) === 0) return false;
        if (filter.unownedOnly && (save.owned[card.id] ?? 0) > 0) return false;
        if (filter.favoriteOnly && !save.favorites.includes(card.id)) return false;
        if (!query) return true;
        const haystack = [card.name, card.subtitle, card.description, card.sortKey, ...(card.traits ?? []), ...(card.classNames ?? [])].join(' ').toLowerCase();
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
