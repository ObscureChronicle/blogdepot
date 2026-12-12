import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { blogSchema, COLLECTION_BASES, CONTENT_PATTERN, pagesSchema, projectsSchema, type CollectionName } from '../src/content-schemas.ts';
import { classTreeCards } from '../src/data/class-tree.ts';
import { TRAIT_LINEAGE_NAMES } from '../src/data/trait-lineages.ts';
import { TRAIT_MAP } from '../src/data/trait-meta.ts';
import { extractBaseClassRelations } from '../src/utils/class-relations.ts';
import { ITEM_DIRS } from '../src/utils/item-relations-parser.ts';
import { buildWikiLinkMaps } from '../src/utils/wiki-link-parser.ts';
import { extractGrowthRoutes, plainTraitName } from '../src/utils/art-of-war-growth.ts';
import { buildTraitLineageMaps, extractTraitLineage } from '../src/utils/trait-lineage-parser.ts';
import {
    checkClassTree,
    checkDisambiguation,
    checkEditionSectionTitles,
    checkFrontmatter,
    checkInternalLinks,
    checkItemRelatedPeople,
    checkLegacyBioEquipments,
    checkLegacyAttributeFigure,
    checkBioGrowthRoutes,
    checkBioOtherNames,
    checkLegacyBioArtsOfWar,
    checkLegacyClassOwners,
    checkLegacyPoemLocalization,
    checkLegacyTermHeadings,
    checkFontTags,
    checkLegacyTraitOwners,
    checkTraitLineages,
    checkTraitReplaces,
    checkTreasureEditionNames,
    checkTreasureVariants,
    contentRoute,
    type Finding
} from './content-checks.ts';

const SCHEMAS = { blog: blogSchema, pages: pagesSchema, projects: projectsSchema };

type Entry = { collection: CollectionName; file: string; id: string };
type Issue = Finding & { file: string };

const entries: Entry[] = (Object.keys(COLLECTION_BASES) as CollectionName[]).flatMap((collection) => {
    const base = COLLECTION_BASES[collection];
    return fs.globSync(CONTENT_PATTERN, { cwd: base }).map((f) => ({
        collection,
        file: path.join(base, f),
        id: f.replace(/\\/g, '/').replace(/\.mdx?$/, '')
    }));
});
const knownRoutes = new Set(entries.map((e) => contentRoute(e.collection, e.id)));

const parsed = entries.map((entry) => {
    const raw = fs.readFileSync(entry.file, 'utf8');
    return { ...entry, raw, data: matter(raw).data };
});

// 人名 → 人物词条链接，供 relatedPeople 校验
const characterMap = buildWikiLinkMaps(
    Object.fromEntries(parsed.filter((e) => e.collection === 'projects' && e.id.startsWith('bio/')).map((e) => [e.file, e.raw]))
).maps.character;
// 军略词条标题，供 growthRoutes 校验军略名
const artTitles = new Set(parsed.filter((e) => e.collection === 'projects' && e.id.startsWith('art-of-war/')).map((e) => String(e.data.title)));

// 特性谱系：族名登记在 src/data/trait-lineages.ts，词条自身写 lineage / rank 与 dlcLineage / dlcRank
const traitEntries = parsed.filter((e) => e.collection === 'projects' && e.id.startsWith('trait/'));
const traitLinks = Object.fromEntries(Object.entries(TRAIT_MAP).map(([name, info]) => [name, info.link]));
const baseTraitLineages = buildTraitLineageMaps(
    traitEntries.map((e) => ({ slug: e.id.replace(/^trait\//, ''), raw: e.raw })),
    traitLinks
).base;
const traitLineageIssues: Issue[] = checkTraitLineages(
    traitEntries.map((e) => ({
        file: e.file,
        title: String(e.data.title),
        base: extractTraitLineage(e.raw, 'base'),
        dlc: extractTraitLineage(e.raw, 'dlc'),
        regional: !!TRAIT_MAP[String(e.data.title)]?.region
    })),
    TRAIT_LINEAGE_NAMES
);

// 人物 growthRoutes 的 replaces：按「新特质 → 旧特质」去重后校验同族且新档高于旧档
const replaceEdges = new Map<string, { file: string; owner: string; name: string; replaces: string }>();
for (const entry of parsed.filter((p) => p.collection === 'projects' && p.id.startsWith('bio/'))) {
    let routes;
    try {
        routes = extractGrowthRoutes(entry.raw);
    } catch {
        continue; // 格式错误由 checkBioGrowthRoutes 报
    }
    for (const trait of (routes ?? []).flatMap((route) => route.traits)) {
        if (!trait.replaces) continue;
        const name = plainTraitName(trait.name);
        const replaces = plainTraitName(trait.replaces);
        const key = `${name}\u0000${replaces}`;
        if (!replaceEdges.has(key)) replaceEdges.set(key, { file: entry.file, owner: String(entry.data.title), name, replaces });
    }
}
const traitReplaceIssues: Issue[] = checkTraitReplaces([...replaceEdges.values()], baseTraitLineages);

const isItemEntry = (id: string) => (ITEM_DIRS as readonly string[]).includes(id.split('/')[0]);

const perFileIssues: Issue[] = parsed.flatMap(({ collection, file, id, raw, data }) => {
    const findings = [
        ...checkFrontmatter(collection, SCHEMAS[collection], data),
        ...checkEditionSectionTitles(raw),
        ...checkFontTags(raw),
        ...(collection === 'projects' && id.startsWith('class/') ? [...checkLegacyTermHeadings(raw), ...checkLegacyClassOwners(raw)] : []),
        ...(collection === 'projects' && id.startsWith('bio/')
            ? [
                  ...checkLegacyAttributeFigure(raw),
                  ...checkLegacyBioEquipments(raw),
                  ...checkLegacyBioArtsOfWar(raw),
                  ...checkBioGrowthRoutes(raw, artTitles),
                  ...checkBioOtherNames(raw)
              ]
            : []),
        ...(collection === 'projects' && id.startsWith('trait/') ? checkLegacyTraitOwners(raw) : []),
        ...(collection === 'projects' && isItemEntry(id) ? checkItemRelatedPeople(raw, characterMap) : []),
        ...(collection === 'projects' && id.startsWith('treasure/')
            ? [...checkTreasureVariants(raw), ...checkTreasureEditionNames(raw), ...checkLegacyPoemLocalization(raw)]
            : []),
        ...checkInternalLinks(raw, contentRoute(collection, id), knownRoutes)
    ];
    return findings.map((f) => ({ ...f, file }));
});

// 跨文件检查：重名词条的消歧义约定
const projectEntries = parsed.filter((e) => e.collection === 'projects');
const fileById = new Map(projectEntries.map((e) => [e.id, e.file]));
const disambiguationIssues: Issue[] = checkDisambiguation(projectEntries.map(({ id, data }) => ({ id, title: data.title, tags: data.tags }))).map(
    ({ id, ...finding }) => ({ ...finding, file: fileById.get(id) ?? id })
);

// 跨文件检查：兵种树卡片与兵种词条的转职关系
const classRelations = new Map(
    projectEntries
        .filter((e) => e.id.startsWith('class/') && typeof e.data.title === 'string')
        .map((e) => [e.data.title as string, extractBaseClassRelations(e.raw)])
);
const classTreeIssues: Issue[] = checkClassTree(classTreeCards, classRelations).map((f) => ({ ...f, file: 'src/data/class-tree.ts' }));

// 附诗本地化写在词条自身的 poemLocalization，不再维护集中清单
const legacyPoemData = path.join('src', 'data', 'treasure-poems.ts');
const legacyPoemDataIssues: Issue[] = fs.existsSync(legacyPoemData)
    ? [{ level: 'error', file: legacyPoemData, message: '附诗本地化已改为写在词条自身的 poemLocalization 字段，请删除集中清单' }]
    : [];

const allIssues: Issue[] = [
    ...perFileIssues,
    ...disambiguationIssues,
    ...classTreeIssues,
    ...legacyPoemDataIssues,
    ...traitLineageIssues,
    ...traitReplaceIssues
];

const errors = allIssues.filter((i) => i.level === 'error');
const warnings = allIssues.filter((i) => i.level === 'warning');

for (const issue of allIssues) {
    const prefix = issue.level === 'error' ? '\x1b[31m✖ 错误\x1b[0m' : '\x1b[33m⚠ 警告\x1b[0m';
    console.log(`${prefix}  ${issue.file}\n   ${issue.message}`);
}

console.log(`\n共扫描 ${entries.length} 个内容文件，发现 ${errors.length} 个错误、${warnings.length} 个警告。`);

if (errors.length > 0) {
    process.exit(1);
}
