import { useMemo } from 'react';
import {
    EDITION_FILTER_OPTIONS,
    KIND_FILTER_OPTIONS,
    OWNERSHIP_FILTER_OPTIONS,
    RARITY_FILTER_OPTIONS,
    SORT_FILTER_OPTIONS
} from '../../data/gacha-config';
import { collectionProgress, filterCards, sortCards, sortCardsByRarity } from '../../utils/gacha-logic';
import type { GachaCard, GachaCardKind, GachaEdition, GachaSave, Rarity } from '../../utils/gacha-types';
import CardFace from './CardFace';
import { useStickyState } from './useStickyState';

export interface BinderViewProps {
    cards: GachaCard[];
    save: GachaSave;
    onSelect: (card: GachaCard) => void;
    onToggleFavorite: (card: GachaCard) => void;
}

type Ownership = 'all' | 'owned' | 'unowned';
type SortMode = 'name' | 'rarity';

interface BinderFilters {
    query: string;
    ownership: Ownership;
    favoriteOnly: boolean;
    rarity: Rarity | 'all';
    edition: GachaEdition | 'all';
    kind: GachaCardKind | 'all';
    trait: string;
    className: string;
    sort: SortMode;
}

const DEFAULT_FILTERS: BinderFilters = {
    query: '',
    ownership: 'all',
    favoriteOnly: false,
    rarity: 'all',
    edition: 'all',
    kind: 'all',
    trait: '',
    className: '',
    sort: 'name'
};

export default function BinderView({ cards, save, onSelect, onToggleFavorite }: BinderViewProps) {
    const [filters, setFilters] = useStickyState<BinderFilters>('gacha:binder-filters', DEFAULT_FILTERS);
    const patch = (changes: Partial<BinderFilters>) => setFilters({ ...filters, ...changes });

    const traits = useMemo(() => {
        const names = new Set<string>();
        for (const card of cards) {
            for (const name of card.traits ?? []) names.add(name.replace(/\*$/, ''));
        }
        return [...names].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));
    }, [cards]);

    const classNames = useMemo(() => {
        const names = new Set<string>();
        for (const card of cards) {
            for (const name of card.classNames ?? []) names.add(name);
        }
        return [...names].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));
    }, [cards]);

    const visible = useMemo(() => {
        const filtered = filterCards(cards, save, {
            query: filters.query,
            rarity: filters.rarity,
            edition: filters.edition,
            kind: filters.kind,
            trait: filters.trait || undefined,
            className: filters.className || undefined,
            ownedOnly: filters.ownership === 'owned',
            unownedOnly: filters.ownership === 'unowned',
            favoriteOnly: filters.favoriteOnly
        });
        return filters.sort === 'rarity' ? sortCardsByRarity(filtered) : sortCards(filtered);
    }, [cards, save, filters]);

    const owned = collectionProgress(cards, save).owned;
    // 心腹只统计卡池里仍持有的人，旧存档遗留的卡号不计入
    const favorites = cards.filter((card) => (save.owned[card.id] ?? 0) > 0 && save.favorites.includes(card.id)).length;

    return (
        <section className="gacha-view">
            <div className="gacha-binder-head">
                <div>
                    <h2>图鉴</h2>
                    <p>
                        已收集 {owned} / {cards.length} 张，心腹 {favorites} 张。
                    </p>
                </div>
                <div className="gacha-progress" aria-hidden="true">
                    <span style={{ width: `${cards.length > 0 ? (owned / cards.length) * 100 : 0}%` }} />
                </div>
            </div>

            <div className="gacha-filters">
                <label>
                    <span>搜索</span>
                    <input type="search" value={filters.query} onChange={(event) => patch({ query: event.target.value })} placeholder="姓名、拼音、特性、兵种" />
                </label>
                <label>
                    <span>稀有度</span>
                    <select value={filters.rarity} onChange={(event) => patch({ rarity: event.target.value as Rarity | 'all' })}>
                        {RARITY_FILTER_OPTIONS.map((option) => (
                            <option value={option.value} key={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    <span>版本</span>
                    <select value={filters.edition} onChange={(event) => patch({ edition: event.target.value as GachaEdition | 'all' })}>
                        {EDITION_FILTER_OPTIONS.map((option) => (
                            <option value={option.value} key={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    <span>类别</span>
                    <select value={filters.kind} onChange={(event) => patch({ kind: event.target.value as GachaCardKind | 'all' })}>
                        {KIND_FILTER_OPTIONS.map((option) => (
                            <option value={option.value} key={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    <span>特性</span>
                    <select value={filters.trait} onChange={(event) => patch({ trait: event.target.value })}>
                        <option value="">全部</option>
                        {traits.map((item) => (
                            <option value={item} key={item}>
                                {item}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    <span>兵种</span>
                    <select value={filters.className} onChange={(event) => patch({ className: event.target.value })}>
                        <option value="">全部</option>
                        {classNames.map((item) => (
                            <option value={item} key={item}>
                                {item}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    <span>收集</span>
                    <select value={filters.ownership} onChange={(event) => patch({ ownership: event.target.value as Ownership })}>
                        {OWNERSHIP_FILTER_OPTIONS.map((option) => (
                            <option value={option.value} key={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    <span>排序</span>
                    <select value={filters.sort} onChange={(event) => patch({ sort: event.target.value as SortMode })}>
                        {SORT_FILTER_OPTIONS.map((option) => (
                            <option value={option.value} key={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="gacha-checkbox">
                    <input type="checkbox" checked={filters.favoriteOnly} onChange={(event) => patch({ favoriteOnly: event.target.checked })} />
                    <span>只看心腹</span>
                </label>
            </div>

            <p className="gacha-result-count">共 {visible.length} 张</p>

            {visible.length === 0 ? (
                <p className="gacha-empty">没有符合条件的人才。</p>
            ) : (
                <div className="gacha-binder-grid">
                    {visible.map((card) => {
                        const count = save.owned[card.id] ?? 0;
                        return (
                            <div className="gacha-binder-item" key={card.id}>
                                <CardFace
                                    card={card}
                                    onSelect={onSelect}
                                    ownedCount={count}
                                    muted={count === 0}
                                    compact
                                    favorite={save.favorites.includes(card.id)}
                                    onToggleFavorite={count > 0 ? onToggleFavorite : undefined}
                                />
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
