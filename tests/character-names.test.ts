import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOtherNames } from '../src/utils/character-names.ts';
import { checkBioOtherNames } from '../scripts/content-checks.ts';

const EMPTY = { simplified: '', traditional: '', japanese: '', english: '' };
const AMAN = { simplified: '阿瞒', traditional: '阿瞞', japanese: '阿瞒', english: 'Ah Man' };

test('normalizeOtherNames: wraps a single object, keeps arrays, and treats missing values as empty', () => {
    assert.deepEqual(normalizeOtherNames(AMAN), [AMAN]);
    assert.deepEqual(normalizeOtherNames([AMAN, { ...AMAN, label: '封号' }]), [AMAN, { ...AMAN, label: '封号' }]);
    assert.deepEqual(normalizeOtherNames(undefined), []);
    assert.deepEqual(normalizeOtherNames(null), []);
});

test('normalizeOtherNames: drops entries whose four languages are all blank, even with a label', () => {
    assert.deepEqual(normalizeOtherNames(EMPTY), []);
    assert.deepEqual(normalizeOtherNames([EMPTY, { label: '小字', simplified: '  ' }, AMAN, 'x', null]), [AMAN]);
    // 只填了一种语言也算有数据
    assert.deepEqual(normalizeOtherNames({ english: 'Ah Man' }), [{ english: 'Ah Man' }]);
});

const bio = (other: string) => `---\ntitle: 曹操\n---\n\n<CharacterWiki\n  nameTableData={{\n    name: { simplified: '曹操', english: 'Cao Cao' },\n    ${other}\n  }}\n/>\n`;

test('checkBioOtherNames: accepts the object form, the array form and labels', () => {
    assert.deepEqual(checkBioOtherNames(bio(`other: { simplified: '阿瞒', traditional: '', japanese: '', english: 'Ah Man' }`)), []);
    assert.deepEqual(checkBioOtherNames(bio(`other: [\n      { label: '小字', simplified: '阿瞒' },\n      { label: '封号', simplified: '魏王', english: 'King of Wei: x' }\n    ]`)), []);
    assert.deepEqual(checkBioOtherNames('<CharacterWiki />'), []);
    assert.deepEqual(checkBioOtherNames(bio(`styledName: { simplified: '孟德' }`)), []);
});

test('checkBioOtherNames: reports misspelt keys with the array index', () => {
    const single = checkBioOtherNames(bio(`other: { simplifed: '阿瞒' }`));
    assert.equal(single.length, 1);
    assert.equal(single[0].level, 'error');
    assert.match(single[0].message, /other 的字段「simplifed」/);

    const list = checkBioOtherNames(bio(`other: [{ simplified: '阿瞒' }, { lable: '封号', simplified: '魏王' }]`));
    assert.equal(list.length, 1);
    assert.match(list[0].message, /other\[1\] 的字段「lable」/);
});

test('checkBioOtherNames: rejects a non-object value', () => {
    assert.match(checkBioOtherNames(bio(`other: '阿瞒'`))[0].message, /对象或对象数组/);
});
