import { useMemo, useState } from 'react';
import { RARITY_LABELS } from '../../data/gacha-config';
import { collectionProgress, filterCards, sortCards, sortCardsByRarity } from '../../utils/gacha-logic';
import type { GachaCard, GachaCardKind, GachaEdition, GachaSave, Rarity } from '../../utils/gacha-types';
import CardFace from './CardFace';

export interface BinderViewProps {
    cards: GachaCard[];
    save: GachaSave;
    onSelect: (card: GachaCard) => void;
    onToggleFavorite: (card: GachaCard) => void;
}

const RARITIES: Array<Rarity | 'all'> = ['all', 'N', 'R', 'SR', 'SSR', 'UR'];
const EDITIONS: Array<GachaEdition | 'all'> = ['all', 'base', 'dlc'];
const KINDS: Array<GachaCardKind | 'all'> = ['all', 'character', 'class'];
type Ownership = 'all' | 'owned' | 'unowned';
type SortMode = 'name' | 'rarity';

export default function BinderView({ cards, save, onSelect, onToggleFavorite }: BinderViewProps) {
    const [query, setQuery] = useState('');
    const [ownership, setOwnership] = useState<Ownership>('all');
    const [favoriteOnly, setFavoriteOnly] = useState(false);
    const [rarity, setRarity] = useState<Rarity | 'all'>('all');
    const [edition, setEdition] = useState<GachaEdition | 'all'>('all');
    const [kind, setKind] = useState<GachaCardKind | 'all'>('all');
    const [trait, setTrait] = useState('');
    const [className, setClassName] = useState('');
    const [sort, setSort] = useState<SortMode>('name');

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
            query,
            rarity,
            edition,
            kind,
            trait: trait || undefined,
            className: className || undefined,
            ownedOnly: ownership === 'owned',
            unownedOnly: ownership === 'unowned',
            favoriteOnly
        });
        return sort === 'rarity' ? sortCardsByRarity(filtered) : sortCards(filtered);
    }, [cards, save, query, rarity, edition, kind, trait, className, ownership, favoriteOnly, sort]);

    const owned = collectionProgress(cards, save).owned;

    return (
        <section className="gacha-view">
            <div className="gacha-binder-head">
                <div>
                    <h2>图鉴</h2>
                    <p>
                        已收集 {owned} / {cards.length} 张，收藏 {save.favorites.length} 张。
                    </p>
                </div>
                <div className="gacha-progress" aria-hidden="true">
                    <span style={{ width: `${cards.length > 0 ? (owned / cards.length) * 100 : 0}%` }} />
                </div>
            </div>

            <div className="gacha-filters">
                <label>
                    <span>搜索</span>
                    <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="姓名、拼音、特性、兵种" />
                </label>
                <label>
                    <span>稀有度</span>
                    <select value={rarity} onChange={(event) => setRarity(event.target.value as Rarity | 'all')}>
                        {RARITIES.map((item) => (
                            <option value={item} key={item}>
                                {item === 'all' ? '全部' : RARITY_LABELS[item]}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    <span>版本</span>
                    <select value={edition} onChange={(event) => setEdition(event.target.value as GachaEdition | 'all')}>
                        {EDITIONS.map((item) => (
                            <option value={item} key={item}>
                                {item === 'all' ? '全部' : item === 'base' ? '本传' : '星命诀'}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    <span>类别</span>
                    <select value={kind} onChange={(event) => setKind(event.target.value as GachaCardKind | 'all')}>
                        {KINDS.map((item) => (
                            <option value={item} key={item}>
                                {item === 'all' ? '全部' : item === 'character' ? '人物' : '兵种'}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    <span>特性</span>
                    <select value={trait} onChange={(event) => setTrait(event.target.value)}>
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
                    <select value={className} onChange={(event) => setClassName(event.target.value)}>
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
                    <select value={ownership} onChange={(event) => setOwnership(event.target.value as Ownership)}>
                        <option value="all">全部</option>
                        <option value="owned">已收集</option>
                        <option value="unowned">未收集</option>
                    </select>
                </label>
                <label>
                    <span>排序</span>
                    <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
                        <option value="name">名称</option>
                        <option value="rarity">稀有度</option>
                    </select>
                </label>
                <label className="gacha-checkbox">
                    <input type="checkbox" checked={favoriteOnly} onChange={(event) => setFavoriteOnly(event.target.checked)} />
                    <span>只看收藏</span>
                </label>
            </div>

            <p className="gacha-result-count">共 {visible.length} 张</p>

            {visible.length === 0 ? (
                <p className="gacha-empty">没有符合条件的卡。</p>
            ) : (
                <div className="gacha-binder-grid">
                    {visible.map((card) => {
                        const count = save.owned[card.id] ?? 0;
                        return (
                            <div className="gacha-binder-item" key={card.id}>
                                <CardFace
                                    card={card}
                                    ownedCount={count}
                                    muted={count === 0}
                                    compact
                                    favorite={save.favorites.includes(card.id)}
                                    onToggleFavorite={count > 0 ? onToggleFavorite : undefined}
                                />
                                <button type="button" className="gacha-text-button" onClick={() => onSelect(card)}>
                                    详情
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
