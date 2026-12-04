import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { buildSurnameData, extractNameData, splitSurname } from '../src/utils/surname-parser.ts';

// 拼一份最小的人物 MDX：frontmatter + nameTableData 的 name / namePronunciation
function mdx(title: string, simplified: string, english: string, pronunciation = '') {
    return `---
title: ${title}
tags:
  - biography
---

<BiographyLayout
  nameTableData={{
  name: {
    simplified: '${simplified}',
    traditional: '${simplified}',
    english: '${english}'
  },
  namePronunciation: {
    simplified: '${pronunciation}',
    english: "x"
  },
  styledName: {
    simplified: '字',
    english: 'Zi'
  }
  }}
/>
`;
}

const path = (slug: string) => `../content/projects/bio/${slug}.mdx`;

test('extractNameData: reads title, name and pronunciation, not styledName', () => {
    assert.deepEqual(extractNameData(mdx('夏侯惇', '夏侯惇', 'Xiahou Dun', 'Xiàhóu Dūn')), {
        title: '夏侯惇',
        simplified: '夏侯惇',
        english: 'Xiahou Dun',
        pronunciation: 'Xiàhóu Dūn'
    });
    assert.equal(extractNameData('---\ntitle: 无表\n---\n'), null);
});

test('splitSurname: single and compound surnames follow the english split', () => {
    assert.deepEqual(splitSurname('张飞', 'Zhang Fei'), { kind: 'surname', surname: '张' });
    assert.deepEqual(splitSurname('夏侯惇', 'Xiahou Dun'), { kind: 'surname', surname: '夏侯' });
    assert.deepEqual(splitSurname('诸葛亮', 'Zhuge Liang'), { kind: 'surname', surname: '诸葛' });
    assert.deepEqual(splitSurname('挛鞮呼厨泉', 'Luandi Huchuquan'), { kind: 'surname', surname: '挛鞮' });
    assert.deepEqual(splitSurname('司马懿', 'Sima Yi'), { kind: 'surname', surname: '司马' });
});

test('splitSurname: polyphonic surnames use surname readings', () => {
    assert.deepEqual(splitSurname('单经', 'Shan Jing'), { kind: 'surname', surname: '单' });
    assert.deepEqual(splitSurname('乐进', 'Yue Jin'), { kind: 'surname', surname: '乐' });
    assert.deepEqual(splitSurname('区星', 'Ou Xing'), { kind: 'surname', surname: '区' });
});

test('splitSurname: ü spellings and tone marks are normalized', () => {
    assert.deepEqual(splitSurname('吕布', 'Lü Bu'), { kind: 'surname', surname: '吕' });
    assert.deepEqual(splitSurname('吕布', 'Lv Bu'), { kind: 'surname', surname: '吕' });
    assert.deepEqual(splitSurname('吕布', 'Lǚ Bù'), { kind: 'surname', surname: '吕' });
});

test('splitSurname: unspaced names and listed nicknames have no surname; mismatches are unresolved', () => {
    assert.deepEqual(splitSurname('轲比能', 'Kebineng'), { kind: 'none' });
    assert.deepEqual(splitSurname('青牛角', 'Qingniu Jiao'), { kind: 'none' });
    assert.deepEqual(splitSurname('左髭丈八', 'Zuozi Zhangba'), { kind: 'none' });
    assert.deepEqual(splitSurname('张飞', 'Liu Bei'), { kind: 'unresolved' });
});

test('buildSurnameData: groups by character, separates homophones, sorts by pinyin and tone', () => {
    const { groups, noSurname, report } = buildSurnameData({
        [path('chengyu')]: mdx('程昱', '程昱', 'Cheng Yu', 'Chéng Yù'),
        [path('chenggongying')]: mdx('成公英', '成公英', 'Chenggong Ying', 'Chénggōng Yīng'),
        [path('chengyi')]: mdx('成宜', '成宜', 'Cheng Yi', 'Chéng Yí'),
        [path('shixie')]: mdx('士燮', '士燮', 'Shi Xie', 'Shì Xiè'),
        [path('shibao')]: mdx('石苞', '石苞', 'Shi Bao', 'Shí Bāo'),
        [path('caocao')]: mdx('曹操', '曹操', 'Cao Cao', 'Cáo Cāo'),
        [path('caopi')]: mdx('曹丕', '曹丕', 'Cao Pi', 'Cáo Pī'),
        [path('kebineng')]: mdx('轲比能', '轲比能', 'Kebineng', 'Kēbǐnéng'),
        [path('kehui')]: mdx('柯回（姚柯回）', '姚柯回', 'Yao Kehui', 'Yáo Kēhuí'),
        [path('00_overview')]: mdx('总览', '总览', 'Zong Lan')
    });

    assert.deepEqual(
        groups.map((group) => [group.initial, group.surnames.map((entry) => entry.surname)]),
        [
            ['C', ['曹', '成', '程', '成公']],
            ['S', ['石', '士']],
            ['Y', ['姚']]
        ]
    );
    const cao = groups[0].surnames[0];
    assert.equal(cao.reading, 'Cáo');
    assert.deepEqual(cao.people, [
        { name: '曹操', href: '/projects/bio/caocao/' },
        { name: '曹丕', href: '/projects/bio/caopi/' }
    ]);
    // title 与 simplified 不同时按 simplified 取姓，显示 title
    assert.deepEqual(groups[2].surnames[0].people, [{ name: '柯回（姚柯回）', href: '/projects/bio/kehui/' }]);
    assert.deepEqual(noSurname, [{ name: '轲比能', href: '/projects/bio/kebineng/' }]);
    assert.deepEqual(report, { fileCount: 9, people: 9, unresolved: [], skipped: [] });
});

test('buildSurnameData: falls back to pinyin-pro reading when pronunciation is missing', () => {
    const { groups } = buildSurnameData({ [path('shanjing')]: mdx('单经', '单经', 'Shan Jing') });
    assert.equal(groups[0].surnames[0].reading, 'Shàn');
});

test('every real bio entry gets a surname or lands in the no-surname group', () => {
    const dir = new URL('../src/content/projects/bio/', import.meta.url);
    const rawFiles: Record<string, string> = {};
    for (const file of readdirSync(dir).filter((name) => name.endsWith('.mdx'))) {
        rawFiles[path(file.replace(/\.mdx$/, ''))] = readFileSync(new URL(file, dir), 'utf8');
    }
    const { report } = buildSurnameData(rawFiles);
    assert.deepEqual(report.unresolved, [], '英文名与中文名对不上的人物词条');
    assert.deepEqual(report.skipped, [], '缺少 nameTableData.name 的人物词条');
});
