import GachaModal from './GachaModal';

export interface LevelUpDialogProps {
    before: number;
    after: number;
    chests: number;
    gold: number;
    onClose: () => void;
}

/** 升级结算弹窗：展示新等级与获得的宝箱、黄金求贤令 */
export default function LevelUpDialog({ before, after, chests, gold, onClose }: LevelUpDialogProps) {
    return (
        <GachaModal label="等级提升" className="gacha-levelup" onClose={onClose}>
            <h2 className="gacha-modal__title">等级提升</h2>
            <p className="gacha-levelup__lv">
                霸府等级 {before} → {after}
            </p>
            <ul className="gacha-levelup__rewards">
                <li>
                    升级宝箱 <strong>+{chests}</strong>
                </li>
                {gold > 0 && (
                    <li>
                        黄金求贤令 <strong>+{gold}</strong>
                    </li>
                )}
            </ul>
            <p>宝箱可在「宝箱」页签中开启，每 10 级还会额外获得 1 个黄金求贤令。</p>
            <button type="button" className="gacha-button gacha-button--primary" autoFocus onClick={onClose}>
                继续
            </button>
        </GachaModal>
    );
}
