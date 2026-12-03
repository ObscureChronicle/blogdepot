import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { parseOverviewLinkOrder } from '../src/utils/neighbor-utils.ts';
import { isOverviewPage } from '../src/utils/wiki-link-parser.ts';

// 关卡词条的上一关 / 下一关按两篇流程总览（00_stage、00_stage_DLC）列出的顺序串联，
// 所以每个关卡都要在总览里正好出现一次，总览也不能链接到不存在的关卡。
const STAGE_DIR = 'src/content/projects/stage';
const files = readdirSync(STAGE_DIR)
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => file.replace(/\.mdx$/, ''));
const overviews = files.filter(isOverviewPage);
const stages = files.filter((file) => !isOverviewPage(file)).map((file) => file.toLowerCase());
const listed = overviews.flatMap((overview) => parseOverviewLinkOrder(readFileSync(`${STAGE_DIR}/${overview}.mdx`, 'utf-8')));

describe('stage overviews', () => {
    it('list every stage entry exactly once', () => {
        const duplicates = listed.filter((slug, index) => listed.indexOf(slug) !== index);
        assert.deepEqual(duplicates, [], '总览里重复列出的关卡');
        assert.deepEqual(
            stages.filter((slug) => !listed.includes(slug)),
            [],
            '没有被任何总览列出的关卡（上一关 / 下一关会排到最后）'
        );
    });

    it('only link to existing stage entries', () => {
        assert.deepEqual(
            listed.filter((slug) => !stages.includes(slug)),
            []
        );
    });
});
