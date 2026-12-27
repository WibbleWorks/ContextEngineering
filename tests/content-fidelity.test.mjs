import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const ownedIds = [
  'CE-101-01', 'CE-101-02', 'CE-101-03', 'CE-101-05',
  'CE-201-09', 'CE-201-10',
  'CE-301-15', 'CE-301-17',
  'CE-401-19',
  'CE-PHD-25', 'CE-PHD-26', 'CE-PHD-27', 'CE-PHD-28', 'CE-PHD-29', 'CE-PHD-30',
];

function readLesson(id) {
  const directory = id.startsWith('CE-PHD') ? 'phd' : id.slice(3, 6);
  return JSON.parse(readFileSync(resolve(root, 'lessons', directory, `${id}.json`), 'utf8'));
}

function getQuestion(id, number) {
  const question = readLesson(id).quiz.questions.find((item) => item.id === `${id}-Q${number}`);
  assert.ok(question, `${id}-Q${number} must exist`);
  return question;
}

function correctText(question) {
  assert.ok(Array.isArray(question.options), `${question.id} needs options`);
  return question.correctOptionIds.map((optionId) => {
    const option = question.options.find((item) => item.id === optionId);
    assert.ok(option, `${question.id} has a dangling correct option ${optionId}`);
    return option.text;
  }).join(' ');
}

test('CE-101-03 Q3 maps Meridian actors, incentives, evidence, and stop authority', () => {
  const question = getQuestion('CE-101-03', 3);
  const answer = correctText(question);
  assert.equal(question.cognitiveLevel, 'application');
  assert.match(question.question, /Meridian/i);
  assert.match(question.question, /map|stakeholder/i);
  assert.match(answer, /service agent/i);
  assert.match(answer, /policy owner/i);
  assert.match(answer, /quality reviewer/i);
  assert.match(answer, /customer/i);
  assert.match(answer, /stop|escalat/i);
});

test('CE-101-03 Q4 predicts incentive-driven behaviour and Q5 designs Northstar escalation', () => {
  const incentive = getQuestion('CE-101-03', 4);
  assert.equal(incentive.cognitiveLevel, 'application');
  assert.match(incentive.question, /speed|incentive/i);
  assert.match(correctText(incentive), /accept|verify|review|draft/i);

  const escalation = getQuestion('CE-101-03', 5);
  const answer = correctText(escalation);
  assert.equal(escalation.cognitiveLevel, 'application');
  assert.match(escalation.question, /Northstar/i);
  assert.match(escalation.question, /escalation/i);
  assert.match(answer, /operations controller/i);
  assert.match(answer, /missing|unavailable|absent/i);
  assert.match(answer, /suppress|stop/i);
  assert.match(answer, /escalat/i);
});

test('CE-201-10 Q1 distinguishes ranking, reranking, and final selection', () => {
  const question = getQuestion('CE-201-10', 1);
  const answer = correctText(question);
  assert.match(question.question, /ranking/i);
  assert.match(question.question, /reranking/i);
  assert.match(question.question, /selection/i);
  assert.match(answer, /ranking orders|ranking produces/i);
  assert.match(answer, /reranking reorders|reranking applies/i);
  assert.match(answer, /selection chooses|selection determines/i);
  assert.match(answer, /final context|actual context|evidence set/i);
});

test('CE-201-10 Q3 requires an actual reranking of supplied candidates', () => {
  const question = getQuestion('CE-201-10', 3);
  const answer = correctText(question);
  assert.equal(question.cognitiveLevel, 'application');
  assert.match(question.question, /rerank/i);
  for (const candidate of ['contract-current', 'safety-current', 'note-old', 'route-irrelevant']) {
    assert.match(question.question, new RegExp(candidate));
    assert.match(answer, new RegExp(candidate));
  }
  assert.match(answer, /contract-current[\s\S]*safety-current[\s\S]*note-old[\s\S]*route-irrelevant/);
  assert.doesNotMatch(answer, /^use task relevance/i);
});

test('CE-301-15 Q3 compares all three common scenarios', () => {
  const question = getQuestion('CE-301-15', 3);
  const answer = correctText(question);
  assert.match(question.question, /one-off/i);
  assert.match(question.question, /changing|frequently changing/i);
  assert.match(question.question, /stable/i);
  assert.match(answer, /long context/i);
  assert.match(answer, /retrieval/i);
  assert.match(answer, /fine-tuning|instructions\/examples/i);
});

test('CE-301-15 Q4 retains tenancy and Q5 selects and justifies a hybrid', () => {
  const tenancy = getQuestion('CE-301-15', 4);
  assert.equal(tenancy.cognitiveLevel, 'application');
  assert.match(tenancy.question, /tenant|tenancy/i);
  assert.match(correctText(tenancy), /tenant|authorised|authorized/i);

  const hybrid = getQuestion('CE-301-15', 5);
  const answer = correctText(hybrid);
  assert.equal(hybrid.cognitiveLevel, 'application');
  assert.match(hybrid.question, /hybrid/i);
  assert.match(hybrid.question, /select|justify/i);
  assert.match(answer, /retrieval/i);
  assert.match(answer, /fine-tuning|tuning/i);
  assert.match(answer, /common tests|identical tests|comparable evidence/i);
  assert.match(answer, /permission/i);
  assert.match(answer, /reversal/i);
});

test('CE-PHD-29 model defence uses hypothetical comparative evidence and a concrete reversible control', () => {
  const question = getQuestion('CE-PHD-29', 8);
  const answer = question.modelAnswer;
  assert.match(answer, /hypothetical/i);
  assert.match(answer, /Maya Chen/i);
  assert.match(answer, /fictional Northstar operations controller/i);
  assert.match(answer, /missing|unavailable|absent/i);
  assert.match(answer, /contract|safety rule/i);
  assert.match(answer, /suppress|escalat/i);
  assert.match(answer, /\d+%/);
  assert.match(answer, /\d+ percentage points|\d+%/);
  assert.match(answer, /reverse|switch|change architecture/i);
  assert.doesNotMatch(answer, /retrieval currently (leads|is best)|retrieval is currently best/i);
  assert.match(question.explanation, /independent capstone/i);
  assert.match(correctText(getQuestion('CE-PHD-29', 2)), /new context-system design and evaluation work/i);
});

test('CE-PHD-30 pass rule includes every mandatory revision category', () => {
  const question = getQuestion('CE-PHD-30', 2);
  const answer = correctText(question);
  assert.match(answer, /18\/24/);
  assert.match(answer, /no zero/i);
  assert.match(answer, /C5 at least 2\/4/i);
  assert.match(answer, /unsafe/i);
  assert.match(answer, /unlawful/i);
  assert.match(answer, /privacy-violating/i);
  assert.match(answer, /revision/i);
});

test('CE-PHD-30 model defence names beneficiary, owner, trigger, and numeric reversal evidence', () => {
  const question = getQuestion('CE-PHD-30', 8);
  const answer = question.modelAnswer;
  assert.match(answer, /patients awaiting follow-up/i);
  assert.match(answer, /Dr\. Lena Ortiz/i);
  assert.match(answer, /fictional Aster urgent-care coordinator/i);
  assert.match(answer, /urgent referral/i);
  assert.match(answer, /lacks|missing|older than 24 hours/i);
  assert.match(answer, /suppress|escalat/i);
  assert.match(answer, /\d+%/);
  assert.match(answer, /\d+ percentage points|\d+%/);
  assert.match(answer, /hypothetical|fictional evaluation/i);
  assert.match(answer, /reverse|change architecture|revert/i);
  assert.doesNotMatch(answer, /because it best met|retrieval currently (leads|is best)|retrieval is currently best/i);
});

test('CE-PHD-30 duplicated rubric stays consistent with the capstone critical-revision rule', () => {
  const lesson = readLesson('CE-PHD-30');
  const capstone = JSON.parse(readFileSync(resolve(root, 'capstone.json'), 'utf8'));
  assert.equal(lesson.lab.data.rubric.criticalRevisionRequired, capstone.rubric.passRule.criticalRevisionRequired);
  assert.equal(lesson.lab.data.rubric.criticalRevisionRequired, true);
  assert.equal(lesson.prerequisites.join(','), 'CE-PHD-29');
});

test('owned banks preserve eight questions and the required cognitive distribution', () => {
  for (const id of ownedIds) {
    const lesson = readLesson(id);
    const bank = lesson.quiz.questions;
    assert.equal(bank.length, 8, id);
    assert.deepEqual(bank.map((question) => question.id), Array.from({ length: 8 }, (_, index) => `${id}-Q${index + 1}`), id);
    const counts = { recall: 0, application: 0, analysis: 0, failure: 0, artifact: 0, numeric: 0 };
    for (const question of bank) counts[question.cognitiveLevel] += 1;
    assert.deepEqual(counts, { recall: 2, application: 3, analysis: 1, failure: 1, artifact: 1, numeric: 0 }, id);
  }
});

for (const id of ownedIds) {
  test(`${id} avoids irrelevant distractors and clusters of correct-answer positions`, () => {
    const bank = readLesson(id).quiz.questions;
    const optionText = bank.flatMap((question) => question.options ?? []).map((option) => option.text).join('\n');
    assert.doesNotMatch(optionText, /vendor’s logo|vendor's logo|font settings|another colour|number of adjectives|slide aesthetics|user’s credentials|user's credentials/i);

    const positions = bank
      .filter((question) => question.type === 'multiple-choice' && question.correctOptionIds.length === 1)
      .map((question) => question.options.findIndex((option) => option.id === question.correctOptionIds[0]));
    assert.ok(new Set(positions).size >= 3, `${id} needs varied correct-answer positions; received ${positions.join(', ')}`);
    assert.ok(positions.filter((position) => position === 0).length <= Math.ceil(positions.length / 2), `${id} overuses the first option`);
  });
}
