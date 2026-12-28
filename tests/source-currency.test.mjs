import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const catalog = readFileSync(resolve(root, 'docs/sources/topic-review-2026-12.md'), 'utf8');
const matrix = readFileSync(resolve(root, 'docs/sources/lesson-currency-matrix.md'), 'utf8');

function topicBlocks() {
  const blocks = {};
  const parts = catalog.split(/^### (T\d+) —/m);
  for (let index = 1; index < parts.length; index += 2) blocks[parts[index]] = parts[index + 1];
  return blocks;
}

function canonicalTopicUrl(block) {
  const line = block.match(/^- \*\*URL:\*\* (.+)$/m)?.[1];
  assert.ok(line, 'Topic entry needs a URL field');
  const url = line.match(/https?:\/\/[^\s;)]+/)?.[0];
  assert.ok(url, 'Topic entry needs an exact canonical URL');
  return url;
}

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
  const f6 = register.split(/^### F6 —/m)[1];
  assert.equal(source.url, f6.match(/^- \*\*URL:\*\* (https?:\/\/\S+)$/m)?.[1]);
  assert.doesNotMatch(register, /2504\.15965v1/);
});

test('CE-PHD-28 W3C citations use exact canonical URLs from their recorded T-source blocks', () => {
  const lesson = JSON.parse(readFileSync(resolve(root, 'lessons/phd/CE-PHD-28.json'), 'utf8'));
  const blocks = topicBlocks();
  for (const id of ['T34', 'T35', 'T36', 'T37']) {
    const source = lesson.sources.find((item) => item.id === id);
    assert.ok(source, `Missing ${id} citation`);
    assert.ok(blocks[id], `Missing ${id} review block`);
    assert.equal(source.url, canonicalTopicUrl(blocks[id]), id);
  }
  assert.notEqual('https://www.w3.org/TR/prov', canonicalTopicUrl(blocks.T34), 'truncated W3C URLs must fail');
});

test('topic review reflects the existing v2 synchronisation and source-currency tests', () => {
  assert.doesNotMatch(catalog, /Existing v1 memory citations still require/i);
  assert.doesNotMatch(catalog, /No script or test file was created/i);
  assert.doesNotMatch(catalog, /A future `tests\/source-currency\.test\.mjs` should/i);
  assert.match(catalog, /synchronised to (?:the directly (?:verified|reviewed) )?v2/i);
  assert.match(catalog, /tests\/source-currency\.test\.mjs/);
  assert.match(catalog, /tests\/sources\.test\.mjs/);
});
