import { RARITY_LABELS } from '../../data/gacha-config';
import { TROPHY_EXP_BY_GRADE, TROPHY_GRADE_LABELS, TROPHY_TOTAL_STEPS, TROPHY_TRACKS } from '../../data/gacha-trophies';
import { buildTrophyStats, countReached, trophyCount } from '../../utils/gacha-trophies';
import type { GachaCard, GachaSave, TrophyTrack } from '../../utils/gacha-types';

export interface TrophyViewProps {
    cards: GachaCard[];
    save: GachaSave;
}

/** 稀有度轨道把描述拆成三段，中间那段按稀有度上色；其余轨道走纯文本 describe */
function trackText(track: TrophyTrack, goal: number) {
    if (!track.rarity) return track.describe(goal);
    return (
        <>
            {'收集 '}
            {goal}
            {' 位'}
            <span className="gacha-trophy__rarity" data-rarity={track.rarity}>
                {RARITY_LABELS[track.rarity]}
            </span>
            {'级人才'}
        </>
    );
}

export default function TrophyView({ cards, save }: TrophyViewProps) {
    const stats = buildTrophyStats(cards, save);
    const total = trophyCount(save);

    return (
        <section className="gacha-view">
            <div className="gacha-draw-head">
                <div>
                    <h2>里程</h2>
                    <p>
                        已获得 {total} / {TROPHY_TOTAL_STEPS} 个里程碑。每次达成新里程碑都会获得经验。
                    </p>
                </div>
                <p className="gacha-jade">霸府等级 {save.level.lv}</p>
            </div>

            <div className="gacha-trophy-grid">
                {TROPHY_TRACKS.map((track) => {
                    const reached = countReached(track, stats);
                    const done = reached >= track.steps.length;
                    const next = done ? null : track.steps[reached];
                    const value = stats[track.metric];
                    const ratio = next ? Math.min(1, value / next.goal) : 1;
                    return (
                        <article className="gacha-trophy" data-done={done || undefined} key={track.id}>
                            <div className="gacha-trophy__head">
                                <h3>{track.name}</h3>
                                <span className="gacha-trophy__count">
                                    {reached} / {track.steps.length}
                                </span>
                            </div>
                            <p>{next ? trackText(track, next.goal) : '全部达成'}</p>
                            <div
                                className="gacha-trophy__bar"
                                role="progressbar"
                                aria-label={`${track.name}进度`}
                                aria-valuemin={0}
                                aria-valuemax={next?.goal ?? 1}
                                aria-valuenow={Math.min(value, next?.goal ?? 1)}
                            >
                                <span style={{ width: `${ratio * 100}%` }} />
                            </div>
                            <div className="gacha-trophy__foot">
                                <span>{next ? `${Math.min(value, next.goal)} / ${next.goal}` : '全部达成'}</span>
                                {next && <span>下一里程碑 +{TROPHY_EXP_BY_GRADE[next.grade]} 经验</span>}
                            </div>
                            <div className="gacha-trophy__steps" aria-hidden="true">
                                {track.steps.map((step, index) => (
                                    <span
                                        className={index < reached ? 'is-reached' : undefined}
                                        data-grade={step.grade}
                                        key={`${track.id}-${step.goal}`}
                                        title={`${step.goal}（${TROPHY_GRADE_LABELS[step.grade]}）`}
                                    />
                                ))}
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
