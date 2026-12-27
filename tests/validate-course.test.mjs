import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

import { validateCourse } from '../scripts/validate-course.mjs';

const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/valid-lesson.json', import.meta.url), 'utf8'),
);
const validatorPath = fileURLToPath(new URL('../scripts/validate-course.mjs', import.meta.url));

const REQUIRED_LESSON_FIELDS = [
  'id',
  'number',
  'level',
  'title',
  'subtitle',
  'estimatedMinutes',
  'difficulty',
  'prerequisites',
  'outcomes',
  'concepts',
  'openingExample',
  'businessLens',
  'technicalLens',
  'content',
  'workedExample',
  'exercise',
  'misconception',
  'failureModes',
  'lab',
  'quiz',
  'sources',
  'casePacks',
];

const REQUIRED_QUESTION_FIELDS = [
  'id',
  'type',
  'cognitiveLevel',
  'question',
  'explanation',
  'difficulty',
  'concept',
];

const LEVELS = [
  { level: '101', idLevel: '101', passingScore: 60 },
  { level: '201', idLevel: '201', passingScore: 70 },
  { level: '301', idLevel: '301', passingScore: 75 },
  { level: '401', idLevel: '401', passingScore: 80 },
  { level: 'PhD', idLevel: 'PHD', passingScore: 80 },
];

function copyFixture() {
  return structuredClone(fixture);
}

function makeCourse(lessonCount, questionsByIndex = {}) {
  const lessons = [];

  for (let index = 0; index < lessonCount; index += 1) {
    const number = index + 1;
    const level = LEVELS[Math.floor(index / 6)];
    const lesson = copyFixture();
    lesson.id = `CE-${level.idLevel}-${String(number).padStart(2, '0')}`;
    lesson.number = number;
    lesson.level = level.level;
    lesson.prerequisites = index === 0 ? [] : [lessons[index - 1].id];
    lesson.quiz.passingScore = level.passingScore;
    lesson.quiz.questions.forEach((question, questionIndex) => {
      question.id = `${lesson.id}-Q${questionIndex + 1}`;
    });

    const questionCount = questionsByIndex[index] ?? 8;
    while (lesson.quiz.questions.length < questionCount) {
      const question = structuredClone(lesson.quiz.questions.at(-1));
      question.id = `${lesson.id}-Q${lesson.quiz.questions.length + 1}`;
      question.cognitiveLevel = 'artifact';
      lesson.quiz.questions.push(question);
    }

    lessons.push(lesson);
  }

  return { lessons };
}

function assertError(result, pattern) {
  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((error) => pattern.test(error)),
    `Expected an error matching ${pattern}, received:\n${result.errors.join('\n')}`,
  );
}

function runValidator(t, course, ...args) {
  const directory = mkdtempSync(join(tmpdir(), 'context-course-validator-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const coursePath = join(directory, 'course.json');
  writeFileSync(coursePath, JSON.stringify(course));
  return spawnSync(process.execPath, [validatorPath, ...args, coursePath], {
    encoding: 'utf8',
  });
}

test('accepts an empty or complete partial course by default', () => {
  assert.deepEqual(validateCourse({ lessons: [] }), {
    valid: true,
    errors: [],
    stats: { lessons: 0, questions: 0 },
  });

  const result = validateCourse(makeCourse(2));
  assert.equal(result.valid, true, result.errors.join('\n'));
  assert.deepEqual(result.stats, { lessons: 2, questions: 16 });
});

test('accepts a single lesson array as a partial course', () => {
  const result = validateCourse([copyFixture()]);
  assert.equal(result.valid, true, result.errors.join('\n'));
});

test('rejects duplicate lesson IDs', () => {
  const course = makeCourse(2);
  course.lessons[1].id = course.lessons[0].id;
  assertError(validateCourse(course), /duplicate lesson id/i);
});

test('rejects duplicate question IDs across the course', () => {
  const course = makeCourse(2);
  course.lessons[1].quiz.questions[0].id = course.lessons[0].quiz.questions[0].id;
  assertError(validateCourse(course), /duplicate question id/i);
});

test('rejects noncontiguous lesson numbers', () => {
  const course = makeCourse(2);
  course.lessons[1].number = 3;
  assertError(validateCourse(course), /contiguous lesson number 2/i);
});

test('rejects unknown, self, and forward prerequisites', async (t) => {
  await t.test('unknown lesson', () => {
    const course = makeCourse(2);
    course.lessons[1].prerequisites = ['CE-101-99'];
    assertError(validateCourse(course), /unknown prerequisite/i);
  });

  await t.test('self prerequisite', () => {
    const course = makeCourse(2);
    course.lessons[1].prerequisites = [course.lessons[1].id];
    assertError(validateCourse(course), /own prerequisite|self-prerequisite/i);
  });

  await t.test('forward prerequisite', () => {
    const course = makeCourse(2);
    course.lessons[0].prerequisites = [course.lessons[1].id];
    assertError(validateCourse(course), /earlier lesson/i);
  });
});

test('enforces the passing score for every level', async (t) => {
  for (const level of LEVELS) {
    await t.test(level.level, () => {
      const course = makeCourse(1);
      course.lessons[0].level = level.level;
      course.lessons[0].quiz.passingScore = level.passingScore === 60 ? 70 : 60;
      assertError(
        validateCourse(course),
        new RegExp(`passingScore.*${level.passingScore}`, 'i'),
      );
    });
  }
});

test('rejects every missing required lesson field', async (t) => {
  for (const field of REQUIRED_LESSON_FIELDS) {
    await t.test(field, () => {
      const lesson = copyFixture();
      delete lesson[field];
      assertError(validateCourse([lesson]), new RegExp(`lessons\\[0\\].*${field}`));
    });
  }
});

test('rejects missing required nested lesson fields', async (t) => {
  const cases = [
    ['exercise.guided', (lesson) => delete lesson.exercise.guided],
    ['misconception.claim', (lesson) => delete lesson.misconception.claim],
    ['lab.data', (lesson) => delete lesson.lab.data],
    ['quiz.questions', (lesson) => delete lesson.quiz.questions],
  ];

  for (const [field, mutate] of cases) {
    await t.test(field, () => {
      const lesson = copyFixture();
      mutate(lesson);
      const leafField = field.split('.').at(-1);
      assertError(validateCourse([lesson]), new RegExp(leafField));
    });
  }
});

test('rejects every missing required question field', async (t) => {
  for (const field of REQUIRED_QUESTION_FIELDS) {
    await t.test(field, () => {
      const lesson = copyFixture();
      delete lesson.quiz.questions[0][field];
      assertError(validateCourse([lesson]), new RegExp(`questions\\[0\\].*${field}`));
    });
  }
});

test('rejects invalid question types and cognitive levels', () => {
  const invalidType = copyFixture();
  invalidType.quiz.questions[0].type = 'essay';
  assertError(validateCourse([invalidType]), /invalid question type/i);

  const invalidLevel = copyFixture();
  invalidLevel.quiz.questions[0].cognitiveLevel = 'guessing';
  assertError(validateCourse([invalidLevel]), /invalid cognitiveLevel/i);
});

test('enforces type-specific answer rules', async (t) => {
  const cases = [
    ['multiple-choice with no correct option', 0, (question) => { question.correctOptionIds = []; }, /correctOptionIds.*exactly one/i],
    ['multiple-choice with two correct options', 0, (question) => { question.correctOptionIds = ['a', 'b']; }, /correctOptionIds.*exactly one/i],
    ['multi-select with one correct option', 1, (question) => { question.correctOptionIds = ['a']; }, /correctOptionIds.*at least two/i],
    ['unknown correct option', 0, (question) => { question.correctOptionIds = ['missing']; }, /unknown option/i],
    ['ordering that is not a permutation', 2, (question) => { question.correctOrder = ['collect', 'collect', 'evaluate']; }, /correctOrder.*permutation/i],
    ['numeric with negative tolerance', 3, (question) => { question.tolerance = -1; }, /tolerance.*non-negative/i],
    ['constructed-response without rubric criteria', 4, (question) => { question.rubric = []; }, /rubric.*at least one/i],
  ];

  for (const [name, questionIndex, mutate, pattern] of cases) {
    await t.test(name, () => {
      const lesson = copyFixture();
      mutate(lesson.quiz.questions[questionIndex]);
      assertError(validateCourse([lesson]), pattern);
    });
  }
});

test('enforces quiz bank size and five-item sampling', () => {
  const smallBank = copyFixture();
  smallBank.quiz.questions = smallBank.quiz.questions.slice(0, 7);
  assertError(validateCourse([smallBank]), /8–10|8-10/);

  const wrongSample = copyFixture();
  wrongSample.quiz.sampleSize = 4;
  assertError(validateCourse([wrongSample]), /sampleSize.*5/);
});

test('enforces every minimum cognitive distribution category', async (t) => {
  const cases = [
    ['two recall items', [0, 1], 'analysis', /cognitive distribution.*recall/i],
    ['three application items', [2, 3, 4], 'recall', /cognitive distribution.*application/i],
    ['one analysis item', [5], 'recall', /cognitive distribution.*analysis/i],
    ['one failure item', [6], 'recall', /cognitive distribution.*failure/i],
    ['one artifact or numeric item', [7], 'recall', /cognitive distribution.*(artifact.*numeric|artifact\/numeric)/i],
  ];

  for (const [name, indexes, replacement, pattern] of cases) {
    await t.test(name, () => {
      const lesson = copyFixture();
      for (const index of indexes) {
        lesson.quiz.questions[index].cognitiveLevel = replacement;
      }
      assertError(validateCourse([lesson]), pattern);
    });
  }
});

test('enforces two to four measurable outcomes', () => {
  const lesson = copyFixture();
  lesson.outcomes = ['Only one outcome'];
  assertError(validateCourse([lesson]), /outcomes.*2–4|outcomes.*2-4/);
});

test('final validation accepts exactly 30 lessons and 242 questions', () => {
  const course = makeCourse(30, { 15: 9, 19: 9 });
  const result = validateCourse(course, { final: true });
  assert.equal(result.valid, true, result.errors.join('\n'));
  assert.deepEqual(result.stats, { lessons: 30, questions: 242 });
});

test('final validation rejects incorrect lesson and question totals', () => {
  const shortCourse = makeCourse(29, { 15: 9, 19: 9 });
  assertError(validateCourse(shortCourse, { final: true }), /exactly 30 lessons/i);

  const shortBankCourse = makeCourse(30, { 15: 9, 19: 9 });
  shortBankCourse.lessons[15].quiz.questions.pop();
  assertError(validateCourse(shortBankCourse, { final: true }), /exactly 242 questions/i);
});

test('final validation requires six lessons at each level', () => {
  const course = makeCourse(30, { 15: 9, 19: 9 });
  course.lessons[29].level = '401';
  course.lessons[29].quiz.passingScore = 80;
  assertError(validateCourse(course, { final: true }), /six lessons.*PhD|PhD.*six lessons/i);
});

test('CLI accepts a partial course by default', (t) => {
  const result = runValidator(t, makeCourse(1));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /1 lesson.*8 questions/i);
});

test('CLI --final enforces exactly 30 lessons and 242 questions', (t) => {
  const valid = runValidator(t, makeCourse(30, { 15: 9, 19: 9 }), '--final');
  assert.equal(valid.status, 0, valid.stderr);
  assert.match(valid.stdout, /30 lessons.*242 questions/i);

  const invalid = runValidator(t, makeCourse(29, { 15: 9, 19: 9 }), '--final');
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /exactly 30 lessons/i);
  assert.match(invalid.stderr, /exactly 242 questions/i);
});
