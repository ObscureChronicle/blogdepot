import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TEN_PULL_SIZE } from '../../data/gacha-config';
import { buildPool, collectionProgress, drawCards, exchangeCard } from '../../utils/gacha-logic';
import { clearSave, emptySave, exportSave, importSave, loadSave, saveSave } from '../../utils/gacha-storage';
import type { DrawOutcome, GachaCard, GachaSave } from '../../utils/gacha-types';
import BinderView from './BinderView';
import CardDetail from './CardDetail';
import DrawView from './DrawView';
import ExchangeView from './ExchangeView';

type View = 'draw' | 'binder' | 'exchange' | 'save';

const TABS: Array<{ value: View; label: string }> = [
    { value: 'draw', label: '抽卡' },
    { value: 'binder', label: '图鉴' },
    { value: 'exchange', label: '兑换' },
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
    const [toast, setToast] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setSave(loadSave());
        setSaveReady(true);
    }, []);

    useEffect(() => {
        if (saveReady) saveSave(save);
    }, [save, saveReady]);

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

    const pool = useMemo(() => (cards ? buildPool(cards) : null), [cards]);
    const closeDetail = useCallback(() => setSelected(null), []);

    const handleDraw = (count: number) => {
        if (!pool) return;
        const result = drawCards(pool, save, count);
        setSave(result.save);
        setOutcomes(result.outcomes);
        setDrawNonce((value) => value + 1);
        setView('draw');
    };

    const handleExchange = (card: GachaCard) => {
        const result = exchangeCard(save, card);
        if (!result.ok) {
            setToast(result.reason === 'owned' ? '已经拥有这张卡' : '玉璧不足');
            return;
        }
        setSave(result.save);
        setToast(`已兑换「${card.name}」`);
    };

    const handleReset = () => {
        if (!window.confirm('确定要清空抽卡存档吗？收藏、玉璧和抽卡次数都会重置。')) return;
        clearSave();
        setSave(emptySave());
        setOutcomes(null);
        setToast('存档已清空');
    };

    const handleExport = () => {
        const blob = new Blob([exportSave(save)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = 'hohan-gacha-save.json';
        anchor.click();
        URL.revokeObjectURL(url);
    };

    const handleImport = async (file: File | undefined) => {
        if (!file) return;
        try {
            const imported = importSave(await file.text());
            setSave(imported);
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

    return (
        <div className="gacha-root">
            <header className="gacha-header">
                <div>
                    <p className="gacha-kicker">后汉稽异录</p>
                    <h1>人物抽卡</h1>
                    <p>以站内人物与兵种词条为卡池，收集五维、特性与形态。</p>
                </div>
                <div className="gacha-header__stats">
                    <span>卡池 {cards.length}</span>
                    <span>已收集 {ownedCount}</span>
                    <span>玉璧 {save.jade}</span>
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

            {view === 'draw' && <DrawView cards={cards} save={save} outcomes={outcomes} drawNonce={drawNonce} onDraw={handleDraw} onSelect={setSelected} />}
            {view === 'binder' && <BinderView cards={cards} save={save} onSelect={setSelected} />}
            {view === 'exchange' && <ExchangeView cards={cards} save={save} onExchange={handleExchange} onSelect={setSelected} />}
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
                            <dt>十连保底</dt>
                            <dd>第 {TEN_PULL_SIZE} 张 SR+</dd>
                        </div>
                    </dl>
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

            {selected && <CardDetail card={selected} onClose={closeDetail} />}
            {toast && (
                <p className="gacha-toast" role="status" aria-live="polite">
                    {toast}
                </p>
            )}
        </div>
    );
}
