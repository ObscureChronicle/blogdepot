import { useMemo, useState } from 'react';
import { treeColumns, treeEdges, treeGroups, treeLevels, treeNodes, type TreeSkillNode } from '../data/art-of-war-tree';

// 盘面坐标：按“等级行 × 列”排布，列序号已压缩掉纯空列
const CELL_W = 64;
const CELL_H = 90;
const NODE_W = 56;
const NODE_H = 32;
const PAD = 18;
// 节点是「墨框色签」（与兵种树一致）：纸底墨框墨字，左侧色条表示军略类别；颜色取主题变量，亮暗自动切换
const BAR_W = 4;
const INK = 'var(--text-main)';
const PAPER = 'var(--bg-main)';

const width = PAD * 2 + (treeColumns - 1) * CELL_W + NODE_W;
const height = PAD * 2 + (treeLevels - 1) * CELL_H + NODE_H;

const nodeX = (node: TreeSkillNode) => PAD + node.col * CELL_W;
const nodeY = (node: TreeSkillNode) => PAD + (node.level - 1) * CELL_H;

const nodeBySlug = new Map(treeNodes.map((node) => [node.slug, node]));

function edgePath(from: TreeSkillNode, to: TreeSkillNode, kind: 'pre' | 'exclusive') {
    if (kind === 'exclusive') {
        const left = nodeX(from) < nodeX(to) ? from : to;
        const right = left === from ? to : from;
        return {
            x1: nodeX(left) + NODE_W,
            y1: nodeY(left) + NODE_H / 2,
            x2: nodeX(right),
            y2: nodeY(right) + NODE_H / 2
        };
    }
    return {
        x1: nodeX(from) + NODE_W / 2,
        y1: nodeY(from) + NODE_H,
        x2: nodeX(to) + NODE_W / 2,
        y2: nodeY(to)
    };
}

export default function ArtOfWarTree() {
    const [active, setActive] = useState<string | null>(null);

    // 悬停时记录相关军略及其关系类型，用于区分前置（蓝）与互斥（红）光圈
    const related = useMemo(() => {
        if (!active) return null;
        const map = new Map<string, 'pre' | 'exclusive'>();
        for (const edge of treeEdges) {
            const other = edge.from === active ? edge.to : edge.to === active ? edge.from : null;
            if (!other) continue;
            // 同时存在两种关系时按互斥处理
            if (edge.kind === 'exclusive') map.set(other, 'exclusive');
            else if (!map.has(other)) map.set(other, 'pre');
        }
        return map;
    }, [active]);

    return (
        // full-bleed（见 global.css）撑破正文 max-w-3xl 限制，让军略盘占满视口宽度（设上限避免超宽屏过宽）
        <div className="not-prose my-4 full-bleed">
            <div className="mx-auto max-w-[134rem] px-10">
                <div className="overflow-x-auto pb-2">
                    <svg role="img" aria-label="军略盘：七个等级的军略前置与互斥关系" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
                        <defs>
                            <marker id="aow-pre" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                                <path d="M 0 0 L 10 5 L 0 10 z" fill="#5b9bd5" />
                            </marker>
                            <marker id="aow-exclusive" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                                <path d="M 0 0 L 10 5 L 0 10 z" fill="#ff4d4d" />
                            </marker>
                        </defs>

                        {/* 等级行标识 */}
                        {Array.from({ length: treeLevels }, (_, i) => (
                            <text
                                key={i}
                                x={2}
                                y={PAD + i * CELL_H + NODE_H / 2}
                                dominantBaseline="central"
                                fontSize={11}
                                style={{ fill: 'color-mix(in srgb, var(--text-main) 62%, transparent)' }}
                            >
                                LV{i + 1}
                            </text>
                        ))}

                        {/* 连线画在节点下层 */}
                        <g>
                            {treeEdges.map((edge, i) => {
                                const from = nodeBySlug.get(edge.from);
                                const to = nodeBySlug.get(edge.to);
                                if (!from || !to) return null;
                                const isRelated = !active || edge.from === active || edge.to === active;
                                const geo = edgePath(from, to, edge.kind);
                                return (
                                    <line
                                        key={`${edge.from}-${edge.to}-${i}`}
                                        {...geo}
                                        stroke={edge.kind === 'pre' ? '#5b9bd5' : '#ff4d4d'}
                                        strokeWidth={edge.kind === 'pre' ? 1.4 : 1.2}
                                        markerEnd={edge.kind === 'pre' ? 'url(#aow-pre)' : 'url(#aow-exclusive)'}
                                        markerStart={edge.kind === 'exclusive' ? 'url(#aow-exclusive)' : undefined}
                                        opacity={isRelated ? 0.95 : 0.12}
                                    />
                                );
                            })}
                        </g>

                        {/* 节点 */}
                        <g>
                            {treeNodes.map((node) => {
                                const isActive = active === node.slug;
                                const isRelated = !related || related.has(node.slug);
                                const relatedKind = related?.get(node.slug);
                                // 悬停目标用自身配色发光，相关军略按关系类型用蓝/红发光；
                                // 光晕是直角的，保留模糊发光以拉开与周围节点的对比（设计规范 §6.14）
                                const haloColor = isActive ? node.color : relatedKind === 'pre' ? '#5b9bd5' : relatedKind === 'exclusive' ? '#ff4d4d' : null;
                                return (
                                    <a
                                        key={node.slug}
                                        href={`/projects/art-of-war/${node.slug}/`}
                                        onMouseEnter={() => setActive(node.slug)}
                                        onMouseLeave={() => setActive(null)}
                                        onFocus={() => setActive(node.slug)}
                                        onBlur={() => setActive(null)}
                                        // 正文链接的虚线下划线会画到节点文字下方，这里关掉
                                        style={{ opacity: isRelated || isActive ? 1 : 0.25, textDecoration: 'none' }}
                                    >
                                        <title>{`${node.name}（${node.group}）`}</title>
                                        {/* 光晕与兵种树一致：比节点四周各大 4px 的直角色块，模糊 3px，悬停项 0.9、相关项 0.55 */}
                                        <rect
                                            x={nodeX(node) - 4}
                                            y={nodeY(node) - 4}
                                            width={NODE_W + 8}
                                            height={NODE_H + 8}
                                            fill={haloColor ?? node.color}
                                            pointerEvents="none"
                                            style={{ opacity: isActive ? 0.9 : haloColor ? 0.55 : 0, filter: 'blur(3px)', transition: 'opacity 0.15s' }}
                                        />
                                        {/* 框线落在半像素上，1px 墨线不发虚；悬停时底色加深、框线加粗 */}
                                        <rect
                                            x={nodeX(node) + 0.5}
                                            y={nodeY(node) + 0.5}
                                            width={NODE_W - 1}
                                            height={NODE_H - 1}
                                            style={{ fill: isActive ? 'var(--bg-muted)' : PAPER, stroke: INK }}
                                            strokeWidth={isActive ? 1.5 : 1}
                                        />
                                        <rect x={nodeX(node)} y={nodeY(node)} width={BAR_W} height={NODE_H} fill={node.color} />
                                        <text
                                            x={nodeX(node) + (NODE_W + BAR_W) / 2}
                                            y={nodeY(node) + NODE_H / 2 + 1}
                                            textAnchor="middle"
                                            dominantBaseline="central"
                                            fontSize={16}
                                            fontWeight={600}
                                            style={{ fill: INK }}
                                        >
                                            {node.name}
                                        </text>
                                    </a>
                                );
                            })}
                        </g>
                    </svg>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-muted">
                    <span className="inline-flex items-center gap-1">
                        <svg width="30" height="10" aria-hidden="true">
                            <line x1="2" y1="5" x2="22" y2="5" stroke="#5b9bd5" strokeWidth="1.6" />
                            <path d="M 22 1 L 28 5 L 22 9 z" fill="#5b9bd5" />
                        </svg>
                        前置
                    </span>
                    <span className="inline-flex items-center gap-1">
                        <svg width="30" height="10" aria-hidden="true">
                            <line x1="6" y1="5" x2="24" y2="5" stroke="#ff4d4d" strokeWidth="1.4" />
                            <path d="M 6 1 L 0 5 L 6 9 z" fill="#ff4d4d" />
                            <path d="M 24 1 L 30 5 L 24 9 z" fill="#ff4d4d" />
                        </svg>
                        互斥
                    </span>
                    {treeGroups.map((item) => (
                        <span key={item.group} className="inline-flex items-center gap-1">
                            <span className="inline-block h-3 w-3 border border-main" style={{ backgroundColor: item.color }} />
                            {item.group}
                        </span>
                    ))}
                    <span>
                        <span className="hover-only">悬停高亮相关军略，</span>点击进入词条
                    </span>
                </div>
            </div>
        </div>
    );
}
