import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { AMBITION_JUDGMENT_STAGE, AMBITION_POINTS, AMBITION_ROUTES } from '../src/data/ambition-routes.ts';

const STAGE_DIR = join(import.meta.dirname, '..', 'src', 'content', 'projects', 'stage');

/** 各关卡 MDX 里按书写顺序出现的「当前野心：N」 */
function readWrittenValues(): Map<string, number[]> {
    const result = new Map<string, number[]>();
    for (const file of readdirSync(STAGE_DIR)) {
        if (!file.endsWith('.mdx')) continue;
        const text = readFileSync(join(STAGE_DIR, file), 'utf8');
        const values = [...text.matchAll(/当前野心[：:]\s*(\d+)/g)].map((m) => Number(m[1]));
        if (values.length) result.set(file.slice(0, -4), values);
    }
    return result;
}

describe('ambition routes', () => {
    it('matches the 当前野心 values written in the stage guides, in order', () => {
        const expected = new Map<string, number[]>();
        for (const point of AMBITION_POINTS) {
            if (!point.stage) continue;
            const values = point.writtenOnce ? [point.routes.ba.value] : AMBITION_ROUTES.map((r) => point.routes[r.id].value);
            expected.set(point.stage, [...(expected.get(point.stage) ?? []), ...values]);
        }
        assert.deepEqual(Object.fromEntries(readWrittenValues()), Object.fromEntries(expected));
    });

    it('starts at 50, stays within 0–100 and keeps stage points in story order', () => {
        assert.equal(AMBITION_POINTS[0].stage, null);
        for (const r of AMBITION_ROUTES) assert.equal(AMBITION_POINTS[0].routes[r.id].value, 50);
        const order = AMBITION_POINTS.flatMap((p) => (p.stage ? [Number(p.stage.replace('stage_', ''))] : []));
        assert.deepEqual(order, [...order].sort((a, b) => a - b));
        for (const p of AMBITION_POINTS) {
            for (const r of AMBITION_ROUTES) {
                const v = p.routes[r.id].value;
                assert.ok(Number.isInteger(v) && v >= 0 && v <= 100, `${p.stageTitle} ${p.event} ${r.name}: ${v}`);
            }
            if (p.writtenOnce) assert.ok(AMBITION_ROUTES.every((r) => p.routes[r.id].value === p.routes.ba.value));
        }
    });

    it('ends each route inside its band at the judgment stage', () => {
        const last = AMBITION_POINTS[AMBITION_POINTS.length - 1];
        assert.equal(last.stage, AMBITION_JUDGMENT_STAGE);
        for (const r of AMBITION_ROUTES) {
            const v = last.routes[r.id].value;
            assert.ok(v >= r.band[0] && v <= r.band[1], `${r.name}: ${v}`);
        }
    });
});
