import { DRAW_ODDS, TEN_PULL_SIZE } from '../../data/gacha-config';
import { collectionProgress } from '../../utils/gacha-logic';
import type { DrawOutcome, GachaCard, GachaSave, Rarity } from '../../utils/gacha-types';
import CardFace from './CardFace';

export interface DrawViewProps {
    cards: GachaCard[];
    save: GachaSave;
    outcomes: DrawOutcome[] | null;
    drawNonce: number;
    onDraw: (count: number) => void;
    onSelect: (card: GachaCard) => void;
}

const RARITIES: Rarity[] = ['N', 'R', 'SR', 'SSR', 'UR'];

export default function DrawView({ cards, save, outcomes, drawNonce, onDraw, onSelect }: DrawViewProps) {
    const owned = collectionProgress(cards, save).owned;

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

            <div className="gacha-odds">
                <h3>概率</h3>
                <dl>
                    {RARITIES.map((rarity) => (
                        <div key={rarity} className="gacha-odds__row" data-rarity={rarity}>
                            <dt>{rarity}</dt>
                            <dd>{DRAW_ODDS[rarity]}%</dd>
                        </div>
                    ))}
                </dl>
                <p>十连第 {TEN_PULL_SIZE} 张必为 SR 或以上。稀有度按统御、武勇、智略、魅力评定，气运不参与；多形态人物最高形态提一档、其余降一档。</p>
            </div>

            <div className="gacha-draw-actions">
                <button type="button" className="gacha-button gacha-button--primary" onClick={() => onDraw(1)}>
                    单抽
                </button>
                <button type="button" className="gacha-button gacha-button--accent" onClick={() => onDraw(TEN_PULL_SIZE)}>
                    十连
                </button>
            </div>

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
