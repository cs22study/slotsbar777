'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Random = require('../../src/js/random.js');

test('parseSeatInput handles ranges 1-99, lists, and rejects out-of-range tokens', () => {
  const r1 = Random.parseSeatInput('1-5, 10, 12~14, 0, 100, abc');
  assert.deepEqual(r1.valid, [1, 2, 3, 4, 5, 10, 12, 13, 14]);
  assert.deepEqual(r1.invalidTokens, ['0', '100', 'abc']);

  const r2 = Random.parseSeatInput('1-99');
  assert.equal(r2.valid.length, 99);
  assert.equal(r2.valid[0], 1);
  assert.equal(r2.valid[98], 99);
});

test('secureRandomInt stays strictly within [0, max)', () => {
  for (let i = 0; i < 500; i++) {
    const val = Random.secureRandomInt(99);
    assert.ok(Number.isInteger(val) && val >= 0 && val < 99);
  }
});

test('pickUnique returns non-repeating items without mutating source', () => {
  const src = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const picked = Random.pickUnique(src, 5);
  assert.equal(picked.length, 5);
  assert.equal(new Set(picked).size, 5);
  assert.deepEqual(src, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});
