import { BASE_GIFT_CAP, BASE_GIFT_INTERVAL, PACK_TYPES, RARITY_LABELS, SHELF_INTERVAL } from '../../data/gacha-config';
import { baseSupplyState, dailyState, formatDuration, shelfState } from '../../utils/gacha-economy';
import { RARITY_ORDER, type GachaSave, type PackKey } from '../../utils/gacha-types';
import { useNow } from './useNow';

export interface SupplyViewProps {
    save: GachaSave;
    onClaimBase: () => void;
    onClaimDaily: () => void;
    onClaimShelf: (index: number) => void;
}

function oddsText(packKey: PackKey): string {
    const pack = PACK_TYPES[packKey];
    return RARITY_ORDER.filter((rarity) => (pack.odds[rarity] ?? 0) > 0)
        .map((rarity) => `${RARITY_LABELS[rarity]} ${pack.odds[rarity]}%`)
        .join(' / ');
}

export default function SupplyView({ save, onClaimBase, onClaimDaily, onClaimShelf }: SupplyViewProps) {
    // 倒计时只在补给页需要，秒级时钟放在这里而不是 GachaGame
    const now = useNow();
    const base = baseSupplyState(save, now);
    const daily = dailyState(save, now);
    const shelf = shelfState(save, now);

    return (
        <section className="gacha-view">
            <div className="gacha-draw-head">
                <div>
                    <h2>补给</h2>
                    <p>
                        基础补给每 {Math.round(BASE_GIFT_INTERVAL / 60000)} 分钟 1 包，最多存 {BASE_GIFT_CAP} 包；货架每 {Math.round(SHELF_INTERVAL / 60000)} 分钟刷新 3
                        个包裹。
                    </p>
                </div>
                <p className="gacha-jade">玉璧 {save.jade}</p>
            </div>

            <div className="gacha-supply-grid">
                <article className="gacha-supply">
                    <h3>基础补给</h3>
                    <p>每 {Math.round(BASE_GIFT_INTERVAL / 60000)} 分钟累积 1 个基础包，最多存 {base.cap} 个。</p>
                    <p className="gacha-supply__count">
                        库存 {base.held} / {base.cap} · 待领取 {base.pending}
                    </p>
                    <p className="gacha-timer">{base.full ? '已达上限' : `下次补给 ${formatDuration(base.nextIn)}`}</p>
                    <button
                        type="button"
                        className="gacha-button gacha-button--primary"
                        disabled={base.pending <= 0}
                        aria-label="领取基础补给"
                        onClick={onClaimBase}
                    >
                        领取基础补给{base.pending > 0 ? `（${base.pending}）` : ''}
                    </button>
                </article>

                <article className="gacha-supply">
                    <h3>每日十连</h3>
                    <p>每天可领 1 个基础十连包，第 10 张才以上。</p>
                    <p className="gacha-supply__count">{daily.claimed ? '今日已领取' : '今日尚未领取'}</p>
                    <p className="gacha-timer">{daily.claimed ? `明日刷新 ${formatDuration(daily.nextIn)}` : '按本地日期 0 点刷新'}</p>
                    <button type="button" className="gacha-button gacha-button--primary" disabled={daily.claimed} aria-label="领取每日十连" onClick={onClaimDaily}>
                        {daily.claimed ? '今日已领取' : '领取每日十连'}
                    </button>
                </article>
            </div>

            <div className="gacha-shelf-head">
                <h3>货架</h3>
                <p className="gacha-timer">下次刷新 {formatDuration(shelf.refreshIn)}</p>
            </div>

            {shelf.offers.length === 0 ? (
                <p className="gacha-empty">正在生成货架…</p>
            ) : (
                <ul className="gacha-shelf">
                    {shelf.offers.map((key, index) => {
                        const pack = PACK_TYPES[key];
                        const claimed = shelf.claimed[index];
                        return (
                            <li className="gacha-shelf__item" data-pack={key} key={`${key}-${index}`}>
                                <div className="gacha-pack__head">
                                    <h4>{pack.label}</h4>
                                    <span className="gacha-pack__count">×1</span>
                                </div>
                                <p>
                                    {pack.size} 张 · {pack.note}
                                </p>
                                <p className="gacha-pack__odds">{oddsText(key)}</p>
                                <button
                                    type="button"
                                    className="gacha-button gacha-button--small"
                                    disabled={claimed}
                                    aria-label={`领取${pack.label}`}
                                    onClick={() => onClaimShelf(index)}
                                >
                                    {claimed ? '已领取' : '领取'}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
