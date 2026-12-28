import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { createProgress, recordQuizAttempt } from '../js/progress.js';
import { validateCourse } from '../scripts/validate-course.mjs';

const root = resolve(import.meta.dirname, '..');
const fixture = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/valid-lesson.json'), 'utf8'));
const schema = JSON.parse(readFileSync(resolve(root, 'lessons/lesson.schema.json'), 'utf8'));

function copyFixture() {
  return structuredClone(fixture);
}

function fractionalFixture() {
  const lesson = copyFixture();
  lesson.quiz.questions[4].rubric[0].points = 0.5;
  lesson.quiz.questions[4].rubric[1].points = 0.25;
  return lesson;
}

test('the authoring ruling documents sparse partial courses and fractional formative rubric evidence', () => {
  const ruling = readFileSync(resolve(root, 'docs/sources/authoring-contracts.md'), 'utf8');
  assert.match(ruling, /prerequisite-closed/i);
  assert.match(ruling, /empty levels/i);
  assert.match(ruling, /fractional/i);
  assert.match(ruling, /capstone.*integer|integer.*capstone/i);
  assert.match(schema.description, /partial/i);
  assert.match(schema.description, /fractional/i);
  assert.equal(schema.$defs.rubricCriterion.properties.points.type, 'number');
  assert.notEqual(schema.$defs.rubricCriterion.properties.points.type, 'integer');
});

test('OPEN governance notes preserve the blueprint contract and attempt-count discrepancies', () => {
  const ruling = readFileSync(resolve(root, 'docs/sources/authoring-contracts.md'), 'utf8');
  assert.match(ruling, /CE-201-12[\s\S]*?OPEN/i);
  assert.match(ruling, /CE-201-12[\s\S]*?schema omits the observation time/i);
  assert.match(ruling, /CE-301-16[\s\S]*?OPEN/i);
  assert.match(ruling, /CE-301-16[\s\S]*?retries three times/i);
  assert.match(ruling, /CE-301-16[\s\S]*?three (?:total )?attempts/i);
  assert.match(ruling, /44,000/);
  assert.doesNotMatch(ruling, /blueprint (?:was|is) (?:edited|rewritten|changed)/i);
});

test('section 5 records resolved sensitivity and X1/X2 data and renderer reconciliation', () => {
  const ruling = readFileSync(resolve(root, 'docs/sources/authoring-contracts.md'), 'utf8');
  const section = ruling.split('## 5.')[1];
  assert.ok(section, 'section 5 must exist');
  assert.match(section, /RESOLVED — CE-401-20 sensitivity/);
  assert.match(section, /RESOLVED — CE-301-16 and CE-401-20 X1\/X2/);
  assert.match(section, /retrievalSize/);
  assert.match(section, /regulation-driven-review-increase/);
  assert.match(section, /application: 3/);
  assert.match(section, /artifact: 1/);
  assert.match(section, /type: numeric|true numeric input/i);
  assert.match(section, /184/);
  assert.doesNotMatch(section, /186/);
  assert.match(section, /tests\/labs-sensitivity\.test\.mjs/);
  assert.match(section, /Independent human review remains open/i);
});

test('schema and course validator accept positive fractional formative rubric points', () => {
  const result = validateCourse([fractionalFixture()]);
  assert.equal(result.valid, true, result.errors.join('\n'));
});

test('default validation accepts a prerequisite-closed sparse level that the builder can represent', () => {
  const lesson = copyFixture();
  lesson.id = 'CE-301-13';
  lesson.number = 13;
  lesson.level = '301';
  lesson.prerequisites = [];
  lesson.quiz.passingScore = 75;
  lesson.quiz.questions.forEach((question, index) => { question.id = `CE-301-13-Q${index + 1}`; });
  const result = validateCourse([lesson]);
  assert.equal(result.valid, true, result.errors.join('\n'));
  assert.deepEqual(result.stats, { lessons: 1, questions: 8 });
});

test('progress preserves valid fractional raw earned/possible evidence from formative rubrics', () => {
  const lesson = fractionalFixture();
  const questionIds = lesson.quiz.questions.slice(0, 5).map((question) => question.id);
  const attempt = {
    passed: true,
    score: 100,
    earned: 4.75,
    possible: 4.75,
    questionIds,
    completedAt: '2026-12-27T00:00:00Z',
  };
  const next = recordQuizAttempt(createProgress(), lesson.id, attempt, lesson);
  assert.equal(next.quizAttempts[lesson.id][0].earned, 4.75);
  assert.equal(next.quizAttempts[lesson.id][0].possible, 4.75);
});

test('progress still rejects a fractional pass flag that contradicts the raw ratio', () => {
  const lesson = fractionalFixture();
  const questionIds = lesson.quiz.questions.slice(0, 5).map((question) => question.id);
  const attempt = {
    passed: true,
    score: 50,
    earned: 2.375,
    possible: 4.75,
    questionIds,
    completedAt: '2026-12-27T00:00:00Z',
  };
  assert.throws(
    () => recordQuizAttempt(createProgress(), lesson.id, attempt, lesson),
    (error) => {
      assert.doesNotMatch(error.message, /integer|Raw possible total/i, 'fractional evidence must not be rejected merely for being fractional');
      return /pass|ratio/i.test(error.message);
    },
  );
});
