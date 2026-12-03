import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { colorSides, countStageGuides, enhanceStageHtml, formatRosters, linkCharacters, linkLootItems, linkRosterNames } from '../src/utils/stage-content.ts';

const characters: Record<string, string> = { 廖豪: '/projects/bio/liaohao/', 荀彧: '/projects/bio/xunyu/', 李严: '/projects/bio/liyan/', 沮授: '/projects/bio/jushou/' };
const items: Record<string, string> = { 太平清领书: '/projects/treasure/taipingqinglingshu/', 铜剑: '/projects/weapon/tongjian/', 鼓: '/projects/item/gu/' };
const character = (name: string) => characters[name] ?? null;
const item = (name: string) => items[name] ?? null;

describe('linkRosterNames', () => {
    it('links names, keeps notes after a name and drops the trailing 。', () => {
        assert.equal(
            linkRosterNames('廖豪、枣祗、李严（若在队）。', character),
            '<a href="/projects/bio/liaohao/">廖豪</a>、枣祗、<a href="/projects/bio/liyan/">李严</a>（若在队）'
        );
        assert.equal(linkRosterNames('廖豪、沮授，且仅此二人出击。', character), '<a href="/projects/bio/liaohao/">廖豪</a>、<a href="/projects/bio/jushou/">沮授</a>，且仅此二人出击');
        assert.equal(linkRosterNames('在队全员。', character), '在队全员');
    });

    it('leaves text with markup untouched', () => {
        assert.equal(linkRosterNames('<a href="/x/">廖豪</a>。', character), '<a href="/x/">廖豪</a>');
    });
});

describe('formatRosters', () => {
    it('merges adjacent roster paragraphs into one list and keeps their order', () => {
        const html = '<p>前文</p>\n<p>【强制出击】廖豪、荀彧。</p>\n<p>【助战军】曹操。</p>\n<p>后文</p>';
        assert.equal(
            formatRosters(html, character),
            '<p>前文</p>\n<dl class="stage-roster not-prose">' +
                '<div class="stage-roster__row"><dt>强制出击</dt><dd><a href="/projects/bio/liaohao/">廖豪</a>、<a href="/projects/bio/xunyu/">荀彧</a></dd></div>' +
                '<div class="stage-roster__row"><dt>助战军</dt><dd>曹操</dd></div></dl>\n<p>后文</p>'
        );
    });

    it('ignores other bracket labels and labels not at the paragraph start', () => {
        const html = '<p>【郭图线】廖豪。</p><p>本关【强制出击】廖豪。</p>';
        assert.equal(formatRosters(html, character), html);
    });
});

describe('linkLootItems', () => {
    it('links item names after 获得, with or without a kind word', () => {
        assert.equal(
            linkLootItems('<p>击退贼兵主队，获得宝物【太平清领书】。击退於夫罗，获得武器【铜剑】。获得两支【鼓】。</p>', item),
            '<p>击退贼兵主队，获得宝物【<a href="/projects/treasure/taipingqinglingshu/">太平清领书</a>】。击退於夫罗，获得武器【<a href="/projects/weapon/tongjian/">铜剑</a>】。获得两支【<a href="/projects/item/gu/">鼓</a>】。</p>'
        );
    });

    it('leaves unknown names, non-loot brackets, existing links and attributes alone', () => {
        const html = [
            '<p>获得宝物【不存在】。装备【铜剑】。</p>',
            '<a href="/a/">获得【铜剑】</a>',
            '<span title="获得【铜剑】">x</span>',
            '<p>获得金钱，【铜剑】</p>'
        ].join('');
        assert.equal(linkLootItems(html, item), html);
    });
});

describe('colorSides', () => {
    const names = new Set(['张邈', '陈宫', '袁术', '于禁', '夏侯渊', '李典', '州泰', '邓艾', '刘陶']);
    const isCharacter = (name: string) => names.has(name);

    it('colors the side term and known names, using base colors', () => {
        assert.equal(
            colorSides('<p>张邈、陈宫作为友军登场，袁术军、於夫罗作为敌军登场。</p>', 'base', isCharacter),
            '<p><span class="side-green">张邈</span>、<span class="side-green">陈宫</span>作为<span class="side-green">友军</span>登场，' +
                '<span class="side-red">袁术军</span>、於夫罗作为<span class="side-red">敌军</span>登场。</p>'
        );
    });

    it('uses the 星命诀 palette: player red, ally yellow, enemy blue', () => {
        assert.equal(
            colorSides('<p>刘陶变更为盟军，邓艾作为敌军到达，李典作为我军出击。</p>', 'dlc', isCharacter),
            '<p><span class="side-yellow">刘陶</span>变更为<span class="side-yellow">盟军</span>，<span class="side-blue">邓艾</span>作为<span class="side-blue">敌军</span>到达，' +
                '<span class="side-red">李典</span>作为<span class="side-red">我军</span>出击。</p>'
        );
    });

    it('strips locations and leading words, keeps names starting with 于', () => {
        assert.equal(
            colorSides('<p>夏侯渊、于禁作为友军出击；邓艾、州泰于上方作为敌军登场；第12回合李典作为敌援军登场</p>', 'base', isCharacter),
            '<p><span class="side-green">夏侯渊</span>、<span class="side-green">于禁</span>作为<span class="side-green">友军</span>出击；' +
                '<span class="side-red">邓艾</span>、<span class="side-red">州泰</span>于上方作为<span class="side-red">敌军</span>登场；' +
                '第12回合<span class="side-red">李典</span>作为<span class="side-red">敌援军</span>登场</p>'
        );
    });

    it('skips negated phrases', () => {
        const html = '<p>张邈、陈宫不再作为助战军参战；则李典不会作为敌军出现</p>';
        assert.equal(colorSides(html, 'base', isCharacter), html);
    });

    it('leaves unknown units, ambiguous terms, links and attributes alone', () => {
        const html = '<p>敌骑兵队于左侧作为援军登场，马超作为伏兵出击。</p><a href="/x/">张邈作为友军</a><span title="陈宫作为敌军">x</span>';
        assert.equal(colorSides(html, 'base', isCharacter), html);
        assert.equal(
            colorSides('<p>敌骑兵队于左侧作为敌军登场</p>', 'base', isCharacter),
            '<p>敌骑兵队于左侧作为<span class="side-red">敌军</span>登场</p>'
        );
    });
});

describe('linkCharacters', () => {
    const people: Record<string, string> = { ...characters, 法正: '/projects/bio/fazheng/', 郭图: '/projects/bio/guotu/', 於夫罗: '/projects/bio/yufuluo/', 夫罗: '/x/' };
    const options = { names: Object.keys(people), character: (name: string) => people[name] ?? null, falseHits: ['无法正'] };
    const a = (name: string) => `<a href="${people[name]}">${name}</a>`;

    it('links only the first occurrence in each h2 section, longest name first', () => {
        assert.equal(
            linkCharacters('<p>廖豪与於夫罗交战，廖豪胜。</p><h2 class="section-title">战场</h2><p>廖豪出击。</p>', options),
            `<p>${a('廖豪')}与${a('於夫罗')}交战，廖豪胜。</p><h2 class="section-title">战场</h2><p>${a('廖豪')}出击。</p>`
        );
    });

    it('gives each stage guide its own block and restores the outer block afterwards', () => {
        const html =
            '<p>荀彧。</p><details class="stage-guide"><summary>荀彧</summary><div class="stage-guide__body"><p>荀彧、荀彧</p></div></details><p>荀彧</p>';
        assert.equal(
            linkCharacters(html, options),
            `<p>${a('荀彧')}。</p><details class="stage-guide"><summary>荀彧</summary><div class="stage-guide__body"><p>${a('荀彧')}、荀彧</p></div></details><p>荀彧</p>`
        );
    });

    it('counts existing links (roster, hand-written) as the first occurrence', () => {
        assert.equal(linkCharacters('<dd><a href="/projects/bio/liaohao/">廖豪</a></dd><p>廖豪</p>', options), '<dd><a href="/projects/bio/liaohao/">廖豪</a></dd><p>廖豪</p>');
    });

    it('skips headings, summaries, moding spoilers, 【…】 labels and registered false hits', () => {
        const html = '<h3>廖豪</h3><p><span class="moding" tabindex="0">廖豪</span>【郭图线】侯和无法正面抗衡</p>';
        assert.equal(linkCharacters(html, options), html);
        assert.equal(linkCharacters('<p>【郭图线】郭图、法正</p>', options), `<p>【郭图线】${a('郭图')}、${a('法正')}</p>`);
    });

    it('puts the link inside a side-colored span', () => {
        assert.equal(linkCharacters('<p><span class="side-red">沮授军</span>作为</p>', options), `<p><span class="side-red">${a('沮授')}军</span>作为</p>`);
    });
});

describe('enhanceStageHtml / countStageGuides', () => {
    it('applies roster and loot together', () => {
        const html = '<p>【强制出击】廖豪。</p><p>获得【鼓】。</p>';
        assert.equal(
            enhanceStageHtml(html, { character, item }, 'base', Object.keys(characters)),
            '<dl class="stage-roster not-prose"><div class="stage-roster__row"><dt>强制出击</dt><dd><a href="/projects/bio/liaohao/">廖豪</a></dd></div></dl>\n<p>获得【<a href="/projects/item/gu/">鼓</a>】。</p>'
        );
    });

    it('colors sides before linking names, so links sit inside the colored span', () => {
        assert.equal(
            enhanceStageHtml('<p>沮授作为敌军登场</p>', { character, item }, 'base', Object.keys(characters)),
            '<p><span class="side-red"><a href="/projects/bio/jushou/">沮授</a></span>作为<span class="side-red">敌军</span>登场</p>'
        );
    });

    it('counts StageGuide blocks', () => {
        assert.equal(countStageGuides('<details class="stage-guide"></details><details class="stage-guide" open></details><details></details>'), 2);
        assert.equal(countStageGuides('<p>无</p>'), 0);
    });
});
