import { TRAIT_MAP, traitColorFromLevel } from '../../data/trait-meta';
import { sortTraits } from '../../utils/trait-sort';

export interface TraitChipsProps {
    traits: string[];
    /** 特性名 → 词条 level（1 顶级、2 专属、3 负面）；没有 level 的是普通特性，不染色 */
    levels?: Record<string, number>;
}

/**
 * 卡面上的特性标签：
 * 颜色沿用站内特质表的取法——强化别名（带 *）用 trait-meta 登记的 Super 配色，
 * 其余按词条 level 派生（traitColorFromLevel），顶级另加发光；
 * 强化别名用小字上标标注。
 */
function TraitChip({ name, level }: { name: string; level?: number }) {
    const color = TRAIT_MAP[name]?.color ?? traitColorFromLevel(level);
    const strengthened = name.endsWith('*');
    return (
        <span className="gacha-trait" data-level={level} style={color ? { color, textShadow: level === 1 ? `0 0 8px ${color}, 0 0 12px ${color}` : undefined } : undefined}>
            {strengthened ? name.slice(0, -1) : name}
            {strengthened && <sup>*</sup>}
        </span>
    );
}

export default function TraitChips({ traits, levels }: TraitChipsProps) {
    // 卡面按 地域 → 顶级 → 专属 → 一般 → 负面 排序，同档保持卡池里的原顺序
    const sorted = sortTraits(traits, levels);
    return (
        <div className="gacha-traits">
            {sorted.map((trait) => (
                <TraitChip name={trait} level={levels?.[trait]} key={trait} />
            ))}
        </div>
    );
}
