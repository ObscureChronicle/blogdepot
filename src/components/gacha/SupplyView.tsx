import { BASE_GIFT_CAP, BASE_GIFT_INTERVAL, CHEST_TABLE, PACK_TYPES, SHELF_INTERVAL } from '../../data/gacha-config';
import { baseSupplyState, dailyState, formatDuration, shelfState } from '../../utils/gacha-economy';
import { nextGoldLevel } from '../../utils/gacha-level';
import { formatOdds } from '../../utils/gacha-logic';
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
    // 倒计时只在清议页需要，秒级时钟放在这里而不是 GachaGame
    const now = useNow();
    const base = baseSupplyState(save, now);
    const daily = dailyState(save, now);
    const shelf = shelfState(save, now);
    const chestOdds = CHEST_TABLE.map((row) => `${PACK_TYPES[row.pack].label} ${row.weight}%`).join(' / ');

    return (
        <section className="gacha-view">
            <div className="gacha-draw-head">
                <div>
                    <h2>清议</h2>
                    <p>进行清议，获取不同品质的求贤令。</p>
                </div>
                <p className="gacha-jade">玉璧 {save.jade}</p>
            </div>

            <div className="gacha-chest">
                <div>
                    <h3>清议次数 ×{save.chests}</h3>
                    <p>
                        霸府等级每提升 1 级使清议次数 +1，可开出：{chestOdds}；每 10 级额外获得 1 个逸群（下一份在霸府等级{' '}
                        {nextGoldLevel(save.level.lv)}）。
                    </p>
                </div>
                <div className="gacha-chest__actions">
                    <button type="button" className="gacha-button" disabled={save.chests <= 0} onClick={onOpenChest}>
                        清议一次
                    </button>
                    <button type="button" className="gacha-button gacha-button--accent" disabled={save.chests <= 0} onClick={onOpenAllChests}>
                        锐评天下
                    </button>
                </div>
            </div>

            <article className="gacha-supply">
                <div className="gacha-supply__head">
                    <h3>求贤令补给</h3>
                    <p>
                        举孝廉每 {Math.round(BASE_GIFT_INTERVAL / 60000)} 分钟 1 个下品，最多存 {BASE_GIFT_CAP} 个；乡里传闻每{' '}
                        {Math.round(SHELF_INTERVAL / 60000)} 分钟刷新 3 个求贤令。
                    </p>
                </div>

                <div className="gacha-supply__row">
                    <div className="gacha-supply__body">
                        <h4>举孝廉</h4>
                        <p>
                            每 {Math.round(BASE_GIFT_INTERVAL / 60000)} 分钟累积 1 个下品，最多存 {base.cap} 个。
                        </p>
                        <p className="gacha-supply__count">
                            库存 {base.held} 个 · 上限 {base.cap} 个 · 待领取 {base.pending}
                        </p>
                        {base.held > base.cap && <p className="gacha-timer">开局赠送的下品可超出上限，用掉后才会重新累积。</p>}
                        <p className="gacha-timer">{base.full ? '已达上限' : `下次补给 ${formatDuration(base.nextIn)}`}</p>
                    </div>
                    <button
                        type="button"
                        className="gacha-button gacha-button--primary"
                        disabled={base.pending <= 0}
                        aria-label="举孝廉"
                        onClick={onClaimBase}
                    >
                        举孝廉{base.pending > 0 ? `（${base.pending}）` : ''}
                    </button>
                </div>

                <div className="gacha-supply__row">
                    <div className="gacha-supply__body">
                        <h4>品中正</h4>
                        <p>每天可领 1 个中品（3 张，众以上）。</p>
                        <p className="gacha-supply__count">{daily.claimed ? '今日已领取' : '今日尚未领取'}</p>
                        <p className="gacha-timer">{daily.claimed ? `明日刷新 ${formatDuration(daily.nextIn)}` : '按本地日期 0 点刷新'}</p>
                    </div>
                    <button
                        type="button"
                        className="gacha-button gacha-button--primary"
                        disabled={daily.claimed}
                        aria-label={daily.claimed ? '中正已品评' : '品中正'}
                        onClick={onClaimDaily}
                    >
                        {daily.claimed ? '中正已品评' : '品中正'}
                    </button>
                </div>

                <div className="gacha-supply__shelf">
                    <div className="gacha-shelf-head">
                        <h4>乡里传闻</h4>
                        <p className="gacha-timer">下次刷新 {formatDuration(shelf.refreshIn)}</p>
                    </div>

                    {shelf.offers.length === 0 ? (
                        <p className="gacha-empty">正在打听乡里传闻……</p>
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
