export interface LevelUpDialogProps {
    before: number;
    after: number;
    chests: number;
    gold: number;
    onClose: () => void;
}

/** 升级结算弹窗：展示新等级与获得的宝箱、黄金包 */
export default function LevelUpDialog({ before, after, chests, gold, onClose }: LevelUpDialogProps) {
    return (
        <div className="gacha-modal" role="presentation" onClick={onClose}>
            <div
                className="gacha-modal__panel gacha-levelup"
                role="dialog"
                aria-modal="true"
                aria-label="等级提升"
                onClick={(event) => event.stopPropagation()}
            >
                <h2 className="gacha-modal__title">等级提升</h2>
                <p className="gacha-levelup__lv">
                    Lv.{before} → Lv.{after}
                </p>
                <ul className="gacha-levelup__rewards">
                    <li>
                        升级宝箱 <strong>+{chests}</strong>
                    </li>
                    {gold > 0 && (
                        <li>
                            黄金包 <strong>+{gold}</strong>
                        </li>
                    )}
                </ul>
                <p>宝箱可在抽卡页开启，每 10 级还会额外获得 1 个黄金包。</p>
                <button type="button" className="gacha-button gacha-button--primary" autoFocus onClick={onClose}>
                    继续
                </button>
            </div>
        </div>
    );
}
