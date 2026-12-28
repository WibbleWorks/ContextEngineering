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
  for (const part of register.split(/^### /m).slice(1)) {
    const id = part.match(/^(F\d+) —/)?.[1];
    if (id) blocks[id] = part;
  }
  return blocks;
}

function canonicalRegisterUrl(block) {
  const match = block.match(/^- \*\*URL:\*\* (https?:\/\/\S+)$/m);
  assert.ok(match, 'Every F-source block needs one exact canonical URL field');
  return match[1];
}

test('source register resolves every F-source ID by exact canonical URL equality', () => {
  const blocks = registerBlocks();
  assert.deepEqual(Object.keys(blocks).sort(), ['F1', 'F2', 'F3', 'F4', 'F5', 'F6']);
  for (const lesson of courseLessons()) {
    assert.ok(lesson.sources.length > 0, lesson.id);
    for (const source of lesson.sources.filter((item) => /^F\d+$/.test(item.id))) {
      assert.ok(blocks[source.id], `${lesson.id} has unknown source ${source.id}`);
      const block = blocks[source.id];
      assert.equal(source.url, canonicalRegisterUrl(block), `${lesson.id} URL mismatch for ${source.id}; truncated URLs are not accepted`);
      assert.match(block, /Accessed: 2026-12-27/);
      assert.match(block, /Status:/);
      assert.match(block, /Limitations:/);
    }
  }
});

test('canonical URL comparison rejects a truncated prefix', () => {
  const canonical = canonicalRegisterUrl(registerBlocks().F1);
  assert.equal(canonical, 'https://arxiv.org/abs/2005.11401');
  assert.notEqual('https://arxiv.org/abs/2005.1140', canonical);
  assert.notEqual('https://arxiv.org/abs/2005.11401v4', canonical);
});

test('every currency-matrix F-source set exactly matches the lesson citations', () => {
  const document = readFileSync(resolve(root, 'docs/sources/lesson-currency-matrix.md'), 'utf8');
  const rows = document.split('\n').filter((line) => line.startsWith('| CE-'));
  assert.equal(rows.length, 30);
  for (const lesson of courseLessons()) {
    const row = rows.find((line) => line.startsWith(`| ${lesson.id} `));
    assert.ok(row, `Missing ${lesson.id}`);
    const declaration = row.match(/F-sources:\s*([^|]+?)(?:\.\s*\||\|)/);
    assert.ok(declaration, `${lesson.id} needs an explicit F-sources declaration`);
    const declared = [...declaration[1].matchAll(/F\d+/g)].map((match) => match[0]).sort();
    const actual = lesson.sources.filter((source) => /^F\d+$/.test(source.id)).map((source) => source.id).sort();
    assert.deepEqual(declared, actual, lesson.id);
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

test('verification records the exact Lesson 20 acceptance-drop formula and outcome remainder', () => {
  const document = readFileSync(verificationPath, 'utf8');
  assert.match(document, /100 \+ 45 \+ 35 \+ 10 \+ 50 \+ 5\s*=\s*245|100 \+ 45 \+ 35 \+ 10 \+ 50 \+ 5 = \*\*245\*\*/);
  assert.match(document, /245 \/ 100\s*=\s*2\.45|245 \/ 100 = \*\*2\.45\*\*/);
  assert.match(document, /245 \/ 60\s*=\s*4\.0833|245 \/ 60 = \*\*4\.0833/);
  assert.match(document, /60 \+ 2 \+ 18 \+ 20\s*=\s*100|60\+2\+18\+20=100/);
  assert.doesNotMatch(document, /3\.1667/);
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
