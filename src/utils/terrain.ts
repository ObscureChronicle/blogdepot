import type { Terrain } from '../data/terrain.ts';

export type SignedTone = 'pos' | 'neg' | 'zero';

export interface SignedCell {
    text: string;
    tone: SignedTone;
}

/** 带符号的数值：正数加 +，0 单独标记以便淡化显示。 */
export function formatSigned(value: number): SignedCell {
    if (value > 0) return { text: `+${value}`, tone: 'pos' };
    if (value < 0) return { text: String(value), tone: 'neg' };
    return { text: '0', tone: 'zero' };
}

/** 移动消耗：null 表示不可通行。 */
export function formatMoveCost(cost: number | null): string {
    return cost === null ? '×' : String(cost);
}

/**
 * 「备注」列的文字：地形标注（rate 附在对应标注后面）+ 地域特性的额外克度。
 * rate 只出现在「恢复伤兵」「造成兵力损伤」这类标注上；没有标注却有 rate 时单独列出。
 */
export function terrainNotes(terrain: Terrain): string[] {
    const notes: string[] = [];
    const rateText = terrain.rate === undefined ? '' : `每回合 ${Math.abs(terrain.rate)}%`;
    const remarks = terrain.remarks ?? [];

    remarks.forEach((remark, index) => {
        notes.push(index === 0 && rateText ? `${remark}（${rateText}）` : remark);
    });
    if (rateText && remarks.length === 0) {
        notes.push((terrain.rate ?? 0) > 0 ? `恢复伤兵（${rateText}）` : `兵力损伤（${rateText}）`);
    }

    for (const [region, value] of Object.entries(terrain.regionBonus ?? {})) {
        if (value) notes.push(`${region}特性 ${formatSigned(value).text}`);
    }
    return notes;
}
