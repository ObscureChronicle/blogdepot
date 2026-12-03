/**
 * 军略成长数据索引（构建时生成）
 *
 * 用 Vite 的 import.meta.glob 以 ?raw 方式读取人物词条，交给 art-of-war-growth.ts 解析 growthRoutes，
 * 供军略词条反查「习得人物」。与 wiki-links.ts 一样，只能在服务端渲染的组件里导入。
 */
import { buildGrowthIndex, type CharacterGrowth } from './art-of-war-growth';
import { extractTitle } from './wiki-link-parser';

const rawFiles = import.meta.glob('../content/projects/bio/*.mdx', {
    query: '?raw',
    import: 'default',
    eager: true
}) as Record<string, string>;

let index: Record<string, CharacterGrowth> | undefined;

/** 写了 growthRoutes 的人物（键为人物词条 slug） */
export function getGrowthIndex(): Readonly<Record<string, CharacterGrowth>> {
    index ??= buildGrowthIndex(rawFiles, extractTitle);
    return index;
}
