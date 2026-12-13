import {
    BASE_GIFT_CAP,
    BASE_GIFT_INTERVAL,
    BASE_RARITY_RULES,
    CHEST_TABLE,
    DRAW_ODDS,
    DUPLICATE_JADE,
    EXCHANGE_PRICE,
    EXP_BY_RARITY,
    GOLD_PACK_MILESTONE,
    LEVEL_EXP_FACTOR,
    PACK_ORDER,
    PACK_TYPES,
    PITY,
    RARITY_LABELS,
    SHELF_INTERVAL,
    SHELF_OFFERS,
    SHOP_PACK_PRICE,
    TRAIT_SCORE_BY_LEVEL,
    TRAIT_SCORE_DEFAULT,
    TRAIT_SCORE_ENHANCED
} from '../../data/gacha-config';
import { TROPHY_EXP_BY_GRADE, TROPHY_GRADE_LABELS } from '../../data/gacha-trophies';
import { expToNextLevel } from '../../utils/gacha-level';
import { formatOdds } from '../../utils/gacha-logic';
import { RARITY_ORDER, type TrophyGrade } from '../../utils/gacha-types';
import GachaModal from './GachaModal';

export interface HelpDialogProps {
    onClose: () => void;
}

const TROPHY_GRADES: TrophyGrade[] = [0, 1, 2, 3, 4];

export default function HelpDialog({ onClose }: HelpDialogProps) {
    return (
        <GachaModal label="规则说明" className="gacha-help" onClose={onClose}>
            <div className="gacha-modal__head">
                <h2 className="gacha-modal__title">规则说明</h2>
                <button type="button" className="gacha-icon-button" aria-label="关闭" onClick={onClose} autoFocus>
                    ×
                </button>
            </div>

            <section className="gacha-help__section">
                <h3>基础概率</h3>
                <p>{formatOdds(DRAW_ODDS)}</p>
                <p>等级不影响招纳概率。</p>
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
                <h3>定档规则</h3>
                <p>人物按「胆识 + 冷静」与「特质分」定档，从上往下取第一个满足的档位：</p>
                <ul>
                    {BASE_RARITY_RULES.map((rule) => (
                        <li key={rule.rarity}>
                            <strong>{RARITY_LABELS[rule.rarity]}</strong>：
                            {rule.conditions.map((condition) => `胆识 + 冷静 ≥ ${condition.secondary} 且特质分 ≥ ${condition.traits}`).join('；或 ')}
                        </li>
                    ))}
                    <li>其余为{RARITY_LABELS.R}</li>
                </ul>
                <p>
                    特质分按特性等级累加：顶级 {TRAIT_SCORE_BY_LEVEL[1]} 分、专属 {TRAIT_SCORE_BY_LEVEL[2]} 分、负面 {TRAIT_SCORE_BY_LEVEL[3]} 分，普通特性{' '}
                    {TRAIT_SCORE_DEFAULT} 分；带 * 的强化特性按专属记 {TRAIT_SCORE_ENHANCED} 分。卡面上的特性沿用词条等级配色：顶级发光、专属与负面染色，强化特性用专属配色。
                </p>
                <p>
                    多形态人物各形态分别定档，只有四维之和（统御、武勇、智略、魅力）最高的形态可以算作{RARITY_LABELS.UR}，其余形态若算成{RARITY_LABELS.UR}
                    则降到{RARITY_LABELS.SSR}，其他档位不变。兵种固定为{RARITY_LABELS.N}，无属性的背景人物固定为{RARITY_LABELS.R}。
                </p>
            </section>

            <section className="gacha-help__section">
                <h3>保底规则</h3>
                <p>
                    {RARITY_LABELS.SR} {PITY.sr} 抽、{RARITY_LABELS.SSR} {PITY.ssr} 抽、{RARITY_LABELS.UR} 首张 {PITY.urFirst} 抽，之后 {PITY.ur}{' '}
                    抽。保底跨求贤令累计；当前求贤令不含对应稀有度时等待下一个能兑现的求贤令，不降档兑现。
                </p>
            </section>

            <section className="gacha-help__section">
                <h3>经验与升级</h3>
                <p>
                    招纳按卡面稀有度获得经验：{RARITY_LABELS.N} {EXP_BY_RARITY.N} / {RARITY_LABELS.R} {EXP_BY_RARITY.R} / {RARITY_LABELS.SR} {EXP_BY_RARITY.SR}{' '}
                    / {RARITY_LABELS.SSR} {EXP_BY_RARITY.SSR} / {RARITY_LABELS.UR} {EXP_BY_RARITY.UR}，重复招纳同样计算。升到下一级所需经验为「当前等级 ×{' '}
                    {LEVEL_EXP_FACTOR}」（1 级 {expToNextLevel(1)} 点、2 级 {expToNextLevel(2)} 点，依次递增），升级使清议次数 +1，每 {GOLD_PACK_MILESTONE}{' '}
                    级额外获得 1 个逸群。直接兑换指定人才不给经验。
                </p>
            </section>

            <section className="gacha-help__section">
                <h3>清议掉落</h3>
                <p>{CHEST_TABLE.map((row) => `${PACK_TYPES[row.pack].label} ${row.weight}%`).join(' / ')}</p>
            </section>

            <section className="gacha-help__section">
                <h3>求贤令来源</h3>
                <ul>
                    <li>
                        举孝廉：每 {Math.round(BASE_GIFT_INTERVAL / 60000)} 分钟 1 个下品，最多存 {BASE_GIFT_CAP} 个；新存档额外赠送 10 个下品。
                    </li>
                    <li>品中正：每天 1 个中品。</li>
                    <li>
                        乡里传闻：每 {Math.round(SHELF_INTERVAL / 60000)} 分钟刷新 {SHELF_OFFERS} 个求贤令，可逐个领取。
                    </li>
                    <li>升级：每升 1 级获得 1 个清议，在「清议」页开启可开出求贤令。</li>
                </ul>
            </section>

            <section className="gacha-help__section">
                <h3>玉璧来源与兑换</h3>
                <ul>
                    <li>重复招纳自动返还玉璧：{RARITY_ORDER.map((rarity) => `${RARITY_LABELS[rarity]} ${DUPLICATE_JADE[rarity]}`).join(' / ')}。</li>
                    <li>{SHOP_PACK_PRICE} 玉璧可在「兑换」页购买 1 个中品。</li>
                    <li>指定兑换：{RARITY_ORDER.map((rarity) => `${RARITY_LABELS[rarity]} ${EXCHANGE_PRICE[rarity]}`).join(' / ')}。</li>
                </ul>
            </section>

            <section className="gacha-help__section">
                <h3>心腹用途</h3>
                <p>标为心腹只用于图鉴筛选与「心腹」里程，不影响招纳概率、卡面数值或其它玩法。</p>
            </section>

            <section className="gacha-help__section">
                <h3>里程经验</h3>
                <p>{TROPHY_GRADES.map((grade) => `${TROPHY_GRADE_LABELS[grade]} ${TROPHY_EXP_BY_GRADE[grade]}`).join(' / ')}</p>
                <p>达成里程碑时结算经验，可能继续触发升级。</p>
            </section>
        </GachaModal>
    );
}
