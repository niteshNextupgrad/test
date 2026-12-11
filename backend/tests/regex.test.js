import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeRegex } from '../utils/regex.js';

test('escapeRegex escapes regex metacharacters from user search input', () => {
  assert.equal(escapeRegex('C++'), 'C\\+\\+');
  assert.equal(escapeRegex('['), '\\[');
  assert.equal(escapeRegex('(sale).*'), '\\(sale\\)\\.\\*');
});

test('escapeRegex trims surrounding whitespace and preserves ordinary text', () => {
  assert.equal(escapeRegex('  blue shirt  '), 'blue shirt');
  assert.equal(escapeRegex(''), '');
});
