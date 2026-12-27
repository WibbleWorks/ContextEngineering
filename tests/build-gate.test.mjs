import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));

test('validation and generated drift checks run before any writing test or build', () => {
  for (const script of [pkg.scripts.check, pkg.scripts['check:final']]) {
    assert.ok(script.indexOf('build:check') < script.indexOf('npm test'), script);
    assert.doesNotMatch(script, /npm run build && npm run build:check/);
  }
});

test('declared Node engine satisfies the accessibility test dependency', () => {
  const lock = JSON.parse(readFileSync(resolve(root, 'package-lock.json'), 'utf8'));
  assert.equal(pkg.engines.node, '>=22.12.0');
  assert.equal(lock.packages[''].engines.node, pkg.engines.node);
  assert.equal(lock.packages['node_modules/@axe-core/playwright'].engines.node, '>=22.12.0');
});

test('bundle tests isolate generated output from the committed bundle', () => {
  const source = readFileSync(resolve(root, 'tests/bundle.test.mjs'), 'utf8');
  assert.match(source, /COURSE_BUNDLE_OUTFILE/);
  assert.match(source, /rootBundleBefore|committedBundleBefore/);
});
