import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

const root = resolve(import.meta.dirname, '..');
const expectations = [
  ['CE-101-01', 1, 'From Prompt Engineering to Context Engineering', 30, [], 'context-map'],
  ['CE-101-02', 2, 'What Counts as Context?', 30, ['CE-101-01'], 'context-map'],
  ['CE-101-03', 3, 'Context as a Socio-Technical System', 35, ['CE-101-02'], 'context-map'],
  ['CE-101-04', 4, 'Task and Context Contracts', 35, ['CE-101-03'], 'contract-builder'],
  ['CE-101-05', 5, 'Context Quality: Relevance, Authority, Freshness, and Provenance', 35, ['CE-101-04'], 'quality-register'],
  ['CE-101-06', 6, 'Anatomy of Context Failures', 35, ['CE-101-05'], 'failure-chain'],
];

function readLesson(id, number) {
  return JSON.parse(readFileSync(resolve(root, 'lessons/101', `${id}.json`), 'utf8'));
}

function questions(lesson) {
  return lesson.quiz.questions;
}

test('Level 101 has the exact six blueprint lessons and 200 minutes', () => {
  let minutes = 0;
  for (const [id, number, title, estimatedMinutes, prerequisites, labType] of expectations) {
    const lesson = readLesson(id, number);
    assert.equal(lesson.id, id);
    assert.equal(lesson.number, number);
    assert.equal(lesson.level, '101');
    assert.equal(lesson.title, title);
    assert.equal(lesson.estimatedMinutes, estimatedMinutes);
    assert.deepEqual(lesson.prerequisites, prerequisites);
    assert.equal(lesson.lab.type, labType);
    assert.equal(lesson.quiz.passingScore, 60);
    assert.equal(lesson.quiz.sampleSize, 5);
    minutes += lesson.estimatedMinutes;
  }
  assert.equal(minutes, 200);
});

test('Level 101 lessons are substantive and have 48 distributed questions', () => {
  const ids = new Set();
  let total = 0;
  for (const [id, number] of expectations) {
    const lesson = readLesson(id, number);
    assert.ok(lesson.outcomes.length >= 2 && lesson.outcomes.length <= 4, id);
    assert.ok(lesson.content.length >= 2, `${id} needs substantive content sections`);
    assert.ok(lesson.openingExample.length > 40, id);
    assert.ok(lesson.businessLens.length > 40, id);
    assert.ok(lesson.technicalLens.length > 40, id);
    assert.ok(lesson.workedExample.steps.length >= 2, id);
    assert.ok(lesson.exercise.guided.length >= 1, id);
    assert.ok(lesson.exercise.variation.length >= 1, id);
    assert.ok(lesson.exercise.transfer.length >= 1, id);
    assert.ok(lesson.misconception.claim.length > 10, id);
    assert.ok(lesson.misconception.selfCheck.length > 10, id);
    assert.ok(lesson.failureModes.length >= 1, id);
    assert.ok(lesson.lab.description.length > 20, id);
    assert.ok(lesson.sources.length >= 1, id);
    assert.ok(lesson.casePacks.length >= 1, id);
    const bank = questions(lesson);
    assert.equal(bank.length, 8, id);
    total += bank.length;
    const counts = { recall: 0, application: 0, analysis: 0, failure: 0, artifact: 0, numeric: 0 };
    for (const question of bank) {
      assert.ok(!ids.has(question.id), `duplicate question ${question.id}`);
      ids.add(question.id);
      counts[question.cognitiveLevel] += 1;
      assert.ok(question.explanation.length > 20, question.id);
      assert.ok(question.concept.length > 2, question.id);
      assert.ok(question.difficulty.length > 0, question.id);
    }
    assert.ok(counts.recall >= 2, `${id} recall`);
    assert.ok(counts.application >= 3, `${id} application`);
    assert.ok(counts.analysis >= 1, `${id} analysis`);
    assert.ok(counts.failure >= 1, `${id} failure`);
    assert.ok(counts.artifact + counts.numeric >= 1, `${id} artifact/numeric`);
  }
  assert.equal(total, 48);
});

test('generated bundle contains all Level 101 lessons in manifest order', () => {
  const context = {};
  vm.runInNewContext(readFileSync(resolve(root, 'course-data.js'), 'utf8'), context);
  const generated = JSON.parse(JSON.stringify(context.CONTEXT_COURSE));
  const lessons = generated.levels.find((level) => level.id === '101').lessons;
  assert.deepEqual(lessons.map((lesson) => lesson.id), expectations.map(([id]) => id));
});
