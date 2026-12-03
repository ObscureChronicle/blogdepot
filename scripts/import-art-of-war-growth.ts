// 把《后汉稽异录》队友军略成长表（xlsx，每人一张工作表）转成 src/data/art-of-war-growth.ts。
// 一次性脚本：表格更新时手动运行，产物提交进仓库：
//   node scripts/import-art-of-war-growth.ts [表格路径]
// 表格默认放在 data-src/（已 gitignore，不进仓库）。
//
// 只取每个人物的军略领悟顺序、各技能等级的所需等级，以及特质的习得等级；
// 军略的持续 / 冷却 / 数值以军略词条（art-of-war/*.mdx 的 baseLevels）为准，表格里的数值不导入。
//
// xlsx 是 zip 包里的 XML，这里直接用 node:zlib 解压，不引入表格解析依赖。
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import type { ArtRequirement, CharacterGrowth, GrowthArt, GrowthRoute, GrowthTrait } from '../src/utils/art-of-war-growth.ts';

const INPUT = process.argv[2] ?? 'data-src/后汉稽异录30名队友军略成长表格.xlsx';
const OUTPUT = 'src/data/art-of-war-growth.ts';
const BIO_DIR = 'src/content/projects/bio';

/** 表格里的人名与词条标题写法不同时登记在这里 */
const NAME_ALIASES: Record<string, string> = { 麴演: '麹演', 毌丘俭: '毋丘俭', 毌丘甸: '毋丘甸' };
/** 表格里的特质名与特质词条写法不同时登记在这里 */
const TRAIT_ALIASES: Record<string, string> = { 犄角: '掎角' };
/**
 * 表格中某条路线的特质名写错时按人物词条更正：人物 → 路线 → { 表格写法: 更正后 }，习得等级沿用表格。
 * 廖豪的智略路线在表格里照抄了武勇路线的「长驱」「骁勇」，词条中对应形态（军师刺史）为「明候」「审慎」。
 */
const ROUTE_TRAIT_FIXES: Record<string, Record<string, Record<string, string>>> = {
    廖豪: { 智略路线: { 长驱: '明候', 骁勇: '审慎' } }
};

// ---------- 读取 xlsx ----------

function unzip(file: string): Map<string, string> {
    const buf = fs.readFileSync(file);
    // 从文件尾找到中央目录（End of Central Directory）
    let eocd = buf.length - 22;
    while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
    if (eocd < 0) throw new Error(`${file} 不是有效的 zip 文件`);
    const count = buf.readUInt16LE(eocd + 10);
    let p = buf.readUInt32LE(eocd + 16);
    const files = new Map<string, string>();
    for (let i = 0; i < count; i++) {
        const method = buf.readUInt16LE(p + 10);
        const size = buf.readUInt32LE(p + 20);
        const nameLen = buf.readUInt16LE(p + 28);
        const extraLen = buf.readUInt16LE(p + 30);
        const commentLen = buf.readUInt16LE(p + 32);
        const local = buf.readUInt32LE(p + 42);
        const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
        const dataStart = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
        const data = buf.subarray(dataStart, dataStart + size);
        files.set(name, (method === 8 ? zlib.inflateRawSync(data) : data).toString('utf8'));
        p += 46 + nameLen + extraLen + commentLen;
    }
    return files;
}

const decode = (s: string) =>
    s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-f]+);/gi, (_, e: string) => {
        const named: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
        if (named[e]) return named[e];
        return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    });

const textOf = (xml: string) => decode([...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(''));

type Sheet = { name: string; rows: Map<number, Record<string, string>> };

function readSheets(file: string): Sheet[] {
    const zip = unzip(file);
    const shared = [...(zip.get('xl/sharedStrings.xml') ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));
    const rels = new Map(
        [...zip.get('xl/_rels/workbook.xml.rels')!.matchAll(/<Relationship\b[^>]*>/g)].map((m) => [
            /Id="([^"]+)"/.exec(m[0])![1],
            /Target="([^"]+)"/.exec(m[0])![1]
        ])
    );
    return [...zip.get('xl/workbook.xml')!.matchAll(/<sheet\b[^>]*>/g)].map((m) => {
        const name = decode(/name="([^"]+)"/.exec(m[0])![1]);
        const target = rels.get(/r:id="([^"]+)"/.exec(m[0])![1])!.replace(/^\//, '');
        const xml = zip.get(target.startsWith('xl/') ? target : `xl/${target}`)!;
        const rows = new Map<number, Record<string, string>>();
        for (const c of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
            const ref = /r="([A-Z]+)(\d+)"/.exec(c[1]);
            if (!ref || !c[2]) continue;
            const type = /t="([^"]+)"/.exec(c[1])?.[1];
            const v = /<v>([\s\S]*?)<\/v>/.exec(c[2])?.[1];
            const value = type === 's' ? shared[Number(v)] : type === 'inlineStr' ? textOf(c[2]) : v !== undefined ? decode(v) : '';
            if (!value || !value.trim()) continue;
            const row = rows.get(Number(ref[2])) ?? {};
            row[ref[1]] = value.trim();
            rows.set(Number(ref[2]), row);
        }
        return { name, rows };
    });
}

// ---------- 解析工作表 ----------

const ROMAN = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ'];
const BRANCHES = new Set(['霸道', '王道', '帝道']);

function parseRequirement(text: string): { requirement: ArtRequirement; note?: string } {
    const t = text.replace(/\s+/g, '');
    const level = /^lv(\d+)(?:（(.+)）)?$/i.exec(t);
    if (level) return { requirement: Number(level[1]), note: level[2] };
    const orStory = /^lv(\d+)\/剧情$/i.exec(t);
    if (orStory) return { requirement: `${Number(orStory[1])}/剧情` };
    if (t === '（初始自带）') return { requirement: '初始' };
    if (t === '（剧情领悟）') return { requirement: '剧情' };
    if (t === '只可剧情领悟') return { requirement: '仅剧情' };
    throw new Error(`无法识别的所需等级「${text}」`);
}

function parseTraitLevel(text: string): GrowthTrait['level'] {
    if (text.replace(/\s+/g, '') === '（初始自带）') return '初始';
    const m = /^lv(\d+)$/i.exec(text.trim());
    if (!m) throw new Error(`无法识别的特质等级「${text}」`);
    return Number(m[1]);
}

type WorkingArt = { name: string | string[]; levels: (ArtRequirement | null)[]; notes: string[] };

function parseSheet(sheet: Sheet): GrowthRoute[] {
    const routes: { route?: string; arts: WorkingArt[]; traits: GrowthTrait[] }[] = [];
    let art: WorkingArt | null = null;
    let levelIndex = -1;

    for (const r of [...sheet.rows.keys()].sort((a, b) => a - b)) {
        const row = sheet.rows.get(r)!;
        if (row.B === '姓名' || row.F === '所需等级') continue;
        if (row.B) {
            const route = /[[［](.+?)[\]］]/.exec(row.B)?.[1];
            routes.push({ route, arts: [], traits: [] });
        }
        const current = routes.at(-1);
        if (!current) continue;

        if (row.J && row.L) {
            // 「悬壶（替代针砭）」：习得后替代前一个特质
            const [, rawName, replaced] = /^(.+?)\s*(?:[（(]替代(.+?)[）)])?$/.exec(row.J)!;
            const name = TRAIT_ALIASES[rawName] ?? rawName;
            current.traits.push({ name, level: parseTraitLevel(row.L), ...(replaced ? { replaces: TRAIT_ALIASES[replaced] ?? replaced } : {}) });
        }

        if (row.E) {
            const head = row.E.split('：')[0].split('\n')[0];
            const name = /^霸道or王道or帝道/.test(head) ? ['霸道', '王道', '帝道'] : head;
            art = { name, levels: [], notes: [] };
            current.arts.push(art);
            levelIndex = -1;
        }
        if (!art) continue;

        const f = row.F ?? '';
        const levelHead = /^技能等级(.+)$/.exec(f);
        if (levelHead) {
            levelIndex = ROMAN.indexOf(levelHead[1]);
            if (levelIndex < 0) throw new Error(`${sheet.name}: 无法识别的技能等级「${f}」`);
            continue;
        }
        if (levelIndex < 0) continue;
        const hasValues = Boolean(row.G || row.H || row.I);
        if (BRANCHES.has(f)) {
            // 三选一的军略：按数值标准判定，没有所需等级；任一分支有数据即视为可领悟
            if (hasValues) art.levels[levelIndex] = '剧情';
            continue;
        }
        if (!f) continue;
        const { requirement, note } = parseRequirement(f);
        art.levels[levelIndex] = requirement;
        if (note) art.notes.push(`${ROMAN[levelIndex]}：${note}`);
    }

    return routes.map(({ route, arts, traits }) => ({
        ...(routes.length > 1 && route ? { route } : {}),
        arts: arts.map(({ name, levels, notes }): GrowthArt => {
            const filled = Array.from({ length: levels.length }, (_, i) => levels[i] ?? null);
            return {
                name,
                levels: filled,
                ...(Array.isArray(name) ? { note: '剧情领悟，按能力值判定为霸道、王道或帝道' } : {}),
                ...(notes.length ? { note: notes.join('；') } : {})
            };
        }),
        traits
    }));
}

// ---------- 对应人物词条 ----------

const bioByTitle = new Map(
    fs
        .readdirSync(BIO_DIR)
        .filter((f) => f.endsWith('.mdx'))
        .map((f) => {
            const raw = fs.readFileSync(path.join(BIO_DIR, f), 'utf8');
            return [/^title:\s*(.+?)\s*$/m.exec(raw)?.[1] ?? '', { slug: f.replace(/\.mdx$/, ''), raw }] as const;
        })
);

const growth: Record<string, CharacterGrowth> = {};
const report: string[] = [];

for (const sheet of readSheets(INPUT)) {
    const title = NAME_ALIASES[sheet.name] ?? sheet.name;
    const bio = bioByTitle.get(title);
    if (!bio) throw new Error(`工作表「${sheet.name}」找不到对应的人物词条（可在 NAME_ALIASES 登记）`);
    const routes = parseSheet(sheet).map((route) => {
        const fixes = route.route ? ROUTE_TRAIT_FIXES[title]?.[route.route] : undefined;
        return fixes ? { ...route, traits: route.traits.map((t) => (fixes[t.name] ? { ...t, name: fixes[t.name] } : t)) } : route;
    });
    growth[bio.slug] = { name: title, routes };

    // 核对：表格里的特质应出现在人物词条的 baseForms 里（带 * 的强化版去星比较）
    const bioTraits = new Set(
        [...bio.raw.matchAll(/traits:\s*\[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((t) => t[1].replace(/\*$/, '')))
    );
    for (const route of routes) {
        for (const trait of route.traits) {
            if (!bioTraits.has(trait.name)) report.push(`${title}${route.route ? `［${route.route}］` : ''}：特质「${trait.name}」不在人物词条的 baseForms 里`);
        }
    }
}

// ---------- 输出 ----------

const q = (s: string) => `'${s.replace(/'/g, "\\'")}'`;
const req = (r: ArtRequirement | null) => (r === null ? 'null' : typeof r === 'number' ? String(r) : q(r));

const lines: string[] = [
    '// 本传队友的军略成长：军略领悟顺序、各技能等级的所需等级，以及特质的习得等级。',
    '// 由 scripts/import-art-of-war-growth.ts 从成长表生成，请勿手改；表格更新后重新运行脚本。',
    '// 军略的持续、冷却与数值以军略词条为准，不在这里。',
    "import type { CharacterGrowth } from '../utils/art-of-war-growth';",
    '',
    'export const ART_OF_WAR_GROWTH: Readonly<Record<string, CharacterGrowth>> = {'
];
const slugs = Object.keys(growth);
slugs.forEach((slug, si) => {
    const { name, routes } = growth[slug];
    lines.push(`    ${slug}: {`, `        name: ${q(name)},`, '        routes: [');
    routes.forEach((route, ri) => {
        lines.push('            {');
        if (route.route) lines.push(`                route: ${q(route.route)},`);
        lines.push('                arts: [');
        route.arts.forEach((art, ai) => {
            const name = typeof art.name === 'string' ? q(art.name) : `[${art.name.map(q).join(', ')}]`;
            const note = art.note ? `, note: ${q(art.note)}` : '';
            lines.push(`                    { name: ${name}, levels: [${art.levels.map(req).join(', ')}]${note} }${ai < route.arts.length - 1 ? ',' : ''}`);
        });
        lines.push('                ],', '                traits: [');
        route.traits.forEach((t, ti) => {
            const replaces = t.replaces ? `, replaces: ${q(t.replaces)}` : '';
            lines.push(
                `                    { name: ${q(t.name)}, level: ${typeof t.level === 'number' ? t.level : q(t.level)}${replaces} }${ti < route.traits.length - 1 ? ',' : ''}`
            );
        });
        lines.push('                ]', `            }${ri < routes.length - 1 ? ',' : ''}`);
    });
    lines.push('        ]', `    }${si < slugs.length - 1 ? ',' : ''}`);
});
lines.push('};', '');

fs.writeFileSync(OUTPUT, lines.join('\n'));
console.log(`已写入 ${OUTPUT}：${slugs.length} 名人物。`);
if (report.length) {
    console.log(`\n核对发现 ${report.length} 处需要确认：`);
    for (const line of report) console.log(`  - ${line}`);
}
