import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const catalog = readFileSync(resolve(root, 'docs/sources/topic-review-2026-12.md'), 'utf8');
const matrix = readFileSync(resolve(root, 'docs/sources/lesson-currency-matrix.md'), 'utf8');

test('topic review catalogs 38 complete primary-source entries and explicit dispositions', () => {
  const ids = [...catalog.matchAll(/^### T(\d+) —/gm)].map((match) => Number(match[1]));
  assert.deepEqual(ids, Array.from({ length: 38 }, (_, index) => index + 1));
  for (const block of catalog.split(/^### T\d+ —/m).slice(1)) {
    for (const field of ['**Title:**', '**URL:**', '**Publication/version:**', '**Accessed:** 2026-12-27', '**Evidence:**', '**Supported claim:**', '**Limitations:**']) {
      assert.ok(block.includes(field), `Missing ${field}`);
    }
  }
  for (const id of ['CE-201-09', 'CE-201-10', 'CE-201-12', 'CE-301-13', 'CE-401-19', 'CE-PHD-27', 'CE-PHD-28']) {
    assert.ok(matrix.split('\n').find((line) => line.startsWith(`| ${id} `))?.includes('CLOSED — bounded topic review'), id);
  }
  for (const id of ['CE-301-15', 'CE-301-16', 'CE-301-18', 'CE-401-20', 'CE-401-24']) {
    assert.ok(matrix.split('\n').find((line) => line.startsWith(`| ${id} `))?.includes('OPEN'), id);
  }
});

test('F6 memory citation is synchronised to the directly verified v2', () => {
  const register = readFileSync(resolve(root, 'docs/sources/source-register.md'), 'utf8');
  const lesson = JSON.parse(readFileSync(resolve(root, 'lessons/phd/CE-PHD-27.json'), 'utf8'));
  const source = lesson.sources.find((item) => item.id === 'F6');
  assert.equal(source.url, 'https://arxiv.org/abs/2504.15965');
  assert.match(register, /arXiv:2504\.15965v2; submitted 22 April 2025, revised 23 April 2025/);
  assert.ok(register.includes(source.url));
  assert.doesNotMatch(register, /2504\.15965v1/);
});
