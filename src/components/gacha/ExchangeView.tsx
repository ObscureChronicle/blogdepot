import { useMemo, useState } from 'react';
import { EXCHANGE_PRICE, SHOP_TEN_PULL_PRICE } from '../../data/gacha-config';
import { sortCardsByRarity } from '../../utils/gacha-logic';
import type { GachaCard, GachaSave, Rarity } from '../../utils/gacha-types';

export interface ExchangeViewProps {
    cards: GachaCard[];
    save: GachaSave;
    onExchange: (card: GachaCard) => void;
    onBuyTen: () => void;
    onSelect: (card: GachaCard) => void;
}

const RARITIES: Array<Rarity | 'all'> = ['all', 'UR', 'SSR', 'SR', 'R', 'N'];
const PAGE_SIZE = 120;

export default function ExchangeView({ cards, save, onExchange, onBuyTen, onSelect }: ExchangeViewProps) {
    const [query, setQuery] = useState('');
    const [rarity, setRarity] = useState<Rarity | 'all'>('all');
    const [limit, setLimit] = useState(PAGE_SIZE);

    const unowned = useMemo(() => {
        const keyword = query.trim().toLowerCase();
        return sortCardsByRarity(
            cards.filter((card) => {
                if ((save.owned[card.id] ?? 0) > 0) return false;
                if (rarity !== 'all' && card.rarity !== rarity) return false;
                if (!keyword) return true;
                return [card.name, card.subtitle, card.description, ...(card.traits ?? []), ...(card.classNames ?? [])]
                    .join(' ')
                    .toLowerCase()
                    .includes(keyword);
            })
        );
    }, [cards, save, query, rarity]);

    const visible = unowned.slice(0, limit);

    return (
        <section className="gacha-view">
            <div className="gacha-draw-head">
                <div>
                    <h2>兑换</h2>
                    <p>重复卡自动换成玉璧，可在这里兑换尚未拥有的卡。</p>
                </div>
                <p className="gacha-jade">玉璧 {save.jade}</p>
            </div>

            <div className="gacha-shop-banner">
                <div>
                    <h3>随机十连包</h3>
                    <p>用 {SHOP_TEN_PULL_PRICE} 玉璧换 1 个基础十连包，第 10 张 SR+。</p>
                </div>
                <button
                    type="button"
                    className="gacha-button gacha-button--accent"
                    disabled={save.jade < SHOP_TEN_PULL_PRICE}
                    title={save.jade < SHOP_TEN_PULL_PRICE ? '玉璧不足' : `花费 ${SHOP_TEN_PULL_PRICE} 玉璧`}
                    onClick={onBuyTen}
                >
                    {SHOP_TEN_PULL_PRICE} 玉璧购买
                </button>
            </div>

            <div className="gacha-filters">
                <label>
                    <span>搜索</span>
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setLimit(PAGE_SIZE);
                        }}
                        placeholder="姓名、特性、兵种"
                    />
                </label>
                <label>
                    <span>稀有度</span>
                    <select
                        value={rarity}
                        onChange={(event) => {
                            setRarity(event.target.value as Rarity | 'all');
                            setLimit(PAGE_SIZE);
                        }}
                    >
                        {RARITIES.map((item) => (
                            <option value={item} key={item}>
                                {item === 'all' ? '全部' : item}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <p className="gacha-result-count">未拥有 {unowned.length} 张</p>

            {visible.length === 0 ? (
                <p className="gacha-empty">没有可兑换的卡。</p>
            ) : (
                <ul className="gacha-exchange-list">
                    {visible.map((card) => {
                        const price = EXCHANGE_PRICE[card.rarity];
                        return (
                            <li className="gacha-exchange-row" data-rarity={card.rarity} key={card.id}>
                                <span className="gacha-rarity" data-rarity={card.rarity}>
                                    {card.rarity}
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
                                    disabled={save.jade < price}
                                    onClick={() => onExchange(card)}
                                    title={save.jade < price ? '玉璧不足' : `花费 ${price} 玉璧`}
                                >
                                    {price} 玉璧
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}

            {visible.length < unowned.length && (
                <button type="button" className="gacha-button gacha-button--wide" onClick={() => setLimit((value) => value + PAGE_SIZE)}>
                    加载更多
                </button>
            )}
        </section>
    );
}
