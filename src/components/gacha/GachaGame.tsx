import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GACHA_SAVE_KEY, LEVEL_EXP, PACK_ORDER, PACK_TYPES, RARITY_LABELS, SHELF_INTERVAL } from '../../data/gacha-config';
import { buyTenPull, claimBaseSupply, claimDaily, claimShelfOffer, ensureShelf } from '../../utils/gacha-economy';
import { openAllChests, openChest } from '../../utils/gacha-level';
import { buildPool, collectionProgress, exchangeCard, openPack, pityLeft, toggleFavorite } from '../../utils/gacha-logic';
import { clearSave, emptySave, exportSave, importSave, loadSave, saveSave } from '../../utils/gacha-storage';
import { settleTrophies, trophyCount } from '../../utils/gacha-trophies';
import type { DrawOutcome, GachaCard, GachaSave, PackKey, TrophyGain } from '../../utils/gacha-types';
import BinderView from './BinderView';
import CardDetail from './CardDetail';
import DrawView from './DrawView';
import ExchangeView from './ExchangeView';
import HelpDialog from './HelpDialog';
import LevelUpDialog from './LevelUpDialog';
import StatsView from './StatsView';
import SupplyView from './SupplyView';
import TrophyNotice from './TrophyNotice';
import TrophyView from './TrophyView';

type View = 'draw' | 'binder' | 'trophy' | 'stats' | 'exchange' | 'supply' | 'save';

interface LevelUpInfo {
    before: number;
    after: number;
    chests: number;
    gold: number;
}

interface TrophyNoticeInfo {
    gains: TrophyGain[];
    exp: number;
}

const TABS: Array<{ value: View; label: string }> = [
    { value: 'draw', label: '抽卡' },
    { value: 'binder', label: '图鉴' },
    { value: 'trophy', label: '奖杯' },
    { value: 'stats', label: '记录' },
    { value: 'exchange', label: '兑换' },
    { value: 'supply', label: '补给' },
    { value: 'save', label: '存档' }
];

export default function GachaGame() {
    const [cards, setCards] = useState<GachaCard[] | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [save, setSave] = useState<GachaSave>(emptySave);
    const [saveReady, setSaveReady] = useState(false);
    const [view, setView] = useState<View>('draw');
    const [outcomes, setOutcomes] = useState<DrawOutcome[] | null>(null);
    const [drawNonce, setDrawNonce] = useState(0);
    const [selected, setSelected] = useState<GachaCard | null>(null);
    const [levelUp, setLevelUp] = useState<LevelUpInfo | null>(null);
    const [pendingLevelUp, setPendingLevelUp] = useState<LevelUpInfo | null>(null);
    const [trophyNotice, setTrophyNotice] = useState<TrophyNoticeInfo | null>(null);
    const [helpOpen, setHelpOpen] = useState(false);
    const [toast, setToast] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const skipNextWrite = useRef(false);

    useEffect(() => {
        setSave(loadSave());
        setSaveReady(true);
    }, []);

    useEffect(() => {
        if (!saveReady) return;
        if (skipNextWrite.current) {
            skipNextWrite.current = false;
            return;
        }
        saveSave(save);
    }, [save, saveReady]);

    // 同一浏览器开着多个抽卡页时，另一个标签页写入存档后在这里同步，避免后写入的一方覆盖对方的进度。
    // 同步来的存档不再回写：两边序列化顺序可能不同，回写会触发对方的 storage 事件来回弹跳。
    useEffect(() => {
        const onStorage = (event: StorageEvent) => {
            // key 为 null 表示另一个标签页调用了 localStorage.clear()
            if (event.key !== null && event.key !== GACHA_SAVE_KEY) return;
            skipNextWrite.current = true;
            setSave(ensureShelf(loadSave(), Date.now()));
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    useEffect(() => {
        let cancelled = false;
        fetch('/gacha/cards.json')
            .then((response) => {
                if (!response.ok) throw new Error(`卡池加载失败：HTTP ${response.status}`);
                return response.json() as Promise<{ cards: GachaCard[] }>;
            })
            .then((data) => {
                if (!cancelled) setCards(data.cards);
            })
            .catch((error: unknown) => {
                if (!cancelled) setLoadError(error instanceof Error ? error.message : '卡池加载失败');
            });
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (!toast) return;
        const timer = window.setTimeout(() => setToast(null), 2400);
        return () => window.clearTimeout(timer);
    }, [toast]);

    useEffect(() => {
        if (!trophyNotice) return;
        const timer = window.setTimeout(() => setTrophyNotice(null), 4800);
        return () => window.clearTimeout(timer);
    }, [trophyNotice]);

    // 货架只在时段边界刷新：定时到下一个边界，而不是靠每秒时钟比对时段；
    // 后台标签页的定时器会被节流，切回页面时再补一次
    useEffect(() => {
        if (!saveReady) return;
        let timer = 0;
        const refresh = () => {
            const current = Date.now();
            setSave((previous) => ensureShelf(previous, current));
            window.clearTimeout(timer);
            timer = window.setTimeout(refresh, SHELF_INTERVAL - (current % SHELF_INTERVAL) + 50);
        };
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') refresh();
        };
        refresh();
        document.addEventListener('visibilitychange', onVisibilityChange);
        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [saveReady]);

    const pool = useMemo(() => (cards ? buildPool(cards) : null), [cards]);
    const closeDetail = useCallback(() => setSelected(null), []);

    /** 统一结算奖杯与奖杯经验；升级弹窗按操作前后的存档差计算 */
    const commitSave = (next: GachaSave, previous: GachaSave, options: { deferLevelUp?: boolean } = {}) => {
        if (!cards) {
            setSave(next);
            return null;
        }
        const settled = settleTrophies(cards, next);
        setSave(settled.save);
        if (settled.gains.length > 0) setTrophyNotice({ gains: settled.gains, exp: settled.expGained });
        if (settled.save.level.lv > previous.level.lv) {
            const info = {
                before: previous.level.lv,
                after: settled.save.level.lv,
                chests: settled.save.chests - previous.chests,
                gold: (settled.save.packs['gold:1'] ?? 0) - (previous.packs['gold:1'] ?? 0)
            };
            if (options.deferLevelUp) setPendingLevelUp(info);
            else setLevelUp(info);
        }
        return settled;
    };

    const handleOpenPack = (packKey: PackKey) => {
        if (!pool) return;
        const result = openPack(pool, save, packKey, Date.now());
        if (!result) {
            setToast('包裹不足');
            return;
        }
        commitSave(result.save, save, { deferLevelUp: result.outcomes.length > 1 });
        setOutcomes(result.outcomes);
        setDrawNonce((value) => value + 1);
        setView('draw');
    };

    const handleOpenChest = () => {
        const result = openChest(save);
        if (!result) {
            setToast('没有可开启的宝箱');
            return;
        }
        commitSave(result.save, save);
        setToast(`宝箱开出「${PACK_TYPES[result.pack].label}」`);
    };

    const handleOpenAllChests = () => {
        const result = openAllChests(save);
        if (result.count <= 0) {
            setToast('没有可开启的宝箱');
            return;
        }
        commitSave(result.save, save);
        const summary = Object.entries(result.gained)
            .map(([key, count]) => `${PACK_TYPES[key as PackKey].label}×${count}`)
            .join('、');
        setToast(`开启 ${result.count} 个宝箱：${summary}`);
    };

    const handleExchange = (card: GachaCard) => {
        const result = exchangeCard(save, card);
        if (!result.ok) {
            setToast(result.reason === 'owned' ? '已经拥有这张卡' : '玉璧不足');
            return;
        }
        commitSave(result.save, save);
        setToast(`已兑换「${card.name}」`);
    };

    const handleToggleFavorite = (card: GachaCard) => {
        const next = toggleFavorite(save, card.id);
        if (next === save) return;
        commitSave(next, save);
    };

    const handleBuyTen = () => {
        const result = buyTenPull(save);
        if (!result.ok) {
            setToast('玉璧不足');
            return;
        }
        commitSave(result.save, save);
        setToast('已购买随机十连包');
    };

    const handleClaimBase = () => {
        const next = claimBaseSupply(save, Date.now());
        if (next === save) {
            setToast('暂无可领取的基础补给');
            return;
        }
        commitSave(next, save);
        setToast('已领取基础补给');
    };

    const handleClaimDaily = () => {
        const next = claimDaily(save, Date.now());
        if (next === save) {
            setToast('今日每日十连已领取');
            return;
        }
        commitSave(next, save);
        setToast('已领取每日十连包');
    };

    const handleClaimShelf = (index: number) => {
        const next = claimShelfOffer(save, index, Date.now());
        if (next === save) {
            setToast('该包裹已领取或货架已刷新');
            return;
        }
        commitSave(next, save);
        setToast('已领取货架包裹');
    };

    const handleReset = () => {
        if (!window.confirm('确定要清空抽卡存档吗？收藏、玉璧、包裹、等级、奖杯和记录都会重置。')) return;
        clearSave();
        setSave(ensureShelf(emptySave(), Date.now()));
        setOutcomes(null);
        setLevelUp(null);
        setPendingLevelUp(null);
        setTrophyNotice(null);
        setHelpOpen(false);
        setToast('存档已清空');
    };

    const handleExport = () => {
        const blob = new Blob([exportSave(save)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = 'hohan-gacha-save.json';
        document.body.append(anchor);
        anchor.click();
        anchor.remove();
        // 同步释放会让部分浏览器在下载开始前就失去 URL，延后到下一轮事件循环
        window.setTimeout(() => URL.revokeObjectURL(url), 0);
    };

    const handleImport = async (file: File | undefined) => {
        if (!file) return;
        try {
            const imported = ensureShelf(importSave(await file.text()), Date.now());
            commitSave(imported, imported);
            setOutcomes(null);
            setToast('存档已导入');
        } catch {
            setToast('存档格式不正确');
        }
    };

    if (loadError) {
        return (
            <div className="gacha-root">
                <div className="gacha-view">
                    <p className="gacha-error">{loadError}</p>
                </div>
            </div>
        );
    }

    if (!cards) {
        return (
            <div className="gacha-root">
                <div className="gacha-view">
                    <p className="gacha-empty">正在载入卡池…</p>
                </div>
            </div>
        );
    }

    const ownedCount = collectionProgress(cards, save).owned;
    const packTotal = PACK_ORDER.reduce((sum, key) => sum + (save.packs[key] ?? 0), 0);
    const pity = pityLeft(save.pity);

    return (
        <div className="gacha-root">
            <header className="gacha-header">
                <div>
                    <p className="gacha-kicker">后汉稽异录</p>
                    <h1>人物抽卡</h1>
                    <p>以站内人物与兵种词条为卡池，收集五维、特性与形态。</p>
                </div>
                <div className="gacha-header__stats">
                    <span>Lv.{save.level.lv}</span>
                    <span>卡池 {cards.length}</span>
                    <span>已收集 {ownedCount}</span>
                    <span>玉璧 {save.jade}</span>
                    <span>包裹 {packTotal}</span>
                    <span>宝箱 {save.chests}</span>
                    <span>奖杯 {trophyCount(save)}</span>
                </div>
            </header>

            <nav className="gacha-tabs" aria-label="抽卡页面导航">
                {TABS.map((tab) => (
                    <button
                        type="button"
                        className="gacha-tab"
                        aria-current={view === tab.value ? 'page' : undefined}
                        onClick={() => setView(tab.value)}
                        key={tab.value}
                    >
                        {tab.label}
                    </button>
                ))}
            </nav>

            {view === 'draw' && (
                <DrawView
                    cards={cards}
                    save={save}
                    outcomes={outcomes}
                    drawNonce={drawNonce}
                    onOpenPack={handleOpenPack}
                    onOpenChest={handleOpenChest}
                    onOpenAllChests={handleOpenAllChests}
                    onOpenHelp={() => setHelpOpen(true)}
                    onRevealComplete={() => {
                        if (!pendingLevelUp) return;
                        setLevelUp(pendingLevelUp);
                        setPendingLevelUp(null);
                    }}
                    onSelect={setSelected}
                />
            )}
            {view === 'binder' && <BinderView cards={cards} save={save} onSelect={setSelected} onToggleFavorite={handleToggleFavorite} />}
            {view === 'trophy' && <TrophyView cards={cards} save={save} />}
            {view === 'stats' && <StatsView cards={cards} save={save} />}
            {view === 'exchange' && <ExchangeView cards={cards} save={save} onExchange={handleExchange} onBuyTen={handleBuyTen} onSelect={setSelected} />}
            {view === 'supply' && (
                <SupplyView
                    save={save}
                    onClaimBase={handleClaimBase}
                    onClaimDaily={handleClaimDaily}
                    onClaimShelf={handleClaimShelf}
                />
            )}
            {view === 'save' && (
                <section className="gacha-view">
                    <div className="gacha-draw-head">
                        <div>
                            <h2>存档</h2>
                            <p>存档保存在当前浏览器；换设备时用导出/导入迁移。</p>
                        </div>
                    </div>
                    <dl className="gacha-save-stats">
                        <div>
                            <dt>等级</dt>
                            <dd>
                                Lv.{save.level.lv}（{save.level.exp} / {LEVEL_EXP}）
                            </dd>
                        </div>
                        <div>
                            <dt>升级宝箱</dt>
                            <dd>{save.chests} 个</dd>
                        </div>
                        <div>
                            <dt>收藏</dt>
                            <dd>{ownedCount} 张</dd>
                        </div>
                        <div>
                            <dt>玉璧</dt>
                            <dd>{save.jade}</dd>
                        </div>
                        <div>
                            <dt>抽卡次数</dt>
                            <dd>{save.draws}</dd>
                        </div>
                        <div>
                            <dt>包裹</dt>
                            <dd>{packTotal} 个</dd>
                        </div>
                        <div>
                            <dt>最爱</dt>
                            <dd>{save.favorites.length} 张</dd>
                        </div>
                        <div>
                            <dt>奖杯</dt>
                            <dd>{trophyCount(save)} 个</dd>
                        </div>
                    </dl>
                    <ul className="gacha-save-packs">
                        {PACK_ORDER.map((key) => (
                            <li key={key}>
                                <span>{PACK_TYPES[key].label}</span>
                                <strong>{save.packs[key] ?? 0}</strong>
                            </li>
                        ))}
                    </ul>
                    <p className="gacha-pity-line">
                        保底：{RARITY_LABELS.SR}+ 再 {pity.sr} 抽 · {RARITY_LABELS.SSR}+ 再 {pity.ssr} 抽 · {RARITY_LABELS.UR} 再 {pity.ur} 抽
                    </p>
                    <div className="gacha-draw-actions">
                        <button type="button" className="gacha-button" onClick={handleExport}>
                            导出存档
                        </button>
                        <button type="button" className="gacha-button" onClick={() => fileInputRef.current?.click()}>
                            导入存档
                        </button>
                        <button type="button" className="gacha-button gacha-button--danger" onClick={handleReset}>
                            清空存档
                        </button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="application/json,.json"
                            hidden
                            onChange={(event) => {
                                void handleImport(event.target.files?.[0]);
                                event.target.value = '';
                            }}
                        />
                    </div>
                </section>
            )}

            {selected && (
                <CardDetail
                    card={selected}
                    favorite={save.favorites.includes(selected.id)}
                    onToggleFavorite={(save.owned[selected.id] ?? 0) > 0 ? handleToggleFavorite : undefined}
                    onClose={closeDetail}
                />
            )}
            {levelUp && (
                <LevelUpDialog before={levelUp.before} after={levelUp.after} chests={levelUp.chests} gold={levelUp.gold} onClose={() => setLevelUp(null)} />
            )}
            {trophyNotice && <TrophyNotice gains={trophyNotice.gains} exp={trophyNotice.exp} onClose={() => setTrophyNotice(null)} />}
            {helpOpen && <HelpDialog onClose={() => setHelpOpen(false)} />}
            {toast && (
                <p className="gacha-toast" role="status" aria-live="polite">
                    {toast}
                </p>
            )}
        </div>
    );
}
