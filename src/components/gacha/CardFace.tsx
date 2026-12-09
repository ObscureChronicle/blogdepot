import { CHARACTER_LINK_LABEL, CLASS_LINK_LABEL, RARITY_LABELS, SECONDARY_STAT_LABELS, STAT_LABELS } from '../../data/gacha-config';
import type { GachaCard } from '../../utils/gacha-types';

export interface CardFaceProps {
    card: GachaCard;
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

function TraitChip({ name }: { name: string }) {
    const strengthened = name.endsWith('*');
    return (
        <span className="gacha-trait">
            {strengthened ? name.slice(0, -1) : name}
            {strengthened && <sup>*</sup>}
        </span>
    );
}

export default function CardFace({ card, ownedCount = 0, muted = false, compact = false, favorite = false, onToggleFavorite }: CardFaceProps) {
    return (
        <article className={['gacha-card', muted ? 'is-muted' : '', compact ? 'is-compact' : ''].filter(Boolean).join(' ')} data-rarity={card.rarity}>
            <div className="gacha-card__head">
                <span className="gacha-rarity" data-rarity={card.rarity}>
                    {RARITY_LABELS[card.rarity]}
                </span>
                <span className="gacha-edition">{editionLabel(card)}</span>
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

            <div className="gacha-card__title">
                <h3>{card.name}</h3>
                {card.subtitle && <p>{card.subtitle}</p>}
            </div>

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

            <a className="gacha-card__link" href={card.href}>
                {card.kind === 'class' ? CLASS_LINK_LABEL : CHARACTER_LINK_LABEL}
            </a>
        </article>
    );
}
