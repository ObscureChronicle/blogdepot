import { useEffect, useRef, useState } from 'react';
import { EXP_BY_RARITY, PACK_ORDER, PACK_TYPES, RARITY_LABELS } from '../../data/gacha-config';
import { expToNextLevel } from '../../utils/gacha-level';
import { collectionProgress, formatOdds, pityLeft } from '../../utils/gacha-logic';
import type { DrawOutcome, GachaCard, GachaSave, PackKey } from '../../utils/gacha-types';
import CardFace from './CardFace';

export interface DrawViewProps {
    cards: GachaCard[];
    save: GachaSave;
    outcomes: DrawOutcome[] | null;
    drawNonce: number;
    /** 上一次开包的结果还在翻牌：此时禁用其它求贤令，避免覆盖本次结果与升级结算 */
    busy?: boolean;
    onOpenPack: (packKey: PackKey) => void;
    onOpenHelp: () => void;
    onRevealComplete?: () => void;
    onSelect: (card: GachaCard) => void;
}

export default function DrawView({ cards, save, outcomes, drawNonce, busy = false, onOpenPack, onOpenHelp, onRevealComplete, onSelect }: DrawViewProps) {
    const owned = collectionProgress(cards, save).owned;
    const pity = pityLeft(save.pity);
    const expNeeded = expToNextLevel(save.level.lv);
    const available = PACK_ORDER.filter((key) => (save.packs[key] ?? 0) > 0);
    const expGained = outcomes ? outcomes.reduce((sum, outcome) => sum + EXP_BY_RARITY[outcome.card.rarity], 0) : 0;
    const [reveal, setReveal] = useState({ draw: -1, count: 0 });
    const completedDraw = useRef<number | null>(null);
    const resultRef = useRef<HTMLDivElement>(null);
    const scrolledDraw = useRef(drawNonce);
    const revealed = reveal.draw === drawNonce ? reveal.count : 0;

    // 结果区在求贤令列表下方，窄屏开包后可能整个落在视口外：新结果出现时滚过去。
    // 切回页签时组件重新挂载也会带着旧结果，那次不滚（页签切换本身会回到页首）
    useEffect(() => {
        if (!outcomes || outcomes.length === 0) return;
        if (scrolledDraw.current === drawNonce) return;
        scrolledDraw.current = drawNonce;
        resultRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, [drawNonce, outcomes]);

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
                    <h2>求贤</h2>
                    <p>
                        已收集 {owned} / {cards.length} 张，累计招纳 {save.draws} 次人才。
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
                    <span className="gacha-level__lv">霸府等级 {save.level.lv}</span>
                    <span className="gacha-level__exp">
                        {save.level.exp} / {expNeeded} 经验
                    </span>
                </div>
                <div
                    className="gacha-level__bar"
                    role="progressbar"
                    aria-label="霸府等级经验"
                    aria-valuemin={0}
                    aria-valuemax={expNeeded}
                    aria-valuenow={save.level.exp}
                >
                    <span style={{ width: `${(save.level.exp / expNeeded) * 100}%` }} />
                </div>
                <p>升到下一级所需经验为当前等级 × 2（本级 {expNeeded} 点）。等级不影响招纳概率。</p>
            </div>

            <div className="gacha-pity">
                <h3>距离保底</h3>
                <dl>
                    <div className="gacha-pity__row" data-rarity="SR">
                        <dt>{RARITY_LABELS.SR}或以上</dt>
                        <dd>{pity.sr} 抽内</dd>
                    </div>
                    <div className="gacha-pity__row" data-rarity="SSR">
                        <dt>{RARITY_LABELS.SSR}或以上</dt>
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
                <p>保底跨求贤令累计；当前求贤令不含对应稀有度时等待下一个能兑现的求贤令。</p>
            </div>

            <h3>求贤令</h3>
            {available.length === 0 ? (
                <p className="gacha-empty">暂无求贤令，于「清议」页签通过举孝廉、品中正或乡里传闻获取求贤令。</p>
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
                                <p className="gacha-pack__odds">{formatOdds(pack.odds)}</p>
                                <button
                                    type="button"
                                    className="gacha-button gacha-button--primary"
                                    disabled={busy}
                                    onClick={() => onOpenPack(key)}
                                >
                                    招纳人才
                                </button>
                            </article>
                        );
                    })}
                </div>
            )}

            {outcomes && outcomes.length > 0 && (
                <div className="gacha-result" key={drawNonce} ref={resultRef}>
                    <div className="gacha-result__head">
                        <div aria-live="polite">
                            <h3>本次结果</h3>
                            <p>
                                {outcomes.filter((outcome) => outcome.duplicate).length > 0 ? '重复招纳已自动换成玉璧。' : '全部为首次获得。'}本次经验 +{expGained}。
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
                                            <CardFace card={outcome.card} onSelect={onSelect} ownedCount={save.owned[outcome.card.id]} />
                                            <div className="gacha-result__badges">
                                                {outcome.duplicate ? (
                                                    <span className="gacha-badge gacha-badge--dup">重复 +{outcome.jadeGained} 玉璧</span>
                                                ) : (
                                                    <span className="gacha-badge">首次获得</span>
                                                )}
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
