import { useRef } from 'react';
import { PACK_ORDER, PACK_TYPES, RARITY_LABELS } from '../../data/gacha-config';
import { expToNextLevel } from '../../utils/gacha-level';
import { collectionProgress, pityLeft } from '../../utils/gacha-logic';
import { exportSave } from '../../utils/gacha-storage';
import { trophyCount } from '../../utils/gacha-trophies';
import type { GachaCard, GachaSave } from '../../utils/gacha-types';

export interface SaveViewProps {
    cards: GachaCard[];
    save: GachaSave;
    onImport: (file: File) => void;
    onReset: () => void;
}

function downloadSave(save: GachaSave) {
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
}

export default function SaveView({ cards, save, onImport, onReset }: SaveViewProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const ownedCount = collectionProgress(cards, save).owned;
    // 心腹只统计卡池里仍持有的人，旧存档遗留的卡号不计入
    const favoriteCount = cards.filter((card) => (save.owned[card.id] ?? 0) > 0 && save.favorites.includes(card.id)).length;
    const packTotal = PACK_ORDER.reduce((sum, key) => sum + (save.packs[key] ?? 0), 0);
    const pity = pityLeft(save.pity);

    return (
        <section className="gacha-view">
            <div className="gacha-draw-head">
                <div>
                    <h2>存档</h2>
                    <p>存档保存在当前浏览器；换设备时用导出/导入迁移。</p>
                </div>
            </div>
            <dl className="gacha-save-stats">
                <div>
                    <dt>霸府等级</dt>
                    <dd>
                        {save.level.lv} 级（{save.level.exp} / {expToNextLevel(save.level.lv)}）
                    </dd>
                </div>
                <div>
                    <dt>清议次数</dt>
                    <dd>{save.chests}</dd>
                </div>
                <div>
                    <dt>收集</dt>
                    <dd>{ownedCount} 张</dd>
                </div>
                <div>
                    <dt>玉璧</dt>
                    <dd>{save.jade}</dd>
                </div>
                <div>
                    <dt>招纳次数</dt>
                    <dd>{save.draws}</dd>
                </div>
                <div>
                    <dt>求贤令</dt>
                    <dd>{packTotal} 个</dd>
                </div>
                <div>
                    <dt>心腹</dt>
                    <dd>{favoriteCount} 张</dd>
                </div>
                <div>
                    <dt>里程碑</dt>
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
                保底：{RARITY_LABELS.SR}或以上再 {pity.sr} 抽 · {RARITY_LABELS.SSR}或以上再 {pity.ssr} 抽 · {RARITY_LABELS.UR}再 {pity.ur} 抽
            </p>
            <div className="gacha-draw-actions">
                <button type="button" className="gacha-button" onClick={() => downloadSave(save)}>
                    导出存档
                </button>
                <button type="button" className="gacha-button" onClick={() => fileInputRef.current?.click()}>
                    导入存档
                </button>
                <button type="button" className="gacha-button gacha-button--danger" onClick={onReset}>
                    清空存档
                </button>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    hidden
                    onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) onImport(file);
                        event.target.value = '';
                    }}
                />
            </div>
        </section>
    );
}
