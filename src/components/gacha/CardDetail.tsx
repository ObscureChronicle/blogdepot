import { CHARACTER_LINK_LABEL, CLASS_LINK_LABEL, RARITY_LABELS, SECONDARY_STAT_LABELS, STAT_LABELS } from '../../data/gacha-config';
import type { GachaCard } from '../../utils/gacha-types';
import GachaModal from './GachaModal';
import TraitChips from './TraitChips';

export interface CardDetailProps {
    card: GachaCard;
    favorite?: boolean;
    onToggleFavorite?: (card: GachaCard) => void;
    onClose: () => void;
}

export default function CardDetail({ card, favorite = false, onToggleFavorite, onClose }: CardDetailProps) {
    return (
        <GachaModal label={`${card.name}${card.subtitle ? ` ${card.subtitle}` : ''} 详情`} onClose={onClose}>
            <div className="gacha-modal__head">
                <span className="gacha-rarity" data-rarity={card.rarity}>
                    {RARITY_LABELS[card.rarity]}
                </span>
                <div className="gacha-modal__actions">
                    {onToggleFavorite && (
                        <button
                            type="button"
                            className="gacha-favorite gacha-favorite--text"
                            aria-label={favorite ? '不视为心腹' : '标为心腹'}
                            aria-pressed={favorite}
                            onClick={() => onToggleFavorite(card)}
                        >
                            {favorite ? '★ 已标心腹' : '☆ 标为心腹'}
                        </button>
                    )}
                    <button type="button" className="gacha-icon-button" onClick={onClose} aria-label="关闭" autoFocus>
                        ×
                    </button>
                </div>
            </div>

            <h2 className="gacha-modal__title">{card.name}</h2>
            {card.subtitle && <p className="gacha-modal__subtitle">{card.subtitle}</p>}

            <dl className="gacha-modal__meta">
                <div>
                    <dt>类别</dt>
                    <dd>{card.kind === 'class' ? '兵种' : card.edition === 'base' ? '本传人物' : card.edition === 'dlc' ? '星命诀人物' : '背景人物'}</dd>
                </div>
                <div>
                    <dt>卡号</dt>
                    <dd>{card.id}</dd>
                </div>
            </dl>

            {card.data && (
                <dl className="gacha-modal__stats">
                    {STAT_LABELS.map((label, index) => (
                        <div key={label}>
                            <dt>{label}</dt>
                            <dd>{card.data?.[index] ?? '—'}</dd>
                        </div>
                    ))}
                </dl>
            )}

            {card.data2 && card.data2.length > 0 && (
                <dl className="gacha-modal__stats">
                    {SECONDARY_STAT_LABELS.map((label, index) => (
                        <div key={label}>
                            <dt>{label}</dt>
                            <dd>{card.data2?.[index] ?? '—'}</dd>
                        </div>
                    ))}
                </dl>
            )}

            {card.traits && card.traits.length > 0 && (
                <section className="gacha-modal__section">
                    <h3>特性</h3>
                    <TraitChips traits={card.traits} levels={card.traitLevels} />
                </section>
            )}

            {card.classNames && card.classNames.length > 0 && (
                <section className="gacha-modal__section">
                    <h3>兵种</h3>
                    <p>{card.classNames.join('、')}</p>
                </section>
            )}

            {card.description && (
                <section className="gacha-modal__section">
                    <h3>说明</h3>
                    <p>{card.description}</p>
                </section>
            )}

            <a className="gacha-button gacha-button--primary" href={card.href}>
                {card.kind === 'class' ? CLASS_LINK_LABEL : CHARACTER_LINK_LABEL}
            </a>
        </GachaModal>
    );
}
