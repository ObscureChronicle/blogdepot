// 关卡阵营色：游戏内两个版本的阵营配色不同，网页照游戏着色。
// 颜色变量 --side-blue / -red / -green / -yellow 定义在 global.css（亮暗两套，均 ≥ 4.5:1，见设计规范 §2.4）。
import type { Edition } from './editions.ts';

export type Side = '我军' | '盟军' | '敌军';
export type SideToken = 'blue' | 'red' | 'green' | 'yellow';

/** 本传：我军蓝、盟军绿、敌军红；星命诀：我军红、盟军黄、敌军蓝 */
export const SIDE_TOKENS: Readonly<Record<'base' | 'dlc', Readonly<Record<Side, SideToken>>>> = {
    base: { 我军: 'blue', 盟军: 'green', 敌军: 'red' },
    dlc: { 我军: 'red', 盟军: 'yellow', 敌军: 'blue' }
};

/** 阵营在某版本下的颜色变量；联动版本没有关卡，按本传处理 */
export function sideColorVar(edition: Edition, side: Side): string {
    return `var(--side-${SIDE_TOKENS[edition === 'dlc' ? 'dlc' : 'base'][side]})`;
}

/**
 * 正文里的阵营词 → 阵营。只收录归属明确的说法：「援军」「伏兵」不分敌我，不着色。
 * 助战军是我军一侧（游戏内同色）。
 */
export const SIDE_TERMS: Readonly<Record<string, Side>> = {
    我军: '我军',
    助战军: '我军',
    友军: '盟军',
    盟军: '盟军',
    敌军: '敌军',
    敌援军: '敌军',
    敌伏兵: '敌军'
};
