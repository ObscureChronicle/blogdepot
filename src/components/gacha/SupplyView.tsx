import { BASE_GIFT_CAP, BASE_GIFT_INTERVAL, CHEST_TABLE, PACK_TYPES, SHELF_INTERVAL } from '../../data/gacha-config';
import { baseSupplyState, dailyState, formatDuration, shelfState } from '../../utils/gacha-economy';
import { formatOdds } from '../../utils/gacha-logic';
import { nextGoldLevel } from '../../utils/gacha-level';
import type { GachaSave } from '../../utils/gacha-types';
import { useNow } from './useNow';

export interface SupplyViewProps {
    save: GachaSave;
    onClaimBase: () => void;
    onClaimDaily: () => void;
    onClaimShelf: (index: number) => void;
    onOpenChest: () => void;
    onOpenAllChests: () => void;
}

export default function SupplyView({ save, onClaimBase, onClaimDaily, onClaimShelf, onOpenChest, onOpenAllChests }: SupplyViewProps) {
    // 倒计时只在宝箱页需要，秒级时钟放在这里而不是 GachaGame
    const now = useNow();
    const base = baseSupplyState(save, now);
    const daily = dailyState(save, now);
    const shelf = shelfState(save, now);
    const chestOdds = CHEST_TABLE.map((row) => `${PACK_TYPES[row.pack].label} ${row.weight}%`).join(' / ');

    return (
        <section className="gacha-view">
            <div className="gacha-draw-head">
                <div>
                    <h2>宝箱</h2>
                    <p>开启升级宝箱，领取基础补给、每日求贤令与货架上的求贤令。</p>
                </div>
                <p className="gacha-jade">玉璧 {save.jade}</p>
            </div>

            <div className="gacha-chest">
                <div>
                    <h3>升级宝箱 ×{save.chests}</h3>
                    <p>
                        霸府等级每提升 1 级获得 1 个宝箱，可开出：{chestOdds}；每 10 级额外获得 1 个逸群求贤令（下一份在霸府等级{' '}
                        {nextGoldLevel(save.level.lv)}）。
                    </p>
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

            <article className="gacha-supply">
                <div className="gacha-supply__head">
                    <h3>求贤令补给</h3>
                    <p>
                        基础补给每 {Math.round(BASE_GIFT_INTERVAL / 60000)} 分钟 1 个下品求贤令，最多存 {BASE_GIFT_CAP} 个；货架每{' '}
                        {Math.round(SHELF_INTERVAL / 60000)} 分钟刷新 3 个求贤令。
                    </p>
                </div>

                <div className="gacha-supply__row">
                    <div className="gacha-supply__body">
                        <h4>基础补给</h4>
                        <p>
                            每 {Math.round(BASE_GIFT_INTERVAL / 60000)} 分钟累积 1 个下品求贤令，最多存 {base.cap} 个。
                        </p>
                        <p className="gacha-supply__count">
                            库存 {base.held} / {base.cap} · 待领取 {base.pending}
                        </p>
                        <p className="gacha-timer">{base.full ? '已达上限' : `下次补给 ${formatDuration(base.nextIn)}`}</p>
                    </div>
                    <button
                        type="button"
                        className="gacha-button gacha-button--primary"
                        disabled={base.pending <= 0}
                        aria-label="领取基础补给"
                        onClick={onClaimBase}
                    >
                        领取基础补给{base.pending > 0 ? `（${base.pending}）` : ''}
                    </button>
                </div>

                <div className="gacha-supply__row">
                    <div className="gacha-supply__body">
                        <h4>每日求贤令</h4>
                        <p>每天可领 1 个中品求贤令（3 张，众以上）。</p>
                        <p className="gacha-supply__count">{daily.claimed ? '今日已领取' : '今日尚未领取'}</p>
                        <p className="gacha-timer">{daily.claimed ? `明日刷新 ${formatDuration(daily.nextIn)}` : '按本地日期 0 点刷新'}</p>
                    </div>
                    <button type="button" className="gacha-button gacha-button--primary" disabled={daily.claimed} aria-label="领取每日求贤令" onClick={onClaimDaily}>
                        {daily.claimed ? '今日已领取' : '领取每日求贤令'}
                    </button>
                </div>

                <div className="gacha-supply__shelf">
                    <div className="gacha-shelf-head">
                        <h4>货架</h4>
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
                                        <p className="gacha-pack__odds">{formatOdds(pack.odds)}</p>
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
                </div>
            </article>
        </section>
    );
}
