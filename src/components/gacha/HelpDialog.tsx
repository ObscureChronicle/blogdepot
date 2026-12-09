import { useEffect } from 'react';
import { CHEST_TABLE, DRAW_ODDS, EXP_BY_RARITY, GOLD_PACK_MILESTONE, LEVEL_EXP, PACK_ORDER, PACK_TYPES, PITY, RARITY_LABELS } from '../../data/gacha-config';
import { TROPHY_EXP_BY_GRADE, TROPHY_GRADE_LABELS } from '../../data/gacha-trophies';
import { RARITY_ORDER, type Rarity, type TrophyGrade } from '../../utils/gacha-types';

export interface HelpDialogProps {
    onClose: () => void;
}

const TROPHY_GRADES: TrophyGrade[] = [0, 1, 2, 3, 4];

function oddsText(odds: Partial<Record<Rarity, number>>): string {
    return RARITY_ORDER.filter((rarity) => (odds[rarity] ?? 0) > 0)
        .map((rarity) => `${RARITY_LABELS[rarity]} ${odds[rarity]}%`)
        .join(' / ');
}

export default function HelpDialog({ onClose }: HelpDialogProps) {
    useEffect(() => {
        const handleKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [onClose]);

    return (
        <div className="gacha-modal" role="presentation" onClick={onClose}>
            <div className="gacha-modal__panel gacha-help" role="dialog" aria-modal="true" aria-label="概率与规则" onClick={(event) => event.stopPropagation()}>
                <div className="gacha-modal__head">
                    <h2 className="gacha-modal__title">概率与规则</h2>
                    <button type="button" className="gacha-modal__close" aria-label="关闭" onClick={onClose}>
                        ×
                    </button>
                </div>

                <section className="gacha-help__section">
                    <h3>基础概率</h3>
                    <p>{oddsText(DRAW_ODDS)}</p>
                    <p>等级不改变抽卡概率。</p>
                </section>

                <section className="gacha-help__section">
                    <h3>包裹概率</h3>
                    <ul>
                        {PACK_ORDER.map((key) => {
                            const pack = PACK_TYPES[key];
                            return (
                                <li key={key}>
                                    <strong>{pack.label}</strong>（{pack.size} 张）：{oddsText(pack.odds)}
                                    {pack.tenFloor ? '；第 10 张若前 9 张没有才以上则补才以上' : ''}
                                </li>
                            );
                        })}
                    </ul>
                </section>

                <section className="gacha-help__section">
                    <h3>保底</h3>
                    <p>
                        {RARITY_LABELS.SR} {PITY.sr} 抽、{RARITY_LABELS.SSR} {PITY.ssr} 抽、{RARITY_LABELS.UR} 首张 {PITY.urFirst} 抽，之后 {PITY.ur} 抽。保底跨包裹累计；包裹没有对应档位时等待，不降档兑现。
                    </p>
                </section>

                <section className="gacha-help__section">
                    <h3>经验与升级</h3>
                    <p>
                        开包按卡面稀有度获得经验：{RARITY_LABELS.N} {EXP_BY_RARITY.N} / {RARITY_LABELS.R} {EXP_BY_RARITY.R} / {RARITY_LABELS.SR}{' '}
                        {EXP_BY_RARITY.SR} / {RARITY_LABELS.SSR} {EXP_BY_RARITY.SSR} / {RARITY_LABELS.UR} {EXP_BY_RARITY.UR}，重复卡同样计算。 每{' '}
                        {LEVEL_EXP} 点经验提升 1 级并获得 1 个升级宝箱，每 {GOLD_PACK_MILESTONE} 级额外获得 1 个黄金包。直接兑换指定卡不给经验。
                    </p>
                </section>

                <section className="gacha-help__section">
                    <h3>升级宝箱</h3>
                    <p>{CHEST_TABLE.map((row) => `${PACK_TYPES[row.pack].label} ${row.weight}%`).join(' / ')}</p>
                </section>

                <section className="gacha-help__section">
                    <h3>奖杯经验</h3>
                    <p>{TROPHY_GRADES.map((grade) => `${TROPHY_GRADE_LABELS[grade]} ${TROPHY_EXP_BY_GRADE[grade]}`).join(' / ')}</p>
                    <p>达成奖杯阶梯时结算经验，可能继续触发升级。</p>
                </section>
            </div>
        </div>
    );
}
