import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeRecipes } from '../src/utils/materials.ts';

describe('normalizeRecipes', () => {
    it('wraps a single recipe and fills in count 1 for plain names', () => {
        assert.deepEqual(normalizeRecipes(['方天', { name: '两刃矛', count: 2 }]), [
            [
                { name: '方天', count: 1 },
                { name: '两刃矛', count: 2 }
            ]
        ]);
    });

    it('keeps several recipes apart and drops empty ones', () => {
        assert.deepEqual(normalizeRecipes([['思召', '心月'], [], ['心月·改']]), [
            [
                { name: '思召', count: 1 },
                { name: '心月', count: 1 }
            ],
            [{ name: '心月·改', count: 1 }]
        ]);
    });

    it('returns no recipe for missing or empty input', () => {
        assert.deepEqual(normalizeRecipes(undefined), []);
        assert.deepEqual(normalizeRecipes([]), []);
    });
});
