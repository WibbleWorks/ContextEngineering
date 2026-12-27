import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const registerPath = resolve(root, 'docs/sources/source-register.md');
const verificationPath = resolve(root, 'docs/sources/verification-2026-12.md');

function courseLessons() {
  const manifest = JSON.parse(readFileSync(resolve(root, 'lessons/manifest.json'), 'utf8'));
  return manifest.levels.flatMap((level) => level.lessons.map((path) => JSON.parse(readFileSync(resolve(root, 'lessons', path), 'utf8'))));
}

function registerBlocks() {
  const register = readFileSync(registerPath, 'utf8');
  const blocks = {};
  for (const part of register.split(/^### /m).slice(1)) blocks[part.slice(0, 2)] = part;
  return blocks;
}

test('source register resolves every lesson source ID and exact URL with review metadata', () => {
  const blocks = registerBlocks();
  assert.deepEqual(Object.keys(blocks).sort(), ['F1', 'F2', 'F3', 'F4', 'F5', 'F6']);
  for (const lesson of courseLessons()) {
    assert.ok(lesson.sources.length > 0, lesson.id);
    for (const source of lesson.sources) {
      assert.ok(blocks[source.id], `${lesson.id} has unknown source ${source.id}`);
      const block = blocks[source.id];
      assert.ok(block.includes(source.url), `${lesson.id} URL mismatch for ${source.id}: ${source.url}`);
      assert.match(block, /Accessed: 2026-12-27/);
      assert.match(block, /Status:/);
      assert.match(block, /Limitations:/);
    }
  }
});

test('verification records claim reviews and explicit current-state exclusions', () => {
  const document = readFileSync(verificationPath, 'utf8');
  for (const heading of ['## Claim review matrix', '## Excluded from numeric or current-state content', '## Token’omics arithmetic verification', '## Human review still required']) {
    assert.ok(document.includes(heading), `Missing ${heading}`);
  }
  for (const topic of ['vendor prices', 'context-window limits', 'cache and tool-charging semantics', 'API support', 'standards adoption', 'current market positioning']) {
    assert.ok(document.toLowerCase().includes(topic.toLowerCase()), `Missing exclusion topic ${topic}`);
  }
});

test('Token’omics arithmetic and independent human review gates are explicit', () => {
  const document = readFileSync(verificationPath, 'utf8');
  for (const evidence of ['44,000', '3,000', '1.0', '1.6', '2.0', '7,500', '119/200', '59.5%']) {
    assert.ok(document.includes(evidence), `Missing arithmetic evidence ${evidence}`);
  }
  assert.match(document, /not performed|not claimed|required/i);
  assert.match(document, /capstone calibration/i);
  assert.match(document, /mixed business.*technical|business.*technical.*learner/i);
});

test('lesson currency matrix covers all 30 lessons and keeps unperformed reviews open', () => {
  const document = readFileSync(resolve(root, 'docs/sources/lesson-currency-matrix.md'), 'utf8');
  const rows = document.split('\n').filter((line) => line.startsWith('| CE-'));
  assert.equal(rows.length, 30);
  for (const lesson of courseLessons()) assert.ok(rows.some((row) => row.includes(lesson.id)), `Missing currency row for ${lesson.id}`);
  assert.match(document, /Status:\*\* \*\*OPEN/);
  for (const topic of ['Chunking', 'Ranking', 'tool/agent documentation', 'Orchestration', 'fine-tuning', 'billing', 'Observability', 'Multimodal', 'standards-body', 'market, customer']) {
    assert.ok(document.toLowerCase().includes(topic.toLowerCase()), `Missing mandatory topic ${topic}`);
  }
});

test('lesson review dates are real ISO dates and current vendor prices are excluded', () => {
  const lessons = courseLessons();
  for (const lesson of lessons) {
    for (const source of lesson.sources) {
      if (source.reviewedAt === undefined) continue;
      assert.match(source.reviewedAt, /^\d{4}-\d{2}-\d{2}$/);
      const parsed = new Date(`${source.reviewedAt}T00:00:00Z`);
      assert.equal(parsed.toISOString().slice(0, 10), source.reviewedAt);
    }
  }
  assert.doesNotMatch(JSON.stringify(lessons), /\$\s?\d/);
  const tokenomics = lessons.find((lesson) => lesson.id === 'CE-301-16');
  assert.equal(tokenomics.lab.data.pricing.inputPerMillion, null);
  assert.equal(tokenomics.lab.data.pricing.outputPerMillion, null);
});
