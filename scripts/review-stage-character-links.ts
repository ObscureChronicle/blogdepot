// 列出关卡正文里会自动加链接的人名及其前后文，用来人工核对误判（误判登记在 src/data/stage-name-false-hits.ts）。
// 直接处理 MDX 原文（近似：攻略注解按 <details class="stage-guide"> 处理），与页面上的结果基本一致。
// 用法：node scripts/review-stage-character-links.ts [关卡 slug 前缀，如 stage_05]
import fs from 'node:fs';
import path from 'node:path';
import { STAGE_NAME_FALSE_HITS } from '../src/data/stage-name-false-hits.ts';
import { linkCharacters } from '../src/utils/stage-content.ts';
import { buildWikiLinkMaps } from '../src/utils/wiki-link-parser.ts';

const root = path.resolve(import.meta.dirname, '..');
const projects = path.join(root, 'src/content/projects');
const bioDir = path.join(projects, 'bio');
const stageDir = path.join(projects, 'stage');
const prefix = process.argv[2] ?? '';

const rawFiles = Object.fromEntries(fs.readdirSync(bioDir).map((file) => [`projects/bio/${file}`, fs.readFileSync(path.join(bioDir, file), 'utf8')]));
const characters = buildWikiLinkMaps(rawFiles).maps.character;
const names = Object.keys(characters);
const character = (name: string) => characters[name] ?? null;

const CONTEXT = 4;
let total = 0;
for (const file of fs.readdirSync(stageDir).filter((f) => f.endsWith('.mdx') && f.startsWith(prefix))) {
    const raw = fs.readFileSync(path.join(stageDir, file), 'utf8');
    const body = raw
        .replace(/^---[\s\S]*?---/, '')
        .replace(/^import .*$/gm, '')
        .replace(/<StageGuide\b[^>]*>/g, '<details class="stage-guide">')
        .replace(/<\/StageGuide>/g, '</details>')
        // 已有的链接里的人名会计入区块；这里只看新加的链接，先给原有链接打上记号
        .replace(/<a /g, '<a data-existing ');
    const linked = linkCharacters(body, { names, character, falseHits: STAGE_NAME_FALSE_HITS });
    const plain = linked.replace(/<a href="[^"]*">([^<]*)<\/a>/g, '\u0001$1\u0002').replace(/<[^>]*>/g, '');
    const hits = [...plain.matchAll(/\u0001([^\u0002]*)\u0002/g)].map((m) => {
        const before = plain.slice(Math.max(0, m.index - CONTEXT), m.index).replace(/[\u0001\u0002\s]/g, '');
        const after = plain.slice(m.index + m[0].length, m.index + m[0].length + CONTEXT).replace(/[\u0001\u0002\s]/g, '');
        return `${before}［${m[1]}］${after}`;
    });
    total += hits.length;
    console.log(`\n## ${file}（${hits.length}）`);
    console.log(hits.join('\n'));
}
console.log(`\n共 ${total} 处`);
