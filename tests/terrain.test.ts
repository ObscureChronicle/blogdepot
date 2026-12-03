import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TERRAIN_GROUPS, TERRAIN_MOVE_TYPES, TERRAIN_UNIT_TYPES, type Terrain } from '../src/data/terrain.ts';
import { formatMoveCost, formatSigned, terrainNotes } from '../src/utils/terrain.ts';

const terrain = (overrides: Partial<Terrain>): Terrain => ({ name: '测试', defense: 0, moveCost: [1, 1, 1, 1], source: '测试#0', ...overrides });

describe('formatSigned', () => {
    it('adds + to positive values and marks tone', () => {
        assert.deepEqual(formatSigned(20), { text: '+20', tone: 'pos' });
        assert.deepEqual(formatSigned(-15), { text: '-15', tone: 'neg' });
        assert.deepEqual(formatSigned(0), { text: '0', tone: 'zero' });
    });
});

describe('formatMoveCost', () => {
    it('renders null as impassable', () => {
        assert.equal(formatMoveCost(null), '×');
        assert.equal(formatMoveCost(3), '3');
    });
});

describe('terrainNotes', () => {
    it('attaches rate to the first remark', () => {
        assert.deepEqual(terrainNotes(terrain({ remarks: ['恢复伤兵'], rate: 10 })), ['恢复伤兵（每回合 10%）']);
        assert.deepEqual(terrainNotes(terrain({ remarks: ['造成兵力损伤'], rate: -7 })), ['造成兵力损伤（每回合 7%）']);
    });

    it('describes a bare rate by its sign', () => {
        assert.deepEqual(terrainNotes(terrain({ rate: 5 })), ['恢复伤兵（每回合 5%）']);
        assert.deepEqual(terrainNotes(terrain({ rate: -5 })), ['兵力损伤（每回合 5%）']);
    });

    it('lists regional trait bonuses after remarks', () => {
        assert.deepEqual(terrainNotes(terrain({ remarks: ['高地'], regionBonus: { 荆扬: 20 } })), ['高地', '荆扬特性 +20']);
        assert.deepEqual(terrainNotes(terrain({})), []);
    });
});

describe('TERRAIN_GROUPS data', () => {
    const all = TERRAIN_GROUPS.flatMap((group) => group.terrains);

    it('has unique terrain names', () => {
        const names = all.map((t) => t.name);
        assert.equal(new Set(names).size, names.length);
    });

    it('has one bonus per unit type and one cost per move type', () => {
        for (const t of all) {
            if (t.unitBonus) assert.equal(t.unitBonus.length, TERRAIN_UNIT_TYPES.length, t.name);
            assert.equal(t.moveCost.length, TERRAIN_MOVE_TYPES.length, t.name);
        }
    });

    it('omits unitBonus instead of writing all zeros', () => {
        for (const t of all) {
            if (t.unitBonus)
                assert.ok(
                    t.unitBonus.some((v) => v !== 0),
                    t.name
                );
        }
    });

    it('keeps the agreed special cases', () => {
        const byName = new Map(all.map((t) => [t.name, t]));
        // 大川：贼兵 +50，只有民兵可以通行
        assert.equal(byName.get('大川')?.unitBonus?.[0], 50);
        assert.deepEqual(byName.get('大川')?.moveCost, [null, null, 3, null]);
        // 城墙三分：城阶 / 城墙（可通行）/ 墙壁（不可通行）
        assert.ok(byName.has('城阶') && byName.has('城墙（可通行）') && byName.has('墙壁（不可通行）'));
        assert.ok(!byName.has('城墙'));
        assert.deepEqual(byName.get('墙壁（不可通行）')?.moveCost, [null, null, null, null]);
    });
});
