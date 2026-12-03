import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { STAGE_OBJECTIVES } from '../src/data/stage-objectives.ts';

const STAGE_DIR = 'src/content/projects/stage';
// 有战斗的关卡：本传 stage_01 ~ stage_46 及其 ex 分支，星命诀 stage_DLC_*；
// 「星命之夜」没有战斗、「官渡之战（袁绍方）」是分支导览页，不登记
const NO_BATTLE = new Set(['stage_DLC_10', 'stage_DLC_13']);
const baseStages = readdirSync(STAGE_DIR)
    .filter((file) => /^stage_(\d+(ex)?|DLC_\d+(_\d+)?)\.mdx$/.test(file))
    .map((file) => file.replace(/\.mdx$/, ''))
    .filter((stage) => !NO_BATTLE.has(stage));

describe('STAGE_OBJECTIVES', () => {
    it('covers every stage entry with a battle and nothing else', () => {
        assert.deepEqual(Object.keys(STAGE_OBJECTIVES).sort(), [...baseStages].sort());
    });

    it('has non-empty initial conditions and keeps in-game text without the trailing 。', () => {
        for (const [stage, { initial, changes = [] }] of Object.entries(STAGE_OBJECTIVES)) {
            assert.ok(initial.victory.length > 0 && initial.defeat.length > 0, stage);
            for (const set of [initial, ...changes]) {
                for (const item of [...(set.victory ?? []), ...(set.defeat ?? [])]) {
                    assert.ok(item.length > 0 && !item.endsWith('。'), `${stage}: ${item}`);
                }
            }
            for (const change of changes) {
                assert.ok(change.victory || change.defeat, `${stage}: ${change.trigger} 至少要改写一侧`);
            }
        }
    });

    it('is placed under the battle section of the matching entry', () => {
        for (const stage of baseStages) {
            const source = readFileSync(`${STAGE_DIR}/${stage}.mdx`, 'utf-8');
            const usages = [...source.matchAll(/<StageObjectives stage="([^"]+)" \/>/g)].map((m) => m[1]);
            assert.deepEqual(usages, [stage], stage);
            assert.ok(source.indexOf('>战场</h2>') < source.indexOf('<StageObjectives'), `${stage}: 应位于「战场」标题之后`);
        }
    });
});
