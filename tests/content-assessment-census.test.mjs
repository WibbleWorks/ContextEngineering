import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const manifest = JSON.parse(readFileSync(resolve(root, 'lessons/manifest.json'), 'utf8'));
const lessons = manifest.levels.flatMap((level) => level.lessons.map((path) => JSON.parse(readFileSync(resolve(root, 'lessons', path), 'utf8'))));
const questions = lessons.flatMap((lesson) => lesson.quiz.questions);
const singleChoice = questions.filter((question) => question.type === 'multiple-choice');
const multiSelect = questions.filter((question) => question.type === 'multi-select');

function readLesson(id) {
  const lesson = lessons.find((item) => item.id === id);
  assert.ok(lesson, `Missing ${id}`);
  return lesson;
}

function getQuestion(id) {
  const question = questions.find((item) => item.id === id);
  assert.ok(question, `Missing ${id}`);
  return question;
}

function correctOptions(question) {
  return question.options.filter((option) => question.correctOptionIds.includes(option.id));
}

function correctText(question) {
  return correctOptions(question).map((option) => option.text).join(' ');
}

function normaliseOption(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function lengthCensus(bank) {
  const single = bank.filter((question) => question.type === 'multiple-choice');
  let uniquelyLongest = 0;
  for (const question of single) {
    const correct = correctOptions(question)[0];
    const distractors = question.options.filter((option) => !question.correctOptionIds.includes(option.id));
    if (correct.text.length > Math.max(...distractors.map((option) => option.text.length))) uniquelyLongest += 1;
  }
  return { single: single.length, uniquelyLongest };
}

test('the assessment census covers the complete 30-lesson bank', () => {
  assert.equal(lessons.length, 30);
  assert.equal(questions.length, 242);
  // Blueprint X1/X2 reconciliation converted CE-301-16-Q5 and CE-401-20-Q5 from numeric to multiple-choice.
  assert.equal(singleChoice.length, 186);
  assert.equal(multiSelect.length, 41);
});

test('every full-bank multi-select item has at least two keys and a genuine rejection', () => {
  const problems = [];
  for (const question of multiSelect) {
    if (question.correctOptionIds.length < 2) problems.push(`${question.id}: fewer than two keys`);
    if (question.correctOptionIds.length >= question.options.length) problems.push(`${question.id}: all options are correct`);
    if (new Set(question.correctOptionIds).size !== question.correctOptionIds.length) problems.push(`${question.id}: duplicate keys`);
    for (const id of question.correctOptionIds) {
      if (!question.options.some((option) => option.id === id)) problems.push(`${question.id}: dangling key ${id}`);
    }
  }
  assert.deepEqual(problems, []);
});

test('full-bank answer keys have no duplicate-option or universal-option ambiguity', () => {
  const problems = [];
  for (const question of questions.filter((item) => item.type === 'multiple-choice' || item.type === 'multi-select')) {
    if (question.type === 'multiple-choice' && question.correctOptionIds.length !== 1) {
      problems.push(`${question.id}: single-choice must have exactly one key`);
    }
    const ids = question.options.map((option) => option.id);
    if (new Set(ids).size !== ids.length) problems.push(`${question.id}: duplicate option IDs`);
    const texts = question.options.map((option) => normaliseOption(option.text));
    if (new Set(texts).size !== texts.length) problems.push(`${question.id}: duplicate or equivalent option text`);
    if (texts.some((text) => /^(all|none) of the above\b/.test(text))) problems.push(`${question.id}: universal option requires explicit disambiguation`);
  }
  assert.deepEqual(problems, []);
});

test('no bank has the extreme cue where every single-choice key is uniquely longest', (t) => {
  const census = Object.fromEntries(lessons.map((lesson) => [lesson.id, lengthCensus(lesson.quiz.questions)]));
  t.diagnostic(`Full-bank length census (diagnostic, not a positional quota): ${JSON.stringify(census)}`);
  const overall = lengthCensus(questions);
  t.diagnostic(`Course-wide uniquely-longest keys: ${overall.uniquelyLongest}/${overall.single}`);
  const problematicBanks = Object.entries(census)
    .filter(([, result]) => result.single > 0 && result.uniquelyLongest === result.single)
    .map(([id]) => id);
  assert.deepEqual(problematicBanks, [], 'Every key in a bank being uniquely longest is a systematic cue; repair the items rather than applying a positional quota');
});

test('CE-201-10 Q3 states an explicit contract/safety priority rule and has one matching order', () => {
  const lesson = readLesson('CE-201-10');
  const question = getQuestion('CE-201-10-Q3');
  assert.match(question.question, /priority rule/i);
  assert.match(question.question, /contract-current[^.]{0,120}(before|first)[^.]{0,120}safety-current|safety-current[^.]{0,120}(after|second)[^.]{0,120}contract-current/i);
  assert.equal(question.correctOptionIds.length, 1);
  assert.match(correctText(question), /^contract-current → safety-current → note-old → route-irrelevant$/);
  const orders = question.options.map((option) => option.text);
  assert.equal(new Set(orders).size, orders.length);
  assert.equal(orders.filter((text) => text === 'contract-current → safety-current → note-old → route-irrelevant').length, 1);
  assert.deepEqual(lesson.lab.data.selectionPriority, ['contract-current', 'safety-current']);
  assert.match(lesson.lab.data.priorityRule, /contract-current.*safety-current/i);
});

test('CE-101-06 assesses every irrelevance and failure category with a genuine distractor', () => {
  const question = getQuestion('CE-101-06-Q1');
  const answer = correctText(question).toLowerCase();
  for (const category of ['omission', 'irrelevance', 'staleness', 'conflict', 'unauthorised access', 'injection', 'excess context']) {
    assert.ok(answer.includes(category), `Missing ${category}`);
  }
  assert.ok(question.correctOptionIds.length < question.options.length);
  const rejected = question.options.filter((option) => !question.correctOptionIds.includes(option.id)).map((option) => option.text).join(' ');
  assert.match(rejected, /model weight|tool implementation|timeout threshold|latency/i);
});

test('PhD safety and reversal constants are explicitly illustrative and uncertain', () => {
  for (const id of ['CE-PHD-29', 'CE-PHD-30']) {
    const lesson = readLesson(id);
    const assumptions = lesson.lab.data.assessmentAssumptions;
    assert.ok(assumptions, `${id} needs an assumption register`);
    assert.match(assumptions.status, /illustrative assumption/i);
    assert.match(assumptions.status, /not .*calibration|not empirical/i);
    assert.match(assumptions.uncertainty, /uncertainty|not calibrated|must be justified/i);
    assert.ok(Object.keys(assumptions.constants).length >= 2, id);
    assert.match(getQuestion(`${id}-Q8`).modelAnswer, /hypothetical|fictional/i);
  }
});
