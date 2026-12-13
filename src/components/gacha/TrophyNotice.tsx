import type { TrophyGain } from '../../utils/gacha-types';

export interface TrophyNoticeProps {
    gains: TrophyGain[];
    exp: number;
    onClose: () => void;
}

/** 里程达成提示；只展示前三条，其余折叠成数量 */
export default function TrophyNotice({ gains, exp, onClose }: TrophyNoticeProps) {
    if (gains.length === 0) return null;
    const visible = gains.slice(0, 3);
    return (
        <div className="gacha-trophy-notice" role="status" aria-live="polite">
            <div className="gacha-trophy-notice__head">
                <strong>里程碑达成</strong>
                <button type="button" className="gacha-text-button" onClick={onClose}>
                    关闭
                </button>
            </div>
            <ul>
                {visible.map((gain) => (
                    <li key={`${gain.trackId}-${gain.goal}`}>
                        <span data-grade={gain.grade}>{gain.name}</span>
                        <span>{gain.goal}</span>
                        <em>+{gain.exp} 经验</em>
                    </li>
                ))}
            </ul>
            {gains.length > visible.length && <p>另有 {gains.length - visible.length} 个里程碑达成。</p>}
            <p className="gacha-trophy-notice__total">共获得 {exp} 点经验</p>
        </div>
    );
}
