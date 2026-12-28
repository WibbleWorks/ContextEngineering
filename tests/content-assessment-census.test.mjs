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
  let uniquelyShortest = 0;
  for (const question of single) {
    const correct = correctOptions(question)[0];
    const distractors = question.options.filter((option) => !question.correctOptionIds.includes(option.id));
    const longestDistractor = Math.max(...distractors.map((option) => option.text.length));
    const shortestDistractor = Math.min(...distractors.map((option) => option.text.length));
    if (correct.text.length > longestDistractor) uniquelyLongest += 1;
    if (correct.text.length < shortestDistractor) uniquelyShortest += 1;
  }
  return {
    single: single.length,
    uniquelyLongest,
    uniquelyShortest,
    uniquelyExtremal: uniquelyLongest + uniquelyShortest,
  };
}

function positionCensus(bank) {
  const single = bank.filter((question) => question.type === 'multiple-choice');
  const positions = [0, 0, 0, 0];
  for (const question of single) {
    const index = question.options.findIndex((option) => option.id === question.correctOptionIds[0]);
    assert.ok(index >= 0, question.id);
    positions[index] += 1;
  }
  return { single: single.length, positions };
}

test('the assessment census covers the complete 30-lesson bank', () => {
  assert.equal(lessons.length, 30);
  assert.equal(questions.length, 242);
  // CE-301-16-Q5 and CE-401-20-Q5 are multiple-choice application/failure items; Q9 remains a true numeric X1 in both banks.
  assert.equal(singleChoice.length, 184);
  assert.equal(multiSelect.length, 41);
  assert.equal(questions.filter((question) => question.type === 'numeric').length, 8);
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

test('no bank has an extreme correct-option length cue', (t) => {
  const census = Object.fromEntries(lessons.map((lesson) => [lesson.id, lengthCensus(lesson.quiz.questions)]));
  t.diagnostic(`Full-bank length census (diagnostic, not a global quota): ${JSON.stringify(census)}`);
  const overall = lengthCensus(questions);
  t.diagnostic(`Course-wide uniquely longest/shortest keys: ${overall.uniquelyLongest}/${overall.uniquelyShortest} of ${overall.single}`);
  const problems = [];
  for (const [id, result] of Object.entries(census)) {
    if (result.single === 0) continue;
    if (result.uniquelyLongest === result.single) problems.push(`${id}: every single-choice key is uniquely longest`);
    if (result.uniquelyShortest === result.single) problems.push(`${id}: every single-choice key is uniquely shortest`);
    if (result.uniquelyExtremal / result.single > 0.75) {
      problems.push(`${id}: ${result.uniquelyExtremal}/${result.single} keys are uniquely longest or uniquely shortest`);
    }
  }
  assert.deepEqual(problems, [], 'Extreme per-bank length cues need distractor rewrites rather than a global quota');
});

test('no bank concentrates single-choice answers in the first position', (t) => {
  const census = Object.fromEntries(lessons.map((lesson) => [lesson.id, positionCensus(lesson.quiz.questions)]));
  t.diagnostic(`Full-bank answer-position census (diagnostic, not a global quota): ${JSON.stringify(census)}`);
  const problems = [];
  for (const [id, result] of Object.entries(census)) {
    if (result.single === 0) continue;
    const [first] = result.positions;
    if (first > Math.ceil(result.single / 2)) {
      problems.push(`${id}: ${first}/${result.single} correct answers are first (${result.positions.join('/')})`);
    }
  }
  assert.deepEqual(problems, [], 'First-position concentration is a systematic cue; reorder options rather than applying a global positional quota');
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
