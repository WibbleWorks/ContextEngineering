import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { LAB_CONFIGS, evaluateLab, labTextAlternative } from '../js/labs.js';
import { flattenLessons } from '../js/course.js';

const root = resolve(import.meta.dirname, '..');
const context = {};
vm.runInNewContext(readFileSync(resolve(root, 'course-data.js'), 'utf8'), context);
const course = JSON.parse(JSON.stringify(context.CONTEXT_COURSE));
const lessons = flattenLessons(course);
for (const relativePath of ['lessons/301/CE-301-16.json', 'lessons/401/CE-401-20.json', 'lessons/401/CE-401-22.json']) {
  const editedLesson = JSON.parse(readFileSync(resolve(root, relativePath), 'utf8'));
  const index = lessons.findIndex((lesson) => lesson.id === editedLesson.id);
  if (index >= 0) lessons[index] = editedLesson;
}

test('every lesson lab type resolves in the 28-type registry', () => {
  assert.equal(Object.keys(LAB_CONFIGS).length, 28);
  for (const lesson of lessons) {
    assert.ok(LAB_CONFIGS[lesson.lab.type], `${lesson.id} missing ${lesson.lab.type}`);
    const fields = LAB_CONFIGS[lesson.lab.type].fields(lesson.lab.data);
    assert.ok(Array.isArray(fields) && fields.length > 0, lesson.id);
    assert.equal(typeof LAB_CONFIGS[lesson.lab.type].evaluate, 'function', lesson.id);
  }
  assert.equal(new Set(lessons.map((lesson) => lesson.lab.type)).size, 28);
});

test('lab text alternatives expose the fictional data without HTML injection', () => {
  const alternative = labTextAlternative({ malicious: '<img src=x onerror=alert(1)>' });
  assert.match(alternative, /malicious/);
  assert.match(alternative, /&lt;img/);
  assert.doesNotMatch(alternative, /<img/);
});

test('context map reports missing required evidence', () => {
  const lesson = lessons.find((item) => item.id === 'CE-101-01');
  const result = evaluateLab('context-map', { included: ['promise', 'prompt'] }, lesson.lab.data, {});
  assert.match(result.text, /contract|safety/i);
  assert.equal(result.warning, true);
});

test('assembly validation detects dependencies that appear too late', () => {
  const lesson = lessons.find((item) => item.id === 'CE-301-13');
  const result = evaluateLab('assembly-stepper', { order: 'retrieval,identity,permission,assembly,validation,draft' }, lesson.lab.data, {});
  assert.equal(result.warning, true);
  assert.match(result.text, /identity|permission|dependenc/i);
});

test('retrieval lab returns an abstention path for unanswerable queries', () => {
  const lesson = lessons.find((item) => item.id === 'CE-201-08');
  const result = evaluateLab('retrieval-lab', { query: 'unanswerable', mode: 'hybrid', tenant: 'aster' }, lesson.lab.data, {});
  assert.match(result.text, /abstain|no relevant/i);
});

test('every lab evaluates default form input without crashing', () => {
  for (const lesson of lessons) {
    const config = LAB_CONFIGS[lesson.lab.type];
    const fields = config.fields(lesson.lab.data, { course });
    const values = {};
    for (const field of fields) {
      if (field.type === 'checkgroup') {
        values[field.name] = field.options.filter((option) => typeof option === 'object' && option.checked !== undefined ? option.checked : (field.default ?? []).includes(option.value ?? option)).map((option) => option.value ?? option);
      } else {
        values[field.name] = field.default;
      }
    }
    const evaluated = evaluateLab(lesson.lab.type, values, lesson.lab.data, { course });
    assert.equal(typeof evaluated.text, 'string', lesson.id);
    assert.ok(evaluated.text.length > 0, lesson.id);
    assert.equal(typeof evaluated.warning, 'boolean', lesson.id);
  }
});

test('Token’omics lab rejects fractional trace tokens and impossible cache subsets', () => {
  const lesson = lessons.find((item) => item.id === 'CE-301-16');
  const values = {
    attemptIds: lesson.lab.data.attempts.map((attempt) => attempt.id),
    retrievalCallIds: lesson.lab.data.additionalRetrievalCalls.map((call) => call.id),
    protectEvidence: true,
  };
  const fractional = structuredClone(lesson.lab.data);
  fractional.attempts[0].instructionTokens = 1.5;
  assert.throws(() => evaluateLab('tokenomics-calculator', values, fractional, { course }), /integer/i);
  const impossibleCache = structuredClone(lesson.lab.data);
  impossibleCache.attempts[0].cachedTokensIncludedInInput = 50000;
  assert.throws(() => evaluateLab('tokenomics-calculator', values, impossibleCache, { course }), /cached.*input|subset/i);
});

test('token-budget evaluator rejects fractional token and latency counts', () => {
  const lesson = lessons.find((item) => item.id === 'CE-201-07');
  const data = lesson.lab.data;
  const values = {
    ...Object.fromEntries(data.categories.map((category) => [`${category.id}Tokens`, category.tokens])),
    duplicateTokens: data.duplicateTokens,
    outputTokens: data.outputTokens,
    ...Object.fromEntries(Object.entries(data.latencyMs).map(([key, value]) => [`latency-${key}`, value])),
    protectEvidence: true,
  };
  values.instructionsTokens = 1.5;
  assert.throws(() => evaluateLab('token-budget', values, data, { course }), /integer/i);
  values.instructionsTokens = data.categories.find((category) => category.id === 'instructions').tokens;
  values['latency-retrieval'] = 0.5;
  assert.throws(() => evaluateLab('token-budget', values, data, { course }), /integer/i);
});

test('Token’omics calculator rejects fractional and negative trace latency', () => {
  const lesson = lessons.find((item) => item.id === 'CE-301-16');
  const values = {
    attemptIds: lesson.lab.data.attempts.map((attempt) => attempt.id),
    retrievalCallIds: lesson.lab.data.additionalRetrievalCalls.map((call) => call.id),
    protectEvidence: true,
  };
  const fractional = structuredClone(lesson.lab.data);
  fractional.attempts[0].latencyMs.retrieval = 0.5;
  assert.throws(() => evaluateLab('tokenomics-calculator', values, fractional, { course }), /integer/i);
  const negative = structuredClone(lesson.lab.data);
  negative.attempts[0].latencyMs.retrieval = -1;
  assert.throws(() => evaluateLab('tokenomics-calculator', values, negative, { course }), /non-negative|integer/i);
});

test('roadmap lab rejects deterministic routes without evidence or alternatives', () => {
  const lesson = lessons.find((item) => item.id === 'CE-401-24');
  const result = evaluateLab('roadmap-lab', { options: [], scenario: 'new standard', signposts: [] }, lesson.lab.data, {});
  assert.equal(result.warning, true);
  assert.match(result.text, /evidence|option|signpost/i);
});
