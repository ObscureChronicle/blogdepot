import { getCollection } from 'astro:content';
import { buildGachaCards } from '../../utils/gacha-parser.ts';
import { TRAIT_LEVELS } from '../../utils/trait-levels.ts';
import type { GachaData } from '../../utils/gacha-types.ts';

// 构建时把人物、兵种词条整理成 /gacha/cards.json，客户端只加载精简后的卡池。
export async function GET() {
    const entries = await getCollection('projects');
    const cards = buildGachaCards(
        entries.map((entry) => ({
            id: entry.id,
            title: entry.data.title,
            body: entry.body ?? ''
        })),
        TRAIT_LEVELS
    );
    const data: GachaData = { cards };
    return new Response(JSON.stringify(data), {
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
}
