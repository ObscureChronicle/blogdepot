import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blogSchema } from '../src/content-schemas.ts';
import fs from 'node:fs';
import path from 'node:path';
import { classTreeCards } from '../src/data/class-tree.ts';
import {
    checkClassTree,
    checkDisambiguation,
    checkEditionSectionTitles,
    checkFrontmatter,
    checkInternalLinks,
    checkLegacyAttributeFigure,
    checkBioGrowthRoutes,
    checkLegacyBioArtsOfWar,
    checkLegacyClassOwners,
    checkLegacyPoemLocalization,
    checkLegacyTermHeadings,
    checkFontTags,
    checkItemRelatedPeople,
    checkLegacyBioEquipments,
    checkLegacyTraitOwners,
    checkTraitLineages,
    checkTraitReplaces,
    checkTreasureEditionNames,
    checkTreasureVariants,
    contentRoute
} from '../scripts/content-checks.ts';
import { extractBaseClassRelations, type ClassRelations } from '../src/utils/class-relations.ts';

const validBlog = { title: '标题', publishDate: '2024-01-01', tags: ['diary'] };

test('checkFrontmatter: a valid entry has no findings', () => {
    assert.deepEqual(checkFrontmatter('blog', blogSchema, validBlog), []);
});

test('checkFrontmatter: schema violations are errors', () => {
    const findings = checkFrontmatter('blog', blogSchema, { tags: [] });
    assert.ok(findings.some((f) => f.level === 'error' && f.message.startsWith('[schema] title')));
});

test('checkFrontmatter: legacy singular "tag" is an error, unknown tags and extra fields are warnings', () => {
    const findings = checkFrontmatter('blog', blogSchema, { ...validBlog, tag: 'x', tags: ['不存在的标签'], extra: 1 });
    assert.deepEqual(
        findings.map((f) => f.level),
        ['error', 'warning', 'warning']
    );
});

test('contentRoute: lowercases the id and adds a trailing slash; pages live at the site root', () => {
    assert.equal(contentRoute('projects', 'stage/stage_DLC_04'), '/projects/stage/stage_dlc_04/');
    assert.equal(contentRoute('blog', 'post-1'), '/blog/post-1/');
    assert.equal(contentRoute('pages', 'about'), '/about/');
});

const routes = new Set(['/projects/trait/00_personal/', '/projects/stage/stage_dlc_04/', '/blog/post-1/']);
const page = '/projects/trait/aoshang/';

test('checkInternalLinks: relative and absolute links to existing pages pass, case-insensitively', () => {
    const raw = `<a href="../00_personal">x</a> <a href="/projects/stage/stage_DLC_04/">y</a> <a href="/blog/post-1">z</a>`;
    assert.deepEqual(checkInternalLinks(raw, page, routes), []);
});

test('checkInternalLinks: reports a link to a missing page, including escaped quotes inside JSX strings', () => {
    const raw = `introHtml={'<a href=\\"../missing\\">x</a>'}`;
    const findings = checkInternalLinks(raw, page, routes);
    assert.equal(findings.length, 1);
    assert.match(findings[0].message, /\/projects\/trait\/missing\//);
});

test('checkInternalLinks: ignores external links, anchors and paths outside /projects and /blog', () => {
    const raw = `<a href="https://example.com">a</a> <a href="#top">b</a> <a href="/tags/biography">c</a>`;
    assert.deepEqual(checkInternalLinks(raw, page, routes), []);
});

test('checkEditionSectionTitles: version headings with the right variant class pass', () => {
    const raw = [
        `<h2 class="edition-title edition-title--base">本传</h2>`,
        `<h2 class="edition-title edition-title--dlc">星命诀</h2>`,
        `<h2 class="edition-title edition-title--collab">联动</h2>`,
        `<h2  class='section-title section-title--base'>术语（本传）</h2>`,
        `<h2 class='section-title section-title--dlc'>术语（星命诀）</h2>`,
        `<h2 class='section-title'>初始设定</h2>`
    ].join('\n');
    assert.deepEqual(checkEditionSectionTitles(raw), []);
});

test('checkEditionSectionTitles: headings missing the variant class are errors', () => {
    const raw = [
        `<h2 class='edition-title'>本传</h2>`,
        `<h2 class='edition-title'>星命诀</h2>`,
        `<h2 class='section-title'>术语（本传）</h2>`,
        `<h2 class='section-title'>术语（星命诀）</h2>`
    ].join('\n');
    const findings = checkEditionSectionTitles(raw);
    assert.equal(findings.length, 4);
    assert.ok(findings.every((f) => f.level === 'error'));
    assert.ok(findings.some((f) => f.message.includes('edition-title--base')));
    assert.ok(findings.some((f) => f.message.includes('edition-title--dlc')));
    assert.ok(findings.some((f) => f.message.includes('section-title--base')));
    assert.ok(findings.some((f) => f.message.includes('section-title--dlc')));
});

test('checkEditionSectionTitles: version headings written with section-title are errors', () => {
    const raw = [
        `<h2 class='section-title section-title--base'>本传</h2>`,
        `<h2 class="section-title section-title--dlc">星命诀</h2>`,
        `<h2 class='section-title'>联动</h2>`
    ].join('\n');
    const findings = checkEditionSectionTitles(raw);
    assert.equal(findings.length, 3);
    assert.ok(findings.every((f) => f.level === 'error' && f.message.includes('应使用 edition-title')));
});

test('checkEditionSectionTitles: ignores h2 elements that are not section titles', () => {
    const raw = `<h2 class='other'>星命诀</h2>\n<h2>本传</h2>`;
    assert.deepEqual(checkEditionSectionTitles(raw), []);
});

test('checkLegacyTermHeadings: explicit h2 and Markdown headings for class terms are errors', () => {
    const raw = [
        `<h2 class='section-title section-title--base'>术语（本传）</h2>`,
        `<h2 class="section-title section-title--dlc">术语（星命诀）</h2>`,
        `## 术语（本传）`
    ].join('\n');
    const findings = checkLegacyTermHeadings(raw);
    assert.equal(findings.length, 3);
    assert.ok(findings.every((f) => f.level === 'error' && f.message.includes('terms 字段')));
});

test('checkLegacyTermHeadings: other headings and terms text are fine', () => {
    const raw = [
        `<h2 class='section-title section-title--base'>本传</h2>`,
        `<h2 class='section-title section-title--dlc'>星命诀</h2>`,
        `<ClassWiki terms={['术语性说明写进字段即可。']} />`
    ].join('\n');
    assert.deepEqual(checkLegacyTermHeadings(raw), []);
});

const bio = { id: 'bio/chendao', title: '陈到', tags: ['biography'] };
const guard = { id: 'treasure/chendao', title: '陈到', tags: ['equipment'] };
const disambiguationPage = { id: 'disambiguation/chendao', title: '陈到', tags: ['disambiguation', 'wiki-c'] };

test('checkDisambiguation: duplicated titles with a disambiguation page and no pinyin tags pass', () => {
    assert.deepEqual(checkDisambiguation([bio, guard, disambiguationPage, { id: 'bio/caocao', title: '曹操', tags: ['biography', 'wiki-c'] }]), []);
});

test('checkDisambiguation: duplicated titles without a disambiguation page warn on every entry', () => {
    const findings = checkDisambiguation([bio, guard]);
    assert.deepEqual(
        findings.map((f) => [f.id, f.level]),
        [
            ['bio/chendao', 'warning'],
            ['treasure/chendao', 'warning']
        ]
    );
});

test('checkDisambiguation: duplicated entries must not keep a pinyin index tag', () => {
    const findings = checkDisambiguation([{ ...bio, tags: ['biography', 'wiki-c'] }, guard, disambiguationPage]);
    assert.equal(findings.length, 1);
    assert.equal(findings[0].id, 'bio/chendao');
    assert.match(findings[0].message, /wiki-X/);
});

test('checkDisambiguation: a disambiguation page needs the disambiguation category tag', () => {
    const findings = checkDisambiguation([bio, guard, { ...disambiguationPage, tags: ['wiki-c'] }]);
    assert.deepEqual(
        findings.map((f) => f.id),
        ['disambiguation/chendao']
    );
});

const rel = (parents: string[], upgrades: string[]): ClassRelations => ({ parents, upgrades, condition: [] });
const sampleClasses = () =>
    new Map<string, ClassRelations>([
        ['刀兵', rel([], ['重装刀兵'])],
        ['重装刀兵', rel(['刀兵'], ['亲卫队'])],
        ['亲卫队', rel(['重装刀兵'], [])]
    ]);
const sampleCard = () => ({ root: '刀兵', mid: ['重装刀兵'], high: [{ name: '亲卫队', col: 0 }], links: [{ from: ['重装刀兵'], to: ['亲卫队'] }] });
const messages = (findings: { message: string }[]) => findings.map((f) => f.message);

test('checkClassTree: a card matching the data has no findings', () => {
    assert.deepEqual(checkClassTree([sampleCard()], sampleClasses()), []);
});

test('checkClassTree: reports asymmetric parents / upgrades', () => {
    const classes = sampleClasses();
    classes.set('亲卫队', rel([], []));
    assert.deepEqual(messages(checkClassTree([sampleCard()], classes)), ['「重装刀兵」的可转职兵种有「亲卫队」，但「亲卫队」的前置里没有「重装刀兵」']);
});

test('checkClassTree: reports relations that are not drawn and lines that are not in the data', () => {
    const undrawn = { ...sampleCard(), high: [], links: [] };
    assert.ok(messages(checkClassTree([undrawn], sampleClasses())).some((m) => m.includes('「重装刀兵 → 亲卫队」，但兵种树') && m.includes('没有画出')));

    const extra = sampleCard();
    extra.mid.push('亲卫队');
    assert.ok(messages(checkClassTree([extra], sampleClasses())).includes('兵种树「刀兵」卡片：画了「刀兵 → 亲卫队」，但兵种词条里没有这条转职关系'));
});

test('checkClassTree: reports malformed cards', () => {
    const card = {
        root: '刀兵',
        mid: ['重装刀兵'],
        high: [
            { name: '亲卫队', col: 3 },
            { name: '不存在', col: 3 }
        ],
        links: [{ from: ['刀兵'], to: ['亲卫队'] }]
    };
    const found = messages(checkClassTree([card], sampleClasses()));
    assert.ok(found.includes('兵种树「刀兵」卡片：「不存在」不是已有的兵种词条'));
    assert.ok(found.includes('兵种树「刀兵」卡片：第三行有重复的列号'));
    assert.ok(found.includes('兵种树「刀兵」卡片：「亲卫队」的列号 3 超出第二行范围'));
    assert.ok(found.includes('兵种树「刀兵」卡片：连线起点「刀兵」不在第二行'));
    assert.ok(found.includes('兵种树「刀兵」卡片：「不存在」没有任何连线'));
});

test('checkClassTree: real data — the class tree matches every class entry', () => {
    const dir = path.join(import.meta.dirname, '../src/content/projects/class');
    const classes = new Map<string, ClassRelations>();
    for (const file of fs.readdirSync(dir).filter((f) => /\.mdx?$/.test(f))) {
        const raw = fs.readFileSync(path.join(dir, file), 'utf8');
        const title = raw.match(/^title:\s*(.+?)\s*$/m)?.[1];
        if (title) classes.set(title, extractBaseClassRelations(raw));
    }
    assert.ok(classes.size > 50);
    assert.deepEqual(checkClassTree(classTreeCards, classes), []);
});

test('checkLegacyAttributeFigure: a top-level AttributeFigure prop is an error', () => {
    const findings = checkLegacyAttributeFigure(`<CharacterWiki\n  AttributeFigure={[1, 0, 0, 0, 0]}\n/>`);
    assert.equal(findings.length, 1);
    assert.ok(findings[0].level === 'error' && findings[0].message.includes('figure 字段'));
});

test('checkLegacyAttributeFigure: figure inside baseForms and dlcAttributeFigure are fine', () => {
    const raw = `<CharacterWiki\n  baseForms={[{ data: [1], figure: [1, 0, 0, 0, 0] }]}\n  dlcAttributeFigure={[0, 0, 0, 0, 0]}\n/>`;
    assert.deepEqual(checkLegacyAttributeFigure(raw), []);
});

test('checkLegacyBioArtsOfWar: a hand-written artsOfWar prop on a bio entry is an error', () => {
    const findings = checkLegacyBioArtsOfWar(`<CharacterWiki
  artsOfWar={
    [{ name: '坚壁1', learnedAt: '1' }]
  }
/>`);
    assert.equal(findings.length, 1);
    assert.ok(findings[0].level === 'error' && findings[0].message.includes('growthRoutes'));
});

test('checkLegacyBioArtsOfWar: a bio entry without artsOfWar is fine', () => {
    assert.deepEqual(
        checkLegacyBioArtsOfWar(`<CharacterWiki
  baseclass={['刀兵']}
/>`),
        []
    );
});

const growthEntry = (growth: string) => `<CharacterWiki
  baseForms={[{ data: [1, 1, 1, 1, 1], data2: [1, 1], traits: ['青徐', "豪桀*"] }]}
  growthRoutes={${growth}}
/>`;
const ARTS = new Set(['鼓舞', '霸道', '王道', '帝道']);

test('checkBioGrowthRoutes: consistent data has no findings, starred and double-quoted traits included', () => {
    const raw = growthEntry(
        `[{ arts: [{ name: '鼓舞', levels: [1] }, { name: ['霸道', '王道', '帝道'], levels: ['剧情'] }], traits: [{ name: '青徐', level: '初始' }, { name: '豪桀*', level: '初始' }] }]`
    );
    assert.deepEqual(checkBioGrowthRoutes(raw, ARTS), []);
    assert.deepEqual(checkBioGrowthRoutes('<CharacterWiki />', ARTS), []);
});

test('checkBioGrowthRoutes: malformed data and unknown arts are errors', () => {
    const bad = checkBioGrowthRoutes(growthEntry(`[{ arts: [{ name: '鼓舞', levels: ['lv1'] }], traits: [] }]`), ARTS);
    assert.equal(bad.length, 1);
    assert.ok(bad[0].level === 'error' && bad[0].message.includes('解析失败'));
    const unknown = checkBioGrowthRoutes(growthEntry(`[{ arts: [{ name: '无此军略', levels: [1] }], traits: [] }]`), ARTS);
    assert.deepEqual(unknown, [{ level: 'error', message: 'growthRoutes：军略「无此军略」没有对应的军略词条' }]);
});

test('checkBioGrowthRoutes: traits missing from baseForms and dangling replaces are warnings', () => {
    const findings = checkBioGrowthRoutes(
        growthEntry(`[
    { route: '甲路线', arts: [], traits: [{ name: '青徐', level: '初始' }] },
    { route: '乙路线', arts: [], traits: [{ name: '悬壶', level: 5, replaces: '针砭' }] }
  ]`),
        ARTS
    );
    assert.deepEqual(
        findings.map((f) => [f.level, f.message.split('：')[0]]),
        [
            ['warning', 'growthRoutes［乙路线］'],
            ['warning', 'growthRoutes［乙路线］']
        ]
    );
    assert.ok(findings[0].message.includes('悬壶') && findings[1].message.includes('针砭'));
});

const formsEntry = (growth: string) => `<CharacterWiki
  baseForms={[
    { name: '初期', data: [1, 1, 1, 1, 1], data2: [1, 1], traits: ['青徐'] },
    { name: '甲形态', data: [1, 1, 1, 1, 1], data2: [1, 1], traits: ['青徐', '明候'] },
    { name: '乙形态', data: [1, 1, 1, 1, 1], data2: [1, 1], traits: ['青徐', '长驱*'] }
  ]}
  growthRoutes={${growth}}
/>`;
const formRoute = (route: string, form: string | null, traits: string[]) =>
    `{ route: '${route}', ${form ? `form: '${form}', ` : ''}arts: [], traits: [${traits.map((t) => `{ name: '${t}', level: 1 }`).join(', ')}] }`;

test('checkBioGrowthRoutes: routes linked to forms are checked against that form only', () => {
    const ok = formsEntry(`[${formRoute('甲路线', '甲形态', ['青徐', '明候'])}, ${formRoute('乙路线', '乙形态', ['青徐', '长驱*'])}]`);
    assert.deepEqual(checkBioGrowthRoutes(ok, ARTS), []);
    // 明候在甲形态、不在乙形态：按形态校验时两个方向都报
    const swapped = checkBioGrowthRoutes(
        formsEntry(`[${formRoute('甲路线', '甲形态', ['青徐', '明候'])}, ${formRoute('乙路线', '乙形态', ['青徐', '明候'])}]`),
        ARTS
    );
    assert.deepEqual(
        swapped.map((f) => [f.level, f.message]),
        [
            ['warning', 'growthRoutes［乙路线］：特质「明候」不在形态「乙形态」的 traits 里'],
            ['warning', 'growthRoutes［乙路线］：形态「乙形态」的特质「长驱」没有写习得等级']
        ]
    );
});

test('checkBioGrowthRoutes: unknown or duplicated forms are errors, a missing form is a warning', () => {
    const unknown = checkBioGrowthRoutes(formsEntry(`[${formRoute('甲路线', '丙形态', ['青徐'])}, ${formRoute('乙路线', '乙形态', ['青徐', '长驱'])}]`), ARTS);
    assert.deepEqual(unknown, [{ level: 'error', message: 'growthRoutes［甲路线］：form「丙形态」不是 baseForms 里的形态名' }]);
    const duplicated = checkBioGrowthRoutes(
        formsEntry(`[${formRoute('甲路线', '乙形态', ['青徐', '长驱'])}, ${formRoute('乙路线', '乙形态', ['青徐', '长驱'])}]`),
        ARTS
    );
    assert.deepEqual(duplicated, [{ level: 'error', message: 'growthRoutes［乙路线］：form「乙形态」已对应另一条路线' }]);
    const missing = checkBioGrowthRoutes(
        formsEntry(`[${formRoute('甲路线', '甲形态', ['青徐', '明候'])}, ${formRoute('乙路线', null, ['青徐', '长驱'])}]`),
        ARTS
    );
    assert.deepEqual(
        missing.map((f) => f.level),
        ['warning']
    );
    assert.ok(missing[0].message.includes('应写 form'));
});

test('checkLegacyTraitOwners: hand-written baseOwner / dlcOwner on a trait entry is an error', () => {
    const findings = checkLegacyTraitOwners(`<TraitWiki\n  level={3}\n  dlcOwner={[ '关羽' ]}\n/>`);
    assert.equal(findings.length, 1);
    assert.ok(findings[0].level === 'error' && findings[0].message.includes('自动生成'));
});

test('checkLegacyTraitOwners: a trait entry without owner props is fine', () => {
    assert.deepEqual(checkLegacyTraitOwners(`<TraitWiki\n  level={3}\n  dlcDescription={'x'}\n/>`), []);
});

test('checkLegacyClassOwners: hand-written baseOwner / dlcOwner on a class entry is an error', () => {
    const findings = checkLegacyClassOwners(`<ClassWiki\n  upgrades={[]}\n  baseOwner={['张郃']}\n/>`);
    assert.equal(findings.length, 1);
    assert.ok(findings[0].level === 'error' && findings[0].message.includes('baseclass'));
});

test('checkLegacyClassOwners: collabOwner is still hand-written and fine', () => {
    assert.deepEqual(checkLegacyClassOwners(`<ClassWikiPlus\n  collabOwner={['李典']}\n/>`), []);
});

test('checkTreasureVariants: variants mixed with a non-empty description or equipment are errors', () => {
    const raw = `<EquipmentWiki\n  baseDescription={'诗'}\n  baseEquipment={{ base: { 武勇: '+3' } }}\n  baseVariants={[{ description: 'a', equipment: {} }]}\n/>`;
    const findings = checkTreasureVariants(raw);
    assert.equal(findings.length, 1);
    assert.ok(findings[0].level === 'error' && findings[0].message.includes('baseVariants'));
});

test('checkTreasureVariants: empty placeholders and the other edition are fine', () => {
    const raw = `<EquipmentWiki\n  baseVariants={[{ description: 'a', equipment: {} }]}\n  dlcDescription={'诗'}\n  dlcEquipment={{ base: { 武勇: '+3' } }}\n/>`;
    assert.deepEqual(checkTreasureVariants(raw), []);
    assert.deepEqual(checkTreasureVariants(`<EquipmentWiki\n  dlcVariants={[]}\n  dlcDescription={''}\n  dlcEquipment={{}}\n/>`), []);
});

test('checkLegacyPoemLocalization: the old per-entry field is an error, per-poem fields are fine', () => {
    assert.equal(checkLegacyPoemLocalization(`  poemLocalization={{ hant: '', ja: '', en: '' }}`).length, 1);
    assert.deepEqual(checkLegacyPoemLocalization(`  baseLocalization={{ hant: '', ja: '', en: '' }}\n  localization: { hant: '', ja: '', en: '' },`), []);
});

test('checkTreasureVariants: entries without variants are fine', () => {
    assert.deepEqual(checkTreasureVariants(`<EquipmentWiki\n  baseDescription={'诗'}\n/>`), []);
});

test('checkLegacyBioEquipments: hand-written equipments on a bio entry is an error', () => {
    const findings = checkLegacyBioEquipments(`<CharacterWiki\n  equipments={['倚天']}\n/>`);
    assert.equal(findings.length, 1);
    assert.ok(findings[0].level === 'error' && findings[0].message.includes('relatedPeople'));
    assert.deepEqual(checkLegacyBioEquipments(`<CharacterWiki\n  initialEquipments={['倚天']}\n/>`), []);
});

test('checkItemRelatedPeople: an owner repeated in relatedPeople is an error, resolving aliases', () => {
    const map = { '韩荀（韩猛）': '/projects/bio/hanxun/', 韩荀: '/projects/bio/hanxun/', 韩猛: '/projects/bio/hanxun/', 曹操: '/projects/bio/caocao/' };
    const findings = checkItemRelatedPeople(`<EquipmentWiki\n  dlcOwner={['韩荀']}\n  relatedPeople={['韩猛', '曹操']}\n/>`, map);
    assert.deepEqual(
        findings.map((f) => f.level),
        ['error']
    );
    assert.ok(findings[0].message.includes('韩猛'));
});

test('checkItemRelatedPeople: a name without a bio entry is a warning', () => {
    const findings = checkItemRelatedPeople(`<EquipmentWiki\n  relatedPeople={['无名氏']}\n/>`, {});
    assert.equal(findings.length, 1);
    assert.equal(findings[0].level, 'warning');
});

test('checkFontTags: any <font> is an error, the replacement classes are fine', () => {
    const findings = checkFontTags('<font color=\'red\'>小心</font>，<FONT color="grey">注</FONT>');
    assert.equal(findings.length, 1);
    assert.equal(findings[0].level, 'error');
    assert.match(findings[0].message, /2 处 <font>/);
    assert.deepEqual(checkFontTags('<span class="zhupi">小心</span><span class="jiazhu">注</span>'), []);
});

test('checkTreasureEditionNames: 两项都写且不同不报，只写一项报错，相同提示', () => {
    assert.deepEqual(
        checkTreasureEditionNames(`<EquipmentWiki
  baseName={'丈八蛇矛'}
  dlcName={'蛇矛'}
/>`),
        []
    );
    assert.deepEqual(
        checkTreasureEditionNames(`<EquipmentWiki
  baseDescription={'诗'}
/>`),
        []
    );
    const missing = checkTreasureEditionNames(`<EquipmentWiki
  baseName={'丈八蛇矛'}
/>`);
    assert.ok(missing.length === 1 && missing[0].level === 'error');
    const empty = checkTreasureEditionNames(`<EquipmentWiki
  baseName={'丈八蛇矛'}
  dlcName={''}
/>`);
    assert.ok(empty.length === 1 && empty[0].level === 'error');
    const same = checkTreasureEditionNames(`<EquipmentWiki
  baseName={'蛇矛'}
  dlcName={'蛇矛'}
/>`);
    assert.ok(same.length === 1 && same[0].level === 'warning');
});

const lineageProps = (lineage?: string, rank?: number) => ({ hasLineage: lineage !== undefined, hasRank: rank !== undefined, lineage, rank });
const lineageEntry = (title: string, base = lineageProps(), dlc = lineageProps(), regional = false) => ({ file: `${title}.mdx`, title, base, dlc, regional });

test('checkTraitLineages: 成对的族与档位没有问题，登记未使用的族提示', () => {
    const findings = checkTraitLineages(
        [lineageEntry('当先', lineageProps('高义系', 1)), lineageEntry('侠气', lineageProps('高义系', 2))],
        ['高义系', '回天系']
    );
    assert.deepEqual(
        findings.map((f) => [f.level, f.message]),
        [['warning', '谱系「回天系」已登记，但没有特性词条使用']]
    );
});

test('checkTraitLineages: 只写一个参数、族未登记、地域特性写了谱系都报错', () => {
    const findings = checkTraitLineages(
        [lineageEntry('当先', lineageProps('高义系', undefined)), lineageEntry('巴蜀', lineageProps('未登记系', 1), lineageProps(), true)],
        ['高义系']
    );
    assert.deepEqual(
        findings.filter((f) => f.level === 'error').map((f) => f.level),
        ['error', 'error', 'error']
    );
    assert.ok(findings.some((f) => f.message.includes('成对出现')));
    assert.ok(findings.some((f) => f.message.includes('未登记')));
    assert.ok(findings.some((f) => f.message.includes('地域特性')));
});

test('checkTraitLineages: 同族档位重复或缺号报错，单成员族提示', () => {
    const findings = checkTraitLineages(
        [
            lineageEntry('甲', lineageProps('回天系', 1)),
            lineageEntry('乙', lineageProps('回天系', 1)),
            lineageEntry('丙', lineageProps('回天系', 3)),
            lineageEntry('丁', lineageProps('金汤系', 1))
        ],
        ['回天系', '金汤系']
    );
    assert.ok(findings.some((f) => f.level === 'error' && f.message.includes('档位 1 重复')));
    assert.ok(findings.some((f) => f.level === 'error' && f.message.includes('缺档位 2')));
    assert.deepEqual(
        findings.filter((f) => f.level === 'warning').map((f) => f.message),
        ['谱系「金汤系」只有一个成员（丁），确认是否需要补全档位']
    );
});

test('checkTraitReplaces: 同族且新档高于旧档通过，跨族或档位没有提高报错', () => {
    const lineages = { 针砭: { lineage: '回天系', rank: 1 }, 悬壶: { lineage: '回天系', rank: 2 }, 铁壁: { lineage: '金汤系', rank: 1 } };
    assert.deepEqual(checkTraitReplaces([{ file: 'a', owner: '韩来', name: '悬壶', replaces: '针砭' }], lineages), []);
    const cross = checkTraitReplaces([{ file: 'a', owner: '甲', name: '铁壁', replaces: '针砭' }], lineages);
    assert.equal(cross.length, 1);
    assert.ok(cross[0].level === 'error' && cross[0].message.includes('跨族'));
    const lower = checkTraitReplaces([{ file: 'a', owner: '甲', name: '针砭', replaces: '悬壶' }], lineages);
    assert.equal(lower.length, 1);
    assert.ok(lower[0].level === 'error' && lower[0].message.includes('没有提高'));
});

test('checkTraitReplaces: 任何一侧没有谱系时只提示，不算错误', () => {
    const findings = checkTraitReplaces([{ file: 'a', owner: '夏侯玄', name: '玄音', replaces: '名士' }], {});
    assert.equal(findings.length, 1);
    assert.ok(findings[0].level === 'warning' && findings[0].message.includes('无法校验'));
});
