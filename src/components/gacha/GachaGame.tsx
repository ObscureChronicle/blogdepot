import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GACHA_SAVE_KEY, PACK_ORDER, PACK_TYPES, SHELF_INTERVAL } from '../../data/gacha-config';
import { buyPack, claimBaseSupply, claimDaily, claimShelfOffer, ensureShelf, shelfState } from '../../utils/gacha-economy';
import { openAllChests, openChest } from '../../utils/gacha-level';
import { buildPool, collectionProgress, exchangeCard, openPack, toggleFavorite } from '../../utils/gacha-logic';
import { clearSave, emptySave, importSave, loadSave, saveSave } from '../../utils/gacha-storage';
import { settleTrophies, trophyCount } from '../../utils/gacha-trophies';
import type { DrawOutcome, GachaCard, GachaSave, PackKey, TrophyGain } from '../../utils/gacha-types';
import BinderView from './BinderView';
import CardDetail from './CardDetail';
import DrawView from './DrawView';
import ExchangeView from './ExchangeView';
import HelpDialog from './HelpDialog';
import LevelUpDialog from './LevelUpDialog';
import SaveView from './SaveView';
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
    { value: 'draw', label: '求贤' },
    { value: 'binder', label: '图鉴' },
    { value: 'trophy', label: '里程' },
    { value: 'stats', label: '记录' },
    { value: 'exchange', label: '兑换' },
    { value: 'supply', label: '清议' },
    { value: 'save', label: '存档' }
];

/** 从地址栏 hash 还原页签，方便直接分享与刷新后停在同一页 */
function initialView(): View {
    if (typeof window === 'undefined') return 'draw';
    const hash = window.location.hash.slice(1);
    return TABS.some((tab) => tab.value === hash) ? (hash as View) : 'draw';
}

export default function GachaGame() {
    const [cards, setCards] = useState<GachaCard[] | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [save, setSave] = useState<GachaSave>(emptySave);
    const [saveReady, setSaveReady] = useState(false);
    const [view, setView] = useState<View>(initialView);
    const [outcomes, setOutcomes] = useState<DrawOutcome[] | null>(null);
    const [drawNonce, setDrawNonce] = useState(0);
    const [revealing, setRevealing] = useState(false);
    const [selected, setSelected] = useState<GachaCard | null>(null);
    const [levelUp, setLevelUp] = useState<LevelUpInfo | null>(null);
    const [pendingLevelUp, setPendingLevelUp] = useState<LevelUpInfo | null>(null);
    const [trophyNotice, setTrophyNotice] = useState<TrophyNoticeInfo | null>(null);
    const [helpOpen, setHelpOpen] = useState(false);
    const [toast, setToast] = useState<string | null>(null);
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

    // 离开求贤页时翻牌动画随组件卸载而中断，这里兜底复位；
    // 若还有没弹的升级结算，先补上弹窗，避免一直挂着
    useEffect(() => {
        if (view === 'draw') return;
        setRevealing(false);
        if (!pendingLevelUp) return;
        setLevelUp(pendingLevelUp);
        setPendingLevelUp(null);
    }, [view, pendingLevelUp]);

    const changeView = (next: View) => {
        setView(next);
        window.history.replaceState(null, '', `#${next}`);
        window.scrollTo({ top: 0 });
    };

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
        if (!pool || revealing) return;
        const result = openPack(pool, save, packKey, Date.now());
        if (!result) {
            setToast('求贤令不足');
            return;
        }
        commitSave(result.save, save, { deferLevelUp: result.outcomes.length > 1 });
        setRevealing(true);
        setOutcomes(result.outcomes);
        setDrawNonce((value) => value + 1);
        setView('draw');
    };

    const handleOpenChest = () => {
        const result = openChest(save);
        if (!result) {
            setToast('没有可开启的清议次数');
            return;
        }
        commitSave(result.save, save);
        setToast(`清议开出「${PACK_TYPES[result.pack].label}」`);
    };

    const handleOpenAllChests = () => {
        const result = openAllChests(save);
        if (result.count <= 0) {
            setToast('没有可开启的清议次数');
            return;
        }
        commitSave(result.save, save);
        const summary = Object.entries(result.gained)
            .map(([key, count]) => `${PACK_TYPES[key as PackKey].label}×${count}`)
            .join('、');
        setToast(`开启 ${result.count} 次清议：${summary}`);
    };

    const handleExchange = (card: GachaCard) => {
        const result = exchangeCard(save, card);
        if (!result.ok) {
            setToast(result.reason === 'owned' ? '已经收集过' : '玉璧不足');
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

    const handleBuyPack = () => {
        const result = buyPack(save);
        if (!result.ok) {
            setToast('玉璧不足');
            return;
        }
        commitSave(result.save, save);
        setToast('已购得中品');
    };

    const handleClaimBase = () => {
        const next = claimBaseSupply(save, Date.now());
        if (next === save) {
            setToast('暂无可举孝廉');
            return;
        }
        commitSave(next, save);
        setToast('已举孝廉');
    };

    const handleClaimDaily = () => {
        const next = claimDaily(save, Date.now());
        if (next === save) {
            setToast('今日已领取品中正');
            return;
        }
        commitSave(next, save);
        setToast('已领取品中正');
    };

    const handleClaimShelf = (index: number) => {
        const now = Date.now();
        if (shelfState(save, now).claimed[index]) {
            setToast('这个乡里传闻已经领过了');
            return;
        }
        const next = claimShelfOffer(save, index, now);
        if (next === save) {
            setToast('乡里传闻已刷新，请重新领取');
            return;
        }
        commitSave(next, save);
        setToast('已领取乡里传闻');
    };

    const handleReset = () => {
        if (!window.confirm('确定要清空求贤存档吗？收集、玉璧、求贤令、霸府等级、里程和记录都会重置。')) return;
        clearSave();
        setSave(ensureShelf(emptySave(), Date.now()));
        setOutcomes(null);
        setRevealing(false);
        setLevelUp(null);
        setPendingLevelUp(null);
        setTrophyNotice(null);
        setHelpOpen(false);
        setToast('存档已清空');
    };

    const handleImport = async (file: File) => {
        try {
            const imported = ensureShelf(importSave(await file.text()), Date.now());
            // 导入会整份覆盖当前进度，先把存档摘要摆出来让玩家确认
            const summary = [
                `霸府等级 ${imported.level.lv}`,
                `收集 ${cards ? collectionProgress(cards, imported).owned : Object.keys(imported.owned).length} 张`,
                `玉璧 ${imported.jade}`,
                `求贤令 ${PACK_ORDER.reduce((sum, key) => sum + (imported.packs[key] ?? 0), 0)} 个`,
                `招纳 ${imported.draws} 次`,
                `里程碑 ${trophyCount(imported)} 个`
            ].join('、');
            if (!window.confirm(`导入存档将覆盖当前进度（${summary}）。确定导入吗？`)) return;
            commitSave(imported, imported);
            setOutcomes(null);
            setRevealing(false);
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
                    <p className="gacha-empty">正在草拟求贤令……</p>
                </div>
            </div>
        );
    }

    const ownedCount = collectionProgress(cards, save).owned;
    const packTotal = PACK_ORDER.reduce((sum, key) => sum + (save.packs[key] ?? 0), 0);

    return (
        <div className="gacha-root">
            <header className="gacha-header">
                <div>
                    <p className="gacha-kicker">后汉稽异录</p>
                    <h1>求贤令</h1>
                    <p>以站内人物与兵种词条为卡池，收集五维、特性与形态。</p>
                </div>
                <div className="gacha-header__stats">
                    <span>霸府等级 {save.level.lv}</span>
                    <span>卡池 {cards.length}</span>
                    <span>已收集 {ownedCount}</span>
                    <span>玉璧 {save.jade}</span>
                    <span>求贤令 {packTotal}</span>
                    <span>清议次数 {save.chests}</span>
                    <span>里程碑 {trophyCount(save)}</span>
                </div>
            </header>

            <nav className="gacha-tabs" aria-label="求贤页面导航">
                {TABS.map((tab) => (
                    <button
                        type="button"
                        className="gacha-tab"
                        aria-current={view === tab.value ? 'page' : undefined}
                        onClick={() => changeView(tab.value)}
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
                    busy={revealing}
                    onOpenPack={handleOpenPack}
                    onOpenHelp={() => setHelpOpen(true)}
                    onRevealComplete={() => {
                        setRevealing(false);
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
            {view === 'exchange' && <ExchangeView cards={cards} save={save} onExchange={handleExchange} onBuyPack={handleBuyPack} onSelect={setSelected} />}
            {view === 'supply' && (
                <SupplyView
                    save={save}
                    onClaimBase={handleClaimBase}
                    onClaimDaily={handleClaimDaily}
                    onClaimShelf={handleClaimShelf}
                    onOpenChest={handleOpenChest}
                    onOpenAllChests={handleOpenAllChests}
                />
            )}
            {view === 'save' && <SaveView cards={cards} save={save} onImport={(file) => void handleImport(file)} onReset={handleReset} />}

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
