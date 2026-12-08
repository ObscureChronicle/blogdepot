import { useMemo, useState } from 'react';
import { collectionProgress, filterCards, sortCards } from '../../utils/gacha-logic';
import type { GachaCard, GachaCardKind, GachaEdition, GachaSave, Rarity } from '../../utils/gacha-types';
import CardFace from './CardFace';

export interface BinderViewProps {
    cards: GachaCard[];
    save: GachaSave;
    onSelect: (card: GachaCard) => void;
}

const RARITIES: Array<Rarity | 'all'> = ['all', 'N', 'R', 'SR', 'SSR', 'UR'];
const EDITIONS: Array<GachaEdition | 'all'> = ['all', 'base', 'dlc'];
const KINDS: Array<GachaCardKind | 'all'> = ['all', 'character', 'class'];

export default function BinderView({ cards, save, onSelect }: BinderViewProps) {
    const [query, setQuery] = useState('');
    const [ownedOnly, setOwnedOnly] = useState(false);
    const [rarity, setRarity] = useState<Rarity | 'all'>('all');
    const [edition, setEdition] = useState<GachaEdition | 'all'>('all');
    const [kind, setKind] = useState<GachaCardKind | 'all'>('all');

    const visible = useMemo(
        () => sortCards(filterCards(cards, save, { query, ownedOnly, rarity, edition, kind })),
        [cards, save, query, ownedOnly, rarity, edition, kind]
    );
    const owned = collectionProgress(cards, save).owned;

    return (
        <section className="gacha-view">
            <div className="gacha-binder-head">
                <div>
                    <h2>图鉴</h2>
                    <p>
                        已收集 {owned} / {cards.length} 张。
                    </p>
                </div>
                <div className="gacha-progress" aria-hidden="true">
                    <span style={{ width: `${cards.length > 0 ? (owned / cards.length) * 100 : 0}%` }} />
                </div>
            </div>

            <div className="gacha-filters">
                <label>
                    <span>搜索</span>
                    <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="姓名、特性、兵种" />
                </label>
                <label>
                    <span>稀有度</span>
                    <select value={rarity} onChange={(event) => setRarity(event.target.value as Rarity | 'all')}>
                        {RARITIES.map((item) => (
                            <option value={item} key={item}>
                                {item === 'all' ? '全部' : item}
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
                <label className="gacha-checkbox">
                    <input type="checkbox" checked={ownedOnly} onChange={(event) => setOwnedOnly(event.target.checked)} />
                    <span>只看已收集</span>
                </label>
            </div>

            <p className="gacha-result-count">共 {visible.length} 张</p>

            {visible.length === 0 ? (
                <p className="gacha-empty">没有符合条件的卡。</p>
            ) : (
                <div className="gacha-binder-grid">
                    {visible.map((card) => (
                        <div className="gacha-binder-item" key={card.id}>
                            <CardFace card={card} ownedCount={save.owned[card.id]} muted={(save.owned[card.id] ?? 0) === 0} compact />
                            <button type="button" className="gacha-text-button" onClick={() => onSelect(card)}>
                                详情
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
