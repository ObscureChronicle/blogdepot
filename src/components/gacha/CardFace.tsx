import { RARITY_LABELS, SECONDARY_STAT_LABELS, STAT_LABELS } from '../../data/gacha-config';
import type { GachaCard } from '../../utils/gacha-types';

export interface CardFaceProps {
    card: GachaCard;
    /** 点卡面打开详情弹层；词条链接只放在弹层里，卡面只有这一个入口 */
    onSelect: (card: GachaCard) => void;
    ownedCount?: number;
    muted?: boolean;
    compact?: boolean;
    favorite?: boolean;
    onToggleFavorite?: (card: GachaCard) => void;
}

function editionLabel(card: GachaCard): string {
    if (card.edition === 'base') return '本传';
    if (card.edition === 'dlc') return '星命诀';
    return card.kind === 'class' ? '兵种' : '背景';
}

/** 卡名上方的小字：版本与副标题相同（单形态人物的「本传」、兵种的「兵种」）或副标题已含版本（「背景人物」）时只显示一次 */
function metaLabel(card: GachaCard): string {
    const edition = editionLabel(card);
    const subtitle = card.subtitle;
    if (!subtitle || subtitle === edition) return edition;
    if (subtitle.startsWith(edition)) return subtitle;
    return `${edition} · ${subtitle}`;
}

/** 「本名（别名）」拆成两段，别名用小字显示，避免长名挤成两行 */
function splitName(name: string): { main: string; alias?: string } {
    const match = name.match(/^(.+?)（(.+)）$/);
    return match ? { main: match[1], alias: match[2] } : { main: name };
}

function TraitChip({ name }: { name: string }) {
    const strengthened = name.endsWith('*');
    return (
        <span className="gacha-trait">
            {strengthened ? name.slice(0, -1) : name}
            {strengthened && <sup>*</sup>}
        </span>
    );
}

export default function CardFace({ card, onSelect, ownedCount = 0, muted = false, compact = false, favorite = false, onToggleFavorite }: CardFaceProps) {
    const { main, alias } = splitName(card.name);
    // 兵种卡与背景人物没有五维，改用竖排题签占住卡面中部
    const sparse = !card.data;
    const seal = (
        <span className="gacha-seal" data-rarity={card.rarity} role="img" aria-label={`稀有度：${RARITY_LABELS[card.rarity]}（${card.rarity}）`}>
            {RARITY_LABELS[card.rarity]}
        </span>
    );

    return (
        <article
            className={['gacha-card', muted ? 'is-muted' : '', compact ? 'is-compact' : '', sparse ? 'is-sparse' : ''].filter(Boolean).join(' ')}
            data-rarity={card.rarity}
        >
            {/* 铺满卡面的透明按钮：整张卡都能点开详情；收藏按钮叠在它上面 */}
            <button
                type="button"
                className="gacha-card__open"
                aria-label={`${card.name}${card.subtitle ? ` ${card.subtitle}` : ''} 详情`}
                onClick={() => onSelect(card)}
            />
            <div className="gacha-card__head">
                <div className="gacha-card__title">
                    <p className="gacha-card__meta">{metaLabel(card)}</p>
                    {!sparse && (
                        <h3>
                            {main}
                            {alias && <small>{alias}</small>}
                        </h3>
                    )}
                </div>
                {seal}
            </div>

            {sparse && (
                <div className="gacha-card__plaque">
                    <h3>
                        <span>{main}</span>
                        {alias && <small>{alias}</small>}
                    </h3>
                </div>
            )}

            {card.data && (
                <dl className="gacha-stats">
                    {STAT_LABELS.map((label, index) => {
                        const value = card.data?.[index] ?? 0;
                        return (
                            <div className="gacha-stat" key={label}>
                                <dt>{label}</dt>
                                <dd>
                                    <span className="gacha-stat__bar" aria-hidden="true">
                                        <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
                                    </span>
                                    <span className="gacha-stat__value">{value}</span>
                                </dd>
                            </div>
                        );
                    })}
                </dl>
            )}

            {card.data2 && card.data2.length > 0 && (
                <dl className="gacha-stats gacha-stats--secondary">
                    {SECONDARY_STAT_LABELS.map((label, index) => {
                        const value = card.data2?.[index] ?? 0;
                        return (
                            <div className="gacha-stat" key={label}>
                                <dt>{label}</dt>
                                <dd>
                                    <span className="gacha-stat__bar" aria-hidden="true">
                                        <span style={{ width: `${Math.max(0, Math.min(100, value * 10))}%` }} />
                                    </span>
                                    <span className="gacha-stat__value">{value}</span>
                                </dd>
                            </div>
                        );
                    })}
                </dl>
            )}

            {card.traits && card.traits.length > 0 && (
                <div className="gacha-traits">
                    {card.traits.map((trait) => (
                        <TraitChip name={trait} key={trait} />
                    ))}
                </div>
            )}

            {card.classNames && card.classNames.length > 0 && <p className="gacha-classes">{card.classNames.join('、')}</p>}

            {(ownedCount > 0 || onToggleFavorite) && (
                <div className="gacha-card__foot">
                    {ownedCount > 0 && <span className="gacha-owned">×{ownedCount}</span>}
                    {onToggleFavorite && (
                        <button
                            type="button"
                            className="gacha-favorite"
                            aria-label={favorite ? '取消收藏' : '收藏'}
                            aria-pressed={favorite}
                            onClick={() => onToggleFavorite(card)}
                        >
                            {favorite ? '★' : '☆'}
                        </button>
                    )}
                </div>
            )}
        </article>
    );
}
