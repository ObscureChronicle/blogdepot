import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { countStageGuides, enhanceStageHtml, formatRosters, linkLootItems, linkRosterNames } from '../src/utils/stage-content.ts';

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

describe('enhanceStageHtml / countStageGuides', () => {
    it('applies roster and loot together', () => {
        const html = '<p>【强制出击】廖豪。</p><p>获得【鼓】。</p>';
        assert.equal(
            enhanceStageHtml(html, { character, item }),
            '<dl class="stage-roster not-prose"><div class="stage-roster__row"><dt>强制出击</dt><dd><a href="/projects/bio/liaohao/">廖豪</a></dd></div></dl>\n<p>获得【<a href="/projects/item/gu/">鼓</a>】。</p>'
        );
    });

    it('counts StageGuide blocks', () => {
        assert.equal(countStageGuides('<details class="stage-guide"></details><details class="stage-guide" open></details><details></details>'), 2);
        assert.equal(countStageGuides('<p>无</p>'), 0);
    });
});
