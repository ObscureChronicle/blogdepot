import {
    CHEST_TABLE,
    DRAW_ODDS,
    EXP_BY_RARITY,
    GOLD_PACK_MILESTONE,
    LEVEL_EXP_FACTOR,
    PACK_ORDER,
    PACK_TYPES,
    PITY,
    RARITY_LABELS
} from '../../data/gacha-config';
import { TROPHY_EXP_BY_GRADE, TROPHY_GRADE_LABELS } from '../../data/gacha-trophies';
import { expToNextLevel } from '../../utils/gacha-level';
import { formatOdds } from '../../utils/gacha-logic';
import type { TrophyGrade } from '../../utils/gacha-types';
import GachaModal from './GachaModal';

export interface HelpDialogProps {
    onClose: () => void;
}

const TROPHY_GRADES: TrophyGrade[] = [0, 1, 2, 3, 4];

export default function HelpDialog({ onClose }: HelpDialogProps) {
    return (
        <GachaModal label="概率与规则" className="gacha-help" onClose={onClose}>
            <div className="gacha-modal__head">
                <h2 className="gacha-modal__title">概率与规则</h2>
                <button type="button" className="gacha-icon-button" aria-label="关闭" onClick={onClose} autoFocus>
                    ×
                </button>
            </div>

            <section className="gacha-help__section">
                <h3>基础概率</h3>
                <p>{formatOdds(DRAW_ODDS)}</p>
                <p>等级不改变抽卡概率。</p>
            </section>

            <section className="gacha-help__section">
                <h3>求贤令概率</h3>
                <ul>
                    {PACK_ORDER.map((key) => {
                        const pack = PACK_TYPES[key];
                        return (
                            <li key={key}>
                                <strong>{pack.label}</strong>（{pack.size} 张）：{formatOdds(pack.odds)}
                            </li>
                        );
                    })}
                </ul>
            </section>

            <section className="gacha-help__section">
                <h3>保底</h3>
                <p>
                    {RARITY_LABELS.SR} {PITY.sr} 抽、{RARITY_LABELS.SSR} {PITY.ssr} 抽、{RARITY_LABELS.UR} 首张 {PITY.urFirst} 抽，之后 {PITY.ur}{' '}
                    抽。保底跨求贤令累计；当前求贤令不含对应稀有度时等待下一个能兑现的求贤令，不降档兑现。
                </p>
            </section>

            <section className="gacha-help__section">
                <h3>经验与升级</h3>
                <p>
                    开包按卡面稀有度获得经验：{RARITY_LABELS.N} {EXP_BY_RARITY.N} / {RARITY_LABELS.R} {EXP_BY_RARITY.R} / {RARITY_LABELS.SR} {EXP_BY_RARITY.SR}{' '}
                    / {RARITY_LABELS.SSR} {EXP_BY_RARITY.SSR} / {RARITY_LABELS.UR} {EXP_BY_RARITY.UR}，重复卡同样计算。 升到下一级所需经验为「当前等级 ×{' '}
                    {LEVEL_EXP_FACTOR}」（1 级 {expToNextLevel(1)} 点、2 级 {expToNextLevel(2)} 点，依次递增），升级获得 1 个清议，每 {GOLD_PACK_MILESTONE}{' '}
                    级额外获得 1 个逸群。直接兑换指定卡不给经验。
                </p>
            </section>

            <section className="gacha-help__section">
                <h3>清议</h3>
                <p>{CHEST_TABLE.map((row) => `${PACK_TYPES[row.pack].label} ${row.weight}%`).join(' / ')}</p>
            </section>

            <section className="gacha-help__section">
                <h3>里程经验</h3>
                <p>{TROPHY_GRADES.map((grade) => `${TROPHY_GRADE_LABELS[grade]} ${TROPHY_EXP_BY_GRADE[grade]}`).join(' / ')}</p>
                <p>达成里程碑时结算经验，可能继续触发升级。</p>
            </section>
        </GachaModal>
    );
}
