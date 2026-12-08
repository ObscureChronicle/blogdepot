import { PACK_ORDER, PACK_TYPES } from '../../data/gacha-config';
import { collectionProgress, pityLeft } from '../../utils/gacha-logic';
import { RARITY_ORDER, type DrawOutcome, type GachaCard, type GachaSave, type PackKey } from '../../utils/gacha-types';
import CardFace from './CardFace';

export interface DrawViewProps {
    cards: GachaCard[];
    save: GachaSave;
    outcomes: DrawOutcome[] | null;
    drawNonce: number;
    onOpenPack: (packKey: PackKey) => void;
    onSelect: (card: GachaCard) => void;
}

function oddsText(packKey: PackKey): string {
    const pack = PACK_TYPES[packKey];
    return RARITY_ORDER.filter((rarity) => (pack.odds[rarity] ?? 0) > 0)
        .map((rarity) => `${rarity} ${pack.odds[rarity]}%`)
        .join(' / ');
}

export default function DrawView({ cards, save, outcomes, drawNonce, onOpenPack, onSelect }: DrawViewProps) {
    const owned = collectionProgress(cards, save).owned;
    const pity = pityLeft(save.pity);
    const available = PACK_ORDER.filter((key) => (save.packs[key] ?? 0) > 0);

    return (
        <section className="gacha-view">
            <div className="gacha-draw-head">
                <div>
                    <h2>抽卡</h2>
                    <p>
                        已收集 {owned} / {cards.length} 张，累计抽卡 {save.draws} 次。
                    </p>
                </div>
                <p className="gacha-jade">玉璧 {save.jade}</p>
            </div>

            <div className="gacha-pity">
                <h3>距离保底</h3>
                <dl>
                    <div className="gacha-pity__row" data-rarity="SR">
                        <dt>SR 或以上</dt>
                        <dd>{pity.sr} 抽内</dd>
                    </div>
                    <div className="gacha-pity__row" data-rarity="SSR">
                        <dt>SSR 或以上</dt>
                        <dd>{pity.ssr} 抽内</dd>
                    </div>
                    <div className="gacha-pity__row" data-rarity="UR">
                        <dt>UR{save.pity.urSeen ? '（首张后）' : '（首张）'}</dt>
                        <dd>{pity.ur} 抽内</dd>
                    </div>
                </dl>
                <p>保底跨包裹累计；包裹没有对应档位时等待下一个能兑现的包裹。</p>
            </div>

            <h3>包裹</h3>
            {available.length === 0 ? (
                <p className="gacha-empty">暂无包裹，去「补给」领取基础补给、每日十连或货架包裹。</p>
            ) : (
                <div className="gacha-pack-grid">
                    {available.map((key) => {
                        const pack = PACK_TYPES[key];
                        return (
                            <article className="gacha-pack" data-pack={key} key={key}>
                                <div className="gacha-pack__head">
                                    <h3>{pack.label}</h3>
                                    <span className="gacha-pack__count">×{save.packs[key]}</span>
                                </div>
                                <p>
                                    {pack.size} 张 · {pack.note}
                                </p>
                                <p className="gacha-pack__odds">{oddsText(key)}</p>
                                <button type="button" className="gacha-button gacha-button--primary" onClick={() => onOpenPack(key)}>
                                    开启
                                </button>
                            </article>
                        );
                    })}
                </div>
            )}

            {outcomes && outcomes.length > 0 && (
                <div className="gacha-result" key={drawNonce}>
                    <div className="gacha-result__head">
                        <h3>本次结果</h3>
                        <p>{outcomes.filter((outcome) => outcome.duplicate).length > 0 ? '重复卡已自动换成玉璧。' : '全部为新卡。'}</p>
                    </div>
                    <div className="gacha-result-grid">
                        {outcomes.map((outcome, index) => (
                            <div className="gacha-result__item" key={`${outcome.card.id}-${index}`} style={{ animationDelay: `${index * 45}ms` }}>
                                <CardFace card={outcome.card} ownedCount={save.owned[outcome.card.id]} />
                                <div className="gacha-result__badges">
                                    {outcome.duplicate ? (
                                        <span className="gacha-badge gacha-badge--dup">重复 +{outcome.jadeGained} 玉璧</span>
                                    ) : (
                                        <span className="gacha-badge">首次获得</span>
                                    )}
                                    <button type="button" className="gacha-text-button" onClick={() => onSelect(outcome.card)}>
                                        详情
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </section>
    );
}
