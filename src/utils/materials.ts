/** 合成素材：数量为 1 时直接写名字，多于 1 时写成 { name, count } */
export type Material = string | { name: string; count: number };

/** 一个物品的合成配方：一维数组为单一配方；有多种配方时写成二维数组，每个子数组是一种配方 */
export type Materials = readonly Material[] | readonly (readonly Material[])[];

export interface MaterialSlot {
    name: string;
    count: number;
}

const toSlot = (material: Material): MaterialSlot =>
    typeof material === 'string' ? { name: material, count: 1 } : { name: material.name, count: material.count };

/** 统一成「配方 → 素材」的二维结构，空配方会被丢弃 */
export function normalizeRecipes(materials: Materials | undefined): MaterialSlot[][] {
    if (!materials || materials.length === 0) return [];
    const recipes = (Array.isArray(materials[0]) ? materials : [materials]) as readonly (readonly Material[])[];
    return recipes.map((recipe) => recipe.map(toSlot)).filter((recipe) => recipe.length > 0);
}
