/**
 * 人物姓氏一览数据源（构建时计算）
 *
 * 用 Vite 的 import.meta.glob 以 ?raw 方式读取 bio 目录下全部人物词条，交给 surname-parser.ts
 * 识别姓氏并分组，同时输出扫描报告。不手工维护姓氏名单。
 */
import { buildSurnameData, type SurnameData } from './surname-parser';

const rawFiles = import.meta.glob('../content/projects/bio/*.mdx', {
    query: '?raw',
    import: 'default',
    eager: true
}) as Record<string, string>;

const data = buildSurnameData(rawFiles);

export function getSurnameData(): SurnameData {
    return data;
}

const { report, groups, noSurname } = data;
const surnameCount = groups.reduce((sum, group) => sum + group.surnames.length, 0);
console.log(
    `[surname] 扫描 ${report.fileCount} 个人物文件，识别 ${surnameCount} 个姓、${report.people} 人（无姓氏 ${noSurname.length} 人）；` +
        `未识别 ${report.unresolved.length} 个，跳过 ${report.skipped.length} 个。`
);
if (report.unresolved.length > 0) {
    console.log(`[surname] 未识别明细: ${JSON.stringify(report.unresolved)}`);
}
if (report.skipped.length > 0) {
    console.log(`[surname] 跳过明细: ${JSON.stringify(report.skipped)}`);
}
