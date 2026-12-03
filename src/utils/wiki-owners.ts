/**
 * 特性 / 兵种持有人名单（构建时生成）
 *
 * 用 Vite 的 import.meta.glob 以 ?raw 方式读取全部人物词条，交给 wiki-owners-parser.ts 汇总。
 * 取代原先需要手动运行 find-trait-owners / find-class-owners 脚本生成的 JSON。
 * 与 wiki-links.ts 一样，只能在服务端渲染的组件里导入。
 */
import { TRAIT_MAP } from '../data/trait-meta';
import { buildOwners, ownersOfClassEntry, ownersOfTraitEntry, type OwnerLists } from './wiki-owners-parser';
import { CLASS_MAP } from './wiki-links';

const rawFiles = import.meta.glob('../content/projects/bio/*.mdx', {
    query: '?raw',
    import: 'default',
    eager: true
}) as Record<string, string>;

const { traits, classes, enhancedTraits } = buildOwners(rawFiles);

export const TRAIT_OWNERS = traits;
export const CLASS_OWNERS = classes;
/** 强化别名（带 *）持有人，键已归一化为去星后的特性名 */
export const TRAIT_ENHANCED = enhancedTraits;

const TRAIT_LINKS = Object.fromEntries(Object.entries(TRAIT_MAP).map(([name, info]) => [name, info.link]));

/** 特性词条（按文件名 slug）的持有人，供 Layout_Traits.astro 使用 */
export function getTraitEntryOwners(slug: string): OwnerLists {
    return ownersOfTraitEntry(slug, TRAIT_LINKS, traits);
}

/** 特性词条中属于强化别名（带 *）的持有人，供 Layout_Traits.astro 在人名后标 * */
export function getTraitEntryEnhanced(slug: string): OwnerLists {
    return ownersOfTraitEntry(slug, TRAIT_LINKS, enhancedTraits);
}

/** 兵种词条（按文件名 slug）的持有人，供 Layout_Classes / Layout_ClassesPlus 使用 */
export function getClassEntryOwners(slug: string): OwnerLists {
    return ownersOfClassEntry(slug, CLASS_MAP, classes);
}
