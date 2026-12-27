import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const ownedFiles = [
  'lessons/101/CE-101-04.json',
  'lessons/101/CE-101-06.json',
  'lessons/201/CE-201-07.json',
  'lessons/201/CE-201-08.json',
  'lessons/201/CE-201-11.json',
  'lessons/201/CE-201-12.json',
  'lessons/301/CE-301-13.json',
  'lessons/301/CE-301-14.json',
  'lessons/301/CE-301-18.json',
  'lessons/401/CE-401-21.json',
  'lessons/401/CE-401-23.json',
  'lessons/401/CE-401-24.json',
];

const lessons = ownedFiles.map((file) => ({
  file,
  lesson: JSON.parse(readFileSync(resolve(root, file), 'utf8')),
}));
const questions = lessons.flatMap(({ lesson }) => lesson.quiz.questions);
const singleChoice = questions.filter((question) => question.type === 'multiple-choice');
const multiSelect = questions.filter((question) => question.type === 'multi-select');

const domainTerms = {
  'CE-101-04': ['contract', 'source', 'evidence', 'controller', 'approval', 'recommendation', 'safety', 'answer', 'action', 'context', 'user', 'decision'],
  'CE-101-06': ['context', 'source', 'retrieval', 'approval', 'evidence', 'failure', 'draft', 'reviewer', 'control', 'omission', 'staleness', 'conflict', 'injection', 'register', 'model', 'retraining'],
  'CE-201-07': ['context', 'token', 'budget', 'retrieval', 'evidence', 'safety', 'latency', 'cost', 'source', 'cache', 'trace', 'window', 'task', 'output', 'constraint'],
  'CE-201-08': ['retrieval', 'retrieved', 'query', 'document', 'evidence', 'recall', 'grounding', 'citation', 'candidate', 'reranking', 'index', 'answer', 'abstain', 'lexical', 'vector', 'hybrid'],
  'CE-201-11': ['memory', 'history', 'state', 'preference', 'care plan', 'correction', 'expiry', 'consent', 'permission', 'audit', 'output', 'personalisation', 'retention', 'observation'],
  'CE-201-12': ['tool', 'result', 'permission', 'scope', 'route', 'approval', 'validation', 'output', 'credential', 'action', 'schema', 'freshness', 'denial', 'contract'],
  'CE-301-13': ['pipeline', 'stage', 'retrieval', 'authorisation', 'permission', 'evidence', 'fallback', 'timeout', 'draft', 'trace', 'orchestration', 'retry', 'owner', 'completeness', 'branch', 'agent'],
  'CE-301-14': ['retrieval', 'evidence', 'claim', 'citation', 'support', 'source', 'abstain', 'escalate', 'guidance', 'capacity', 'referral', 'baseline', 'grounding', 'link'],
  'CE-301-18': ['security', 'permission', 'authorisation', 'encryption', 'tenant', 'tool', 'retrieval', 'memory', 'prompt', 'injection', 'control', 'incident', 'quarantine', 'access', 'data', 'test'],
  'CE-401-21': ['governance', 'version', 'audit', 'approval', 'source', 'index', 'prompt', 'assembly', 'tool', 'rollback', 'compliance', 'artifact', 'approver', 'evidence', 'model'],
  'CE-401-23': ['role', 'raci', 'accountable', 'owner', 'team', 'policy', 'retrieval', 'incident', 'reviewer', 'capacity', 'escalation', 'operating model', 'central', 'federated', 'decision', 'authority'],
  'CE-401-24': ['roadmap', 'product', 'infrastructure', 'commodity', 'commoditisation', 'differentiation', 'evidence', 'customer', 'assembly', 'standard', 'price', 'market', 'map', 'build', 'buy', 'partner', 'exit', 'trust', 'integration'],
};

function questionById(id) {
  const question = questions.find((item) => item.id === id);
  assert.ok(question, `Missing owned question ${id}`);
  return question;
}

function correctOptions(question) {
  return question.options.filter((option) => question.correctOptionIds.includes(option.id));
}

function distractors(question) {
  return question.options.filter((option) => !question.correctOptionIds.includes(option.id));
}

test('owned banks preserve question IDs, option IDs, counts, cognitive distribution, and answer keys', () => {
  const standardDistribution = { recall: 2, application: 3, analysis: 1, failure: 1, artifact: 1, numeric: 0 };
  for (const { lesson } of lessons) {
    assert.equal(lesson.quiz.questions.length, 8, lesson.id);
    assert.deepEqual(lesson.quiz.questions.map((question) => question.id), Array.from({ length: 8 }, (_, index) => `${lesson.id}-Q${index + 1}`));
    const distribution = { recall: 0, application: 0, analysis: 0, failure: 0, artifact: 0, numeric: 0 };
    for (const question of lesson.quiz.questions) distribution[question.cognitiveLevel] += 1;
    const expected = lesson.id === 'CE-201-07'
      ? { ...standardDistribution, artifact: 0, numeric: 1 }
      : standardDistribution;
    assert.deepEqual(distribution, expected, lesson.id);

    for (const question of lesson.quiz.questions) {
      if (!question.options) continue;
      assert.deepEqual(question.options.map((option) => option.id).sort(), ['a', 'b', 'c', 'd'], question.id);
      if (question.correctOptionIds) {
        assert.equal(new Set(question.correctOptionIds).size, question.correctOptionIds.length, question.id);
        for (const id of question.correctOptionIds) {
          assert.ok(question.options.some((option) => option.id === id), `${question.id} has a dangling answer key`);
        }
      }
      if (question.correctOrder) {
        assert.deepEqual([...question.correctOrder].sort(), ['a', 'b', 'c', 'd'], question.id);
      }
    }
  }
  assert.equal(singleChoice.length, 75);
  assert.equal(multiSelect.length, 15);
});

test('single-choice correct answers are not concentrated in one source position', () => {
  const counts = [0, 0, 0, 0];
  for (const question of singleChoice) {
    assert.equal(question.correctOptionIds.length, 1, question.id);
    const index = question.options.findIndex((option) => option.id === question.correctOptionIds[0]);
    assert.ok(index >= 0, question.id);
    counts[index] += 1;
  }
  for (const [index, count] of counts.entries()) {
    assert.ok(count >= 12, `Source position ${String.fromCharCode(65 + index)} has only ${count} correct answers`);
  }
  assert.ok(Math.max(...counts) <= 27, `Correct-answer positions are too concentrated: ${counts}`);
});

test('correct-option length does not systematically cue answers within or across banks', () => {
  function census(bank) {
    const result = { single: bank.length, uniquelyLongest: 0, tiedForLongest: 0, uniquelyShortest: 0, tiedForShortest: 0 };
    for (const question of bank) {
      const correct = correctOptions(question)[0];
      const distractorLengths = distractors(question).map((option) => option.text.length);
      const longestDistractor = Math.max(...distractorLengths);
      const shortestDistractor = Math.min(...distractorLengths);
      if (correct.text.length > longestDistractor) result.uniquelyLongest += 1;
      if (correct.text.length >= longestDistractor) result.tiedForLongest += 1;
      if (correct.text.length < shortestDistractor) result.uniquelyShortest += 1;
      if (correct.text.length <= shortestDistractor) result.tiedForShortest += 1;
    }
    return result;
  }

  const overall = census(singleChoice);
  assert.ok(overall.uniquelyLongest / overall.single <= 0.30, `${overall.uniquelyLongest}/${overall.single} correct answers are uniquely longest`);
  assert.ok(overall.tiedForLongest / overall.single <= 0.45, `${overall.tiedForLongest}/${overall.single} correct answers are longest or tied`);
  assert.ok(overall.uniquelyShortest / overall.single <= 0.30, `${overall.uniquelyShortest}/${overall.single} correct answers are uniquely shortest`);
  assert.ok(overall.tiedForShortest / overall.single <= 0.45, `${overall.tiedForShortest}/${overall.single} correct answers are shortest or tied`);

  for (const { file, lesson } of lessons) {
    const local = census(lesson.quiz.questions.filter((question) => question.type === 'multiple-choice'));
    assert.ok(local.uniquelyLongest / local.single <= 0.45, `${file}: ${local.uniquelyLongest}/${local.single} correct answers are uniquely longest`);
    assert.ok(local.tiedForLongest / local.single <= 0.60, `${file}: ${local.tiedForLongest}/${local.single} correct answers are longest or tied`);
    assert.ok(local.uniquelyShortest / local.single <= 0.45, `${file}: ${local.uniquelyShortest}/${local.single} correct answers are uniquely shortest`);
    assert.ok(local.tiedForShortest / local.single <= 0.60, `${file}: ${local.tiedForShortest}/${local.single} correct answers are shortest or tied`);
  }
});

test('multi-select items have genuine rejections and preserve three-part concepts', () => {
  for (const question of multiSelect) {
    const correctCount = question.correctOptionIds.length;
    assert.ok(correctCount > 0 && correctCount < question.options.length, `${question.id} has no genuine rejection`);
  }
  const threeCorrect = multiSelect.filter((question) => question.correctOptionIds.length === 3).length;
  assert.ok(threeCorrect >= 5, `Only ${threeCorrect} multi-select items retain a genuine three-part concept`);
});

test('incorrect options are substantive and related to the assessed domain', () => {
  const problems = [];
  for (const { lesson } of lessons) {
    const terms = domainTerms[lesson.id];
    for (const question of lesson.quiz.questions) {
      if (!question.options || !question.correctOptionIds) continue;
      for (const option of distractors(question)) {
        const text = option.text.toLowerCase();
        if (option.text.length < 28) problems.push(`${question.id}/${option.id}: too short to be a substantive alternative`);
        if (!terms.some((term) => text.includes(term))) problems.push(`${question.id}/${option.id}: unrelated to ${lesson.id}`);
      }
    }
  }
  assert.deepEqual(problems, []);
});

test('the omission item offers alternative context-failure mechanisms', () => {
  const question = questionById('CE-101-06-Q3');
  const text = question.options.map((option) => option.text.toLowerCase()).join(' ');
  assert.match(text, /staleness/);
  assert.match(text, /conflict/);
  assert.match(text, /excess context/);
  assert.equal(correctOptions(question)[0].text, 'Context omission');
});

test('the encryption item distinguishes related identity, prompt, and tenant controls', () => {
  const question = questionById('CE-301-18-Q2');
  const text = question.options.map((option) => option.text.toLowerCase()).join(' ');
  assert.match(text, /authentication/);
  assert.match(text, /prompt/);
  assert.match(text, /tenant/);
});

test('the roadmap multi-select assesses portfolio choices instead of marking every option correct', () => {
  const question = questionById('CE-401-24-Q2');
  assert.deepEqual([...question.correctOptionIds].sort(), ['a', 'c']);
  const correctText = correctOptions(question).map((option) => option.text.toLowerCase()).join(' ');
  assert.match(correctText, /build, buy, partner, and exit/);
  assert.match(correctText, /remain-differentiated/);
});
