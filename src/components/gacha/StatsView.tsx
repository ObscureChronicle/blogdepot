import { useMemo } from 'react';
import { PACK_TYPES, RARITY_LABELS } from '../../data/gacha-config';
import { collectionProgress, pityLeft } from '../../utils/gacha-logic';
import { effectiveStreak } from '../../utils/gacha-stats';
import { RARITY_ORDER, type GachaCard, type GachaSave } from '../../utils/gacha-types';

export interface StatsViewProps {
    cards: GachaCard[];
    save: GachaSave;
}

function formatAt(at: number): string {
    const date = new Date(at);
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getMonth() + 1}-${date.getDate()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function StatsView({ cards, save }: StatsViewProps) {
    const progress = collectionProgress(cards, save);
    const pity = pityLeft(save.pity);
    const byId = useMemo(() => new Map(cards.map((card) => [card.id, card])), [cards]);
    const recent = [...save.history].reverse().slice(0, 50);
    const rarityTotal = Object.values(save.stats.rarityPulls).reduce((sum, value) => sum + value, 0);

    return (
        <section className="gacha-view">
            <div className="gacha-draw-head">
                <div>
                    <h2>记录</h2>
                    <p>
                        累计招纳 {save.draws} 次人才，开启 {save.stats.packsOpened} 个求贤令，已收集 {progress.owned} / {progress.total} 张。
                    </p>
                </div>
                <p className="gacha-jade">玉璧 {save.jade}</p>
            </div>

            <dl className="gacha-save-stats gacha-stats-grid">
                <div>
                    <dt>霸府等级</dt>
                    <dd>{save.level.lv}</dd>
                </div>
                <div>
                    <dt>累计获得玉璧</dt>
                    <dd>{save.stats.jadeEarned}</dd>
                </div>
                <div>
                    <dt>求贤令（3 张）</dt>
                    <dd>{save.stats.tenPulls} 个</dd>
                </div>
                <div>
                    <dt>双黄</dt>
                    <dd>{save.stats.twin} 次</dd>
                </div>
                <div>
                    <dt>最高连红</dt>
                    <dd>{save.stats.hotMax} 次</dd>
                </div>
                <div>
                    <dt>连续招纳</dt>
                    <dd>{effectiveStreak(save.stats)} 天</dd>
                </div>
                <div>
                    <dt>开启清议</dt>
                    <dd>{save.stats.chestsOpened} 次</dd>
                </div>
                <div>
                    <dt>兑换</dt>
                    <dd>{save.stats.exchanges} 张</dd>
                </div>
            </dl>

            <div className="gacha-stats-section">
                <h3>稀有度分布</h3>
                <div className="gacha-rarity-stats">
                    {RARITY_ORDER.map((rarity) => {
                        const count = save.stats.rarityPulls[rarity] ?? 0;
                        const ratio = rarityTotal > 0 ? count / rarityTotal : 0;
                        return (
                            <div className="gacha-rarity-stat" data-rarity={rarity} key={rarity}>
                                <span>{RARITY_LABELS[rarity]}</span>
                                <strong>{count}</strong>
                                <em>{(ratio * 100).toFixed(1)}%</em>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="gacha-stats-section">
                <h3>保底进度</h3>
                <dl className="gacha-stats-pity">
                    <div>
                        <dt>{RARITY_LABELS.SR}或以上</dt>
                        <dd>{pity.sr} 抽内</dd>
                    </div>
                    <div>
                        <dt>{RARITY_LABELS.SSR}或以上</dt>
                        <dd>{pity.ssr} 抽内</dd>
                    </div>
                    <div>
                        <dt>{RARITY_LABELS.UR}</dt>
                        <dd>{pity.ur} 抽内</dd>
                    </div>
                </dl>
            </div>

            <div className="gacha-stats-section">
                <h3>最近招纳</h3>
                {recent.length === 0 ? (
                    <p className="gacha-empty">还没有记录。</p>
                ) : (
                    <ol className="gacha-history">
                        {recent.map((entry, index) => {
                            const card = byId.get(entry.cardId);
                            return (
                                <li data-rarity={entry.rarity} key={`${entry.cardId}-${entry.at}-${index}`}>
                                    <span className="gacha-history__rarity">{RARITY_LABELS[entry.rarity]}</span>
                                    <span className="gacha-history__name">{card?.name ?? entry.cardId}</span>
                                    <span className="gacha-history__pack">{PACK_TYPES[entry.pack].label}</span>
                                    <time dateTime={new Date(entry.at).toISOString()}>{formatAt(entry.at)}</time>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </div>
        </section>
    );
}
