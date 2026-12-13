import { useMemo, useState } from 'react';
import { EXCHANGE_PRICE, RARITY_LABELS, SHOP_PACK_PRICE } from '../../data/gacha-config';
import { filterCards, sortCardsByRarity } from '../../utils/gacha-logic';
import type { GachaCard, GachaSave, Rarity } from '../../utils/gacha-types';
import { useStickyState } from './useStickyState';

export interface ExchangeViewProps {
    cards: GachaCard[];
    save: GachaSave;
    onExchange: (card: GachaCard) => void;
    onBuyPack: () => void;
    onSelect: (card: GachaCard) => void;
}

const RARITIES: Array<Rarity | 'all'> = ['all', 'UR', 'SSR', 'SR', 'R', 'N'];
const PAGE_SIZE = 120;

interface ExchangeFilters {
    query: string;
    rarity: Rarity | 'all';
}

const DEFAULT_FILTERS: ExchangeFilters = { query: '', rarity: 'all' };

export default function ExchangeView({ cards, save, onExchange, onBuyPack, onSelect }: ExchangeViewProps) {
    const [filters, setFilters] = useStickyState<ExchangeFilters>('gacha:exchange-filters', DEFAULT_FILTERS);
    const [limit, setLimit] = useState(PAGE_SIZE);

    const unowned = useMemo(
        () => sortCardsByRarity(filterCards(cards, save, { query: filters.query, rarity: filters.rarity, unownedOnly: true })),
        [cards, save, filters]
    );

    const visible = unowned.slice(0, limit);
    const buyShortfall = SHOP_PACK_PRICE - save.jade;

    return (
        <section className="gacha-view">
            <div className="gacha-draw-head">
                <div>
                    <h2>兑换</h2>
                    <p>重复抽到自动换成玉璧，可在这里兑换尚未收集的人才。</p>
                </div>
                <p className="gacha-jade">玉璧 {save.jade}</p>
            </div>

            <div className="gacha-shop-banner">
                <div>
                    <h3>中品</h3>
                    <p>
                        用 {SHOP_PACK_PRICE} 玉璧换 1 个中品（3 张，众以上），与每日领取的是同一种。
                    </p>
                </div>
                <button
                    type="button"
                    className="gacha-button gacha-button--accent"
                    disabled={save.jade < SHOP_PACK_PRICE}
                    onClick={onBuyPack}
                >
                    {buyShortfall > 0 ? `还差 ${buyShortfall} 玉璧` : `${SHOP_PACK_PRICE} 玉璧购买`}
                </button>
            </div>

            <div className="gacha-filters">
                <label>
                    <span>搜索</span>
                    <input
                        type="search"
                        value={filters.query}
                        onChange={(event) => {
                            setFilters({ ...filters, query: event.target.value });
                            setLimit(PAGE_SIZE);
                        }}
                        placeholder="姓名、拼音、特性、兵种"
                    />
                </label>
                <label>
                    <span>稀有度</span>
                    <select
                        value={filters.rarity}
                        onChange={(event) => {
                            setFilters({ ...filters, rarity: event.target.value as Rarity | 'all' });
                            setLimit(PAGE_SIZE);
                        }}
                    >
                        {RARITIES.map((item) => (
                            <option value={item} key={item}>
                                {item === 'all' ? '全部' : RARITY_LABELS[item]}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <p className="gacha-result-count">未收集 {unowned.length} 张</p>

            {visible.length === 0 ? (
                <p className="gacha-empty">没有可兑换的人才。</p>
            ) : (
                <ul className="gacha-exchange-list">
                    {visible.map((card) => {
                        const price = EXCHANGE_PRICE[card.rarity];
                        const shortfall = price - save.jade;
                        return (
                            <li className="gacha-exchange-row" data-rarity={card.rarity} key={card.id}>
                                <span className="gacha-rarity" data-rarity={card.rarity}>
                                    {RARITY_LABELS[card.rarity]}
                                </span>
                                <div className="gacha-exchange-row__name">
                                    <strong>{card.name}</strong>
                                    <span>{card.subtitle}</span>
                                </div>
                                <button type="button" className="gacha-text-button" onClick={() => onSelect(card)}>
                                    详情
                                </button>
                                <button
                                    type="button"
                                    className="gacha-button gacha-button--small"
                                    disabled={shortfall > 0}
                                    onClick={() => onExchange(card)}
                                >
                                    {shortfall > 0 ? `还差 ${shortfall} 玉璧` : `${price} 玉璧`}
                                </button>
                            </li>
                        );
                    })}
                    {visible.length < unowned.length && (
                        <li className="gacha-exchange-more">
                            <button type="button" className="gacha-button gacha-button--wide" onClick={() => setLimit((value) => value + PAGE_SIZE)}>
                                加载更多
                            </button>
                        </li>
                    )}
                </ul>
            )}
        </section>
    );
}
