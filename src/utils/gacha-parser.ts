import { EXCLUDED_CLASS_SLUGS } from '../data/gacha-config.ts';
import { isOverviewPage } from './wiki-link-parser.ts';
import { extractBaseForms } from './bio-forms-parser.ts';
import { pinyinKey } from './sort-by-pinyin.ts';
import { adjustFormRarities, applyRarityOverride, baseRarity, normalizeTraitName, scoreFourStats, scoreSecondaryStats, traitScore } from './gacha-rarity.ts';
import type { GachaCard, GachaEdition } from './gacha-types.ts';

/** 构建期从 Astro 内容集合传给解析器的最小结构 */
export interface GachaSourceEntry {
    id: string;
    title: string;
    body: string;
}

interface CandidateForm {
    edition: GachaEdition;
    index?: number;
    subtitle: string;
    data: number[];
    data2?: number[];
    traits: string[];
    classNames: string[];
}

function stripHtml(text: string): string {
    return text
        .replace(/<[^>]+>/g, '')
        .replace(/\\n/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function parseNumberList(text: string | undefined, context: string): number[] | undefined {
    if (text === undefined) return undefined;
    const values = text
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean)
        .map((value) => Number(value));
    if (values.some((value) => !Number.isFinite(value))) throw new Error(`${context} 不是数字数组`);
    return values;
}

function numberProp(raw: string, prop: string, context: string): number[] | undefined {
    const match = raw.match(new RegExp(`\\b${prop}\\s*=\\s*\\{\\s*\\[([^\\]]*)\\]\\s*\\}`));
    return match ? parseNumberList(match[1], context) : undefined;
}

function stringListProp(raw: string, prop: string): string[] {
    const match = raw.match(new RegExp(`\\b${prop}\\s*=\\s*\\{\\s*\\[([\\s\\S]*?)\\]\\s*\\}`));
    if (!match) return [];
    return [...match[1].matchAll(/(['"])(.*?)\1/g)].map((item) => item[2].trim()).filter(Boolean);
}

function stringProp(raw: string, prop: string): string | undefined {
    const match = raw.match(new RegExp(`\\b${prop}\\s*=\\s*(?:\\{\\s*)?(['"])(.*?)\\1`));
    return match ? match[2].trim() : undefined;
}

/** 兵种词条正文第一段：组件之外的那句介绍，用作没有 description 时的兜底 */
function firstBodyParagraph(raw: string): string {
    const body = raw
        .replace(/^---[\s\S]*?---\s*/, '')
        .replace(/^import .*$/gm, '')
        .replace(/<ClassWiki[\s\S]*?\/>/, '')
        .replace(/<h2[\s\S]*?<\/h2>/gi, '')
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)[0];
    return body ? stripHtml(body.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_`]/g, '')) : '';
}

/** 卡面只带本卡特性的等级，客户端据此配色，不用再打包整张等级表 */
function traitLevelMap(traits: string[], traitLevels: Record<string, number>): Record<string, number> | undefined {
    const levels: Record<string, number> = {};
    for (const trait of traits) {
        const level = traitLevels[normalizeTraitName(trait)];
        if (level !== undefined) levels[trait] = level;
    }
    return Object.keys(levels).length > 0 ? levels : undefined;
}

function buildCharacterCards(entry: GachaSourceEntry, slug: string, traitLevels: Record<string, number>): GachaCard[] {
    const raw = entry.body;
    const baseForms = extractBaseForms(raw) ?? [];
    const dlcData = numberProp(raw, 'dlcData', `${slug} 的 dlcData`);
    const baseclass = stringListProp(raw, 'baseclass');
    const dlcclass = stringListProp(raw, 'dlcclass');

    // R：既没有本传形态，也没有星命诀数据
    if (baseForms.length === 0 && dlcData === undefined) {
        return [
            {
                id: `bio:${slug}:none`,
                kind: 'character',
                rarity: 'R',
                name: entry.title,
                subtitle: '背景人物',
                href: `/projects/bio/${slug}/`,
                classNames: baseclass.length > 0 ? baseclass : dlcclass,
                sortKey: pinyinKey(`${entry.title} 背景人物`)
            }
        ];
    }

    const candidates: CandidateForm[] = [];
    baseForms.forEach((form, index) => {
        const data = parseNumberList(form.data, `${slug} 的 baseForms[${index}].data`);
        if (!data || data.length !== 5) throw new Error(`${slug} 的 baseForms[${index}].data 不是五维`);
        const data2 = parseNumberList(form.data2, `${slug} 的 baseForms[${index}].data2`);
        if (data2 && data2.length !== 2) throw new Error(`${slug} 的 baseForms[${index}].data2 不是胆识/冷静`);
        candidates.push({
            edition: 'base',
            index,
            subtitle: form.name?.trim() || (baseForms.length > 1 ? `本传${index + 1}` : '本传'),
            data,
            data2,
            traits: form.traits,
            classNames: baseclass
        });
    });

    if (dlcData) {
        if (dlcData.length !== 5) throw new Error(`${slug} 的 dlcData 不是五维`);
        const data2 = numberProp(raw, 'dlcData2', `${slug} 的 dlcData2`);
        if (data2 && data2.length !== 2) throw new Error(`${slug} 的 dlcData2 不是胆识/冷静`);
        candidates.push({
            edition: 'dlc',
            subtitle: '星命诀',
            data: dlcData,
            data2,
            traits: stringListProp(raw, 'traitsDLC'),
            classNames: dlcclass
        });
    }

    const rarities = adjustFormRarities(
        candidates.map((candidate) => baseRarity(scoreSecondaryStats(candidate.data2), traitScore(candidate.traits, traitLevels))),
        candidates.map((candidate) => scoreFourStats(candidate.data))
    );
    return candidates.map((candidate, index) => {
        const id = candidate.edition === 'base' ? `bio:${slug}:base:${candidate.index}` : `bio:${slug}:dlc`;
        return {
            id,
            kind: 'character',
            rarity: applyRarityOverride(id, rarities[index]),
            name: entry.title,
            subtitle: candidate.subtitle,
            edition: candidate.edition,
            href: `/projects/bio/${slug}/`,
            data: candidate.data,
            data2: candidate.data2,
            traits: candidate.traits,
            traitLevels: traitLevelMap(candidate.traits, traitLevels),
            classNames: candidate.classNames,
            sortKey: pinyinKey(`${entry.title} ${candidate.subtitle}`)
        };
    });
}

function buildClassCard(entry: GachaSourceEntry, slug: string): GachaCard {
    const description = stripHtml(stringProp(entry.body, 'description') || firstBodyParagraph(entry.body));
    const classType = stringProp(entry.body, 'classType') || '兵种';
    return {
        id: `class:${slug}`,
        kind: 'class',
        rarity: 'N',
        name: entry.title,
        subtitle: classType,
        href: `/projects/class/${slug}/`,
        description,
        sortKey: pinyinKey(`${entry.title} ${classType}`)
    };
}

/** 兵种概念页（01_combined_cavalry、01_formation 等）不是可抽取兵种，只讲设定 */
function isConceptClass(slug: string): boolean {
    return slug.startsWith('01_');
}

/**
 * 把百科词条转成抽卡卡池：
 * - bio：有属性的形态按胆识+冷静与特质分定档；无属性人物 → R
 * - class：兵种词条 → N（总览页、概念页与 EXCLUDED_CLASS_SLUGS 里的兵种不参与）
 * traitLevels 是特性名 → 词条 level 的构建期映射（src/utils/trait-levels.ts）。
 */
export function buildGachaCards(entries: GachaSourceEntry[], traitLevels: Record<string, number>): GachaCard[] {
    const cards: GachaCard[] = [];
    for (const entry of entries) {
        const slug = entry.id.split('/').pop();
        if (!slug) continue;
        if (entry.id.startsWith('bio/')) {
            cards.push(...buildCharacterCards(entry, slug, traitLevels));
        } else if (entry.id.startsWith('class/') && !isOverviewPage(slug) && !isConceptClass(slug) && !EXCLUDED_CLASS_SLUGS.has(slug)) {
            cards.push(buildClassCard(entry, slug));
        }
    }
    return cards;
}
