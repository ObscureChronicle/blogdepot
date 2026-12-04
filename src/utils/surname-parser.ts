/**
 * 人物姓氏一览的解析逻辑（纯函数）
 *
 * 从人物 MDX 原文的 nameTableData 识别姓氏：英文名（name.english）按空格切出的第一段是姓的拼写，
 * 再用 pinyin-pro 的姓氏模式逐字拼出中文名（name.simplified）的前缀与之比对，定出姓有几个字。
 * 姓按汉字分组，同音不同字的姓（程 / 成、刘 / 留）自然分开；多音姓（单、乐、区）靠姓氏模式读对。
 * 英文名没有空格的人物（轲比能、蹋顿等）和 NO_SURNAME 里的诨号归入「无姓氏」。
 * 不依赖 import.meta.glob，可以直接用 node:test 测试；读取文件的部分在 surname-data.ts。
 */
import { pinyin } from 'pinyin-pro';
import { comparePinyin, pinyinKey } from './sort-by-pinyin.ts';
import { isOverviewPage } from './wiki-link-parser.ts';

/** 英文名能切出姓、但实际是诨号的人物（按 name.simplified 登记），归入「无姓氏」 */
export const NO_SURNAME = new Set(['青牛角', '左髭丈八']);

export interface SurnamePerson {
    /** 显示名：frontmatter title */
    name: string;
    /** 人物词条地址，带结尾斜杠 */
    href: string;
}

export interface SurnameEntry {
    /** 姓（汉字） */
    surname: string;
    /** 带声调的读音，如「Xiàhóu」；取自 namePronunciation.simplified */
    reading: string;
    people: SurnamePerson[];
}

export interface SurnameGroup {
    /** 拼音首字母（大写） */
    initial: string;
    surnames: SurnameEntry[];
}

export interface SurnameReport {
    fileCount: number;
    people: number;
    /** 有 english 姓、却没有任何中文前缀能对上的词条 */
    unresolved: { file: string; simplified: string; english: string }[];
    /** 缺少 nameTableData.name 的词条 */
    skipped: { file: string; reason: string }[];
}

export interface SurnameData {
    groups: SurnameGroup[];
    noSurname: SurnamePerson[];
    report: SurnameReport;
}

export interface NameData {
    title: string;
    simplified: string;
    english: string;
    /** namePronunciation.simplified，可能为空 */
    pronunciation: string;
}

/** 取 `<key>: { ... }` 对象字面量里某个字段的字符串值 */
function fieldIn(block: string, field: string): string {
    const match = block.match(new RegExp(`\\b${field}:\\s*(['"])(.*?)\\1`));
    return match ? match[2].trim() : '';
}

function objectBlock(raw: string, key: string): string {
    const match = raw.match(new RegExp(`\\b${key}:\\s*\\{([^}]*)\\}`));
    return match ? match[1] : '';
}

/** 从人物 MDX 原文取 title 与 nameTableData 的名字、读音；没有 nameTableData.name 时返回 null */
export function extractNameData(raw: string): NameData | null {
    const tableStart = raw.indexOf('nameTableData={{');
    if (tableStart === -1) return null;
    const table = raw.slice(tableStart);
    const name = objectBlock(table, 'name');
    const simplified = fieldIn(name, 'simplified');
    if (!simplified) return null;
    const titleMatch = raw.match(/^title:\s*(.+)\s*$/m);
    const title = titleMatch ? titleMatch[1].trim().replace(/^['"]|['"]$/g, '') : '';
    return {
        title: title || simplified,
        simplified,
        english: fieldIn(name, 'english'),
        pronunciation: fieldIn(objectBlock(table, 'namePronunciation'), 'simplified')
    };
}

/** 拼写归一：去声调符号、ü/v 记作 u、只留小写字母 */
function normalizeSpelling(text: string): string {
    return text
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/v/g, 'u')
        .replace(/[^a-z]/g, '');
}

/** 姓氏模式下的无声调拼写（「单」→ shan、「乐」→ yue） */
function surnameSpelling(text: string): string {
    return normalizeSpelling(pinyin(text, { surname: 'head', toneType: 'none', type: 'array' }).join(''));
}

export type SurnameSplit = { kind: 'surname'; surname: string } | { kind: 'none' } | { kind: 'unresolved' };

/** 按英文名的第一段定出中文名里姓的长度 */
export function splitSurname(simplified: string, english: string): SurnameSplit {
    const parts = english.trim().split(/\s+/);
    if (parts.length < 2 || NO_SURNAME.has(simplified)) return { kind: 'none' };
    const target = normalizeSpelling(parts[0]);
    const chars = [...simplified];
    // 至少给名留一个字
    for (let length = 1; length < chars.length; length++) {
        const prefix = chars.slice(0, length).join('');
        if (surnameSpelling(prefix) === target) return { kind: 'surname', surname: prefix };
    }
    return { kind: 'unresolved' };
}

/** 读音首字母大写（pinyin-pro 兜底时用） */
function capitalize(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

/** 姓的带调读音兜底：拿不到 namePronunciation 时用 pinyin-pro 的姓氏模式 */
function fallbackReading(surname: string): string {
    return capitalize(pinyin(surname, { surname: 'all', type: 'array' }).join(''));
}

/** 姓的排序键：姓氏模式的数字声调拼音（「石」shi2、「史」shi3），使同音姓按声调排列 */
function surnameSortKey(surname: string): string {
    return pinyin(surname, { surname: 'all', toneType: 'num', type: 'array' }).join(' ');
}

function mostCommon(values: string[]): string {
    const counts = new Map<string, number>();
    for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
    let best = '';
    let bestCount = 0;
    for (const [value, count] of counts) {
        if (count > bestCount) {
            best = value;
            bestCount = count;
        }
    }
    return best;
}

function sortPeople(people: SurnamePerson[]): SurnamePerson[] {
    return people
        .map((person) => ({ person, key: pinyinKey(person.name) }))
        .sort((a, b) => comparePinyin(a.key, b.key) || a.person.name.localeCompare(b.person.name))
        .map(({ person }) => person);
}

/**
 * 由 bio 目录 MDX 原文生成姓氏分组与扫描报告。
 * @param rawFiles 文件路径 → MDX 原文（路径只用来取 slug）
 */
export function buildSurnameData(rawFiles: Record<string, string>): SurnameData {
    const report: SurnameReport = { fileCount: 0, people: 0, unresolved: [], skipped: [] };
    const bySurname = new Map<string, { people: SurnamePerson[]; readings: string[] }>();
    const noSurname: SurnamePerson[] = [];

    for (const [path, raw] of Object.entries(rawFiles)) {
        const fileName = path.split('/').pop() ?? path;
        const slug = fileName.replace(/\.mdx$/, '');
        if (isOverviewPage(slug)) continue;
        report.fileCount++;

        const data = extractNameData(raw);
        if (!data) {
            report.skipped.push({ file: fileName, reason: '缺少 nameTableData.name.simplified' });
            continue;
        }
        const person: SurnamePerson = { name: data.title, href: `/projects/bio/${slug}/` };
        const split = splitSurname(data.simplified, data.english);
        if (split.kind === 'unresolved') {
            report.unresolved.push({ file: fileName, simplified: data.simplified, english: data.english });
            continue;
        }
        report.people++;
        if (split.kind === 'none') {
            noSurname.push(person);
            continue;
        }
        const entry = bySurname.get(split.surname) ?? { people: [], readings: [] };
        entry.people.push(person);
        const reading = data.pronunciation.trim().split(/\s+/)[0];
        // 读音的拼写要与姓对得上，避免把名字的读音当成姓的
        if (reading && normalizeSpelling(reading) === surnameSpelling(split.surname)) entry.readings.push(reading);
        bySurname.set(split.surname, entry);
    }

    const entries = [...bySurname]
        .map(([surname, { people, readings }]) => ({
            entry: { surname, reading: mostCommon(readings) || fallbackReading(surname), people: sortPeople(people) },
            key: surnameSortKey(surname)
        }))
        .sort((a, b) => comparePinyin(a.key, b.key) || a.entry.surname.localeCompare(b.entry.surname, 'zh-Hans-CN'));

    const groups: SurnameGroup[] = [];
    for (const { entry, key } of entries) {
        const initial = key.charAt(0).toUpperCase();
        const last = groups[groups.length - 1];
        if (last && last.initial === initial) last.surnames.push(entry);
        else groups.push({ initial, surnames: [entry] });
    }

    return { groups, noSurname: sortPeople(noSurname), report };
}
