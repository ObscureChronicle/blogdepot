import { useEffect, useRef, useState } from 'react';
import { CHEST_TABLE, EXP_BY_RARITY, LEVEL_EXP, PACK_ORDER, PACK_TYPES, RARITY_LABELS } from '../../data/gacha-config';
import { collectionProgress, pityLeft } from '../../utils/gacha-logic';
import { nextGoldLevel } from '../../utils/gacha-level';
import { RARITY_ORDER, type DrawOutcome, type GachaCard, type GachaSave, type PackKey } from '../../utils/gacha-types';
import CardFace from './CardFace';

export interface DrawViewProps {
    cards: GachaCard[];
    save: GachaSave;
    outcomes: DrawOutcome[] | null;
    drawNonce: number;
    onOpenPack: (packKey: PackKey) => void;
    onOpenChest: () => void;
    onOpenAllChests: () => void;
    onOpenHelp: () => void;
    onRevealComplete?: () => void;
    onSelect: (card: GachaCard) => void;
}

function oddsText(packKey: PackKey): string {
    const pack = PACK_TYPES[packKey];
    return RARITY_ORDER.filter((rarity) => (pack.odds[rarity] ?? 0) > 0)
        .map((rarity) => `${RARITY_LABELS[rarity]} ${pack.odds[rarity]}%`)
        .join(' / ');
}

export default function DrawView({ cards, save, outcomes, drawNonce, onOpenPack, onOpenChest, onOpenAllChests, onOpenHelp, onRevealComplete, onSelect }: DrawViewProps) {
    const owned = collectionProgress(cards, save).owned;
    const pity = pityLeft(save.pity);
    const available = PACK_ORDER.filter((key) => (save.packs[key] ?? 0) > 0);
    const expGained = outcomes ? outcomes.reduce((sum, outcome) => sum + EXP_BY_RARITY[outcome.card.rarity], 0) : 0;
    const chestOdds = CHEST_TABLE.map((row) => `${PACK_TYPES[row.pack].label} ${row.weight}%`).join(' / ');
    const [reveal, setReveal] = useState({ draw: -1, count: 0 });
    const completedDraw = useRef<number | null>(null);
    const revealed = reveal.draw === drawNonce ? reveal.count : 0;

    useEffect(() => {
        if (!outcomes || outcomes.length === 0) return;
        if (reveal.draw !== drawNonce || reveal.count < outcomes.length) return;
        if (completedDraw.current === drawNonce) return;
        completedDraw.current = drawNonce;
        onRevealComplete?.();
    }, [reveal, outcomes, drawNonce, onRevealComplete]);

    useEffect(() => {
        if (!outcomes || outcomes.length === 0) {
            setReveal({ draw: drawNonce, count: 0 });
            return;
        }
        if (typeof window === 'undefined' || outcomes.length <= 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setReveal({ draw: drawNonce, count: outcomes.length });
            return;
        }
        setReveal({ draw: drawNonce, count: 0 });
        let timer = 0;
        timer = window.setInterval(() => {
            setReveal((current) => {
                if (current.draw !== drawNonce) return current;
                const next = Math.min(outcomes.length, current.count + 1);
                if (next >= outcomes.length) window.clearInterval(timer);
                return { draw: drawNonce, count: next };
            });
        }, 260);
        return () => window.clearInterval(timer);
    }, [outcomes, drawNonce]);

    return (
        <section className="gacha-view">
            <div className="gacha-draw-head">
                <div>
                    <h2>抽卡</h2>
                    <p>
                        已收集 {owned} / {cards.length} 张，累计抽卡 {save.draws} 次。
                    </p>
                </div>
                <div className="gacha-draw-head__actions">
                    <p className="gacha-jade">玉璧 {save.jade}</p>
                    <button type="button" className="gacha-button" onClick={onOpenHelp}>
                        规则说明
                    </button>
                </div>
            </div>

            <div className="gacha-level">
                <div className="gacha-level__head">
                    <span className="gacha-level__lv">Lv.{save.level.lv}</span>
                    <span className="gacha-level__exp">
                        {save.level.exp} / {LEVEL_EXP} 经验
                    </span>
                </div>
                <div className="gacha-level__bar" role="progressbar" aria-valuemin={0} aria-valuemax={LEVEL_EXP} aria-valuenow={save.level.exp}>
                    <span style={{ width: `${(save.level.exp / LEVEL_EXP) * 100}%` }} />
                </div>
                <p>
                    每 {LEVEL_EXP} 点经验提升 1 级并获得 1 个宝箱；每 10 级额外获得 1 个黄金包（下一份 Lv.{nextGoldLevel(save.level.lv)}）。等级不影响抽卡概率。
                </p>
            </div>

            <div className="gacha-chest">
                <div>
                    <h3>升级宝箱 ×{save.chests}</h3>
                    <p>每升 1 级获得 1 个宝箱，可开出：{chestOdds}。</p>
                </div>
                <div className="gacha-chest__actions">
                    <button type="button" className="gacha-button" disabled={save.chests <= 0} onClick={onOpenChest}>
                        开启一个
                    </button>
                    <button type="button" className="gacha-button gacha-button--accent" disabled={save.chests <= 0} onClick={onOpenAllChests}>
                        全部开启
                    </button>
                </div>
            </div>

            <div className="gacha-pity">
                <h3>距离保底</h3>
                <dl>
                    <div className="gacha-pity__row" data-rarity="SR">
                        <dt>{RARITY_LABELS.SR} 或以上</dt>
                        <dd>{pity.sr} 抽内</dd>
                    </div>
                    <div className="gacha-pity__row" data-rarity="SSR">
                        <dt>{RARITY_LABELS.SSR} 或以上</dt>
                        <dd>{pity.ssr} 抽内</dd>
                    </div>
                    <div className="gacha-pity__row" data-rarity="UR">
                        <dt>
                            {RARITY_LABELS.UR}
                            {save.pity.urSeen ? '（首张后）' : '（首张）'}
                        </dt>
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
                        <div>
                            <h3>本次结果</h3>
                            <p>
                                {outcomes.filter((outcome) => outcome.duplicate).length > 0 ? '重复卡已自动换成玉璧。' : '全部为新卡。'}本次经验 +{expGained}。
                            </p>
                        </div>
                        {revealed < outcomes.length && (
                            <button type="button" className="gacha-button" onClick={() => setReveal({ draw: drawNonce, count: outcomes.length })}>
                                跳过动画
                            </button>
                        )}
                    </div>
                    <div className="gacha-result-grid">
                        {outcomes.map((outcome, index) => {
                            const shown = index < revealed;
                            return (
                                <div
                                    className={['gacha-result__item', shown ? 'is-revealed' : 'is-hidden'].join(' ')}
                                    data-rarity={outcome.card.rarity}
                                    key={`${outcome.card.id}-${index}`}
                                >
                                    {shown ? (
                                        <>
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
                                        </>
                                    ) : (
                                        <div className="gacha-reveal-back" aria-label="未翻开的卡">
                                            <span>？</span>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </section>
    );
}
