import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

import { APPROVED_LESSONS, validateCourse } from '../scripts/validate-course.mjs';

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
    const approved = APPROVED_LESSONS[index];
    lesson.id = approved ? approved.id : `CE-${level.idLevel}-${String(number).padStart(2, '0')}`;
    lesson.number = number;
    lesson.level = level.level;
    if (approved) {
      lesson.title = approved.title;
      lesson.estimatedMinutes = approved.minutes;
      lesson.prerequisites = [...approved.prerequisites];
      lesson.lab.type = approved.labType;
    } else {
      lesson.prerequisites = index === 0 ? [] : [lessons[index - 1].id];
    }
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

function makeLevelLessons(level, numbers) {
  const definition = LEVELS.find((candidate) => candidate.level === level);
  assert.ok(definition, `Unknown test level ${level}`);
  return numbers.map((number, index, orderedNumbers) => {
    const lesson = copyFixture();
    lesson.id = `CE-${definition.idLevel}-${String(number).padStart(2, '0')}`;
    lesson.number = number;
    lesson.level = level;
    lesson.prerequisites = index === 0 ? [] : [`CE-${definition.idLevel}-${String(orderedNumbers[index - 1]).padStart(2, '0')}`];
    lesson.quiz.passingScore = definition.passingScore;
    lesson.quiz.questions.forEach((question, questionIndex) => {
      question.id = `${lesson.id}-Q${questionIndex + 1}`;
    });
    return lesson;
  });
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

function runManifestDirectory(t, lessons) {
  const directory = mkdtempSync(join(tmpdir(), 'context-course-manifest-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));

  const levels = LEVELS.map(({ level }) => ({
    id: level,
    lessons: lessons
      .filter((lesson) => lesson.level === level)
      .map((lesson) => ({
        id: lesson.id,
        file: `${level === 'PhD' ? 'phd' : level}/${lesson.id}.json`,
      })),
  }));
  writeFileSync(join(directory, 'manifest.json'), JSON.stringify({ levels }));

  for (const lesson of lessons) {
    const levelDirectory = lesson.level === 'PhD' ? 'phd' : lesson.level;
    const absoluteDirectory = join(directory, levelDirectory);
    mkdirSync(absoluteDirectory, { recursive: true });
    writeFileSync(join(absoluteDirectory, `${lesson.id}.json`), JSON.stringify(lesson));
  }

  return spawnSync(process.execPath, [validatorPath, directory], { encoding: 'utf8' });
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

test('default validation accepts prerequisite-closed sparse levels at every approved starting number', async (t) => {
  for (const [levelIndex, definition] of LEVELS.entries()) {
    await t.test(`level ${definition.level}`, () => {
      const start = levelIndex * 6 + 1;
      const lessons = makeLevelLessons(definition.level, [start, start + 1]);
      const result = validateCourse(lessons);
      assert.equal(result.valid, true, result.errors.join('\n'));
      assert.deepEqual(result.stats, { lessons: 2, questions: 16 });
    });
  }
});

test('default validation allows empty levels before, between, and after authored levels', () => {
  const lessons = [
    ...makeLevelLessons('301', [13]),
    ...makeLevelLessons('PhD', [25]),
  ];
  const result = validateCourse(lessons);
  assert.equal(result.valid, true, result.errors.join('\n'));
});

test('default validation preserves approved level order across sparse levels', () => {
  const lessons = [
    ...makeLevelLessons('PhD', [25]),
    ...makeLevelLessons('301', [13]),
  ];
  assertError(validateCourse(lessons), /approved level order/i);
});

test('default validation rejects a gap within a nonempty level', () => {
  const result = validateCourse(makeLevelLessons('301', [13, 15]));
  assertError(result, /contiguous lesson number 14 for level 301/i);
});

test('default validation rejects duplicate lesson IDs in a sparse level', () => {
  const lessons = makeLevelLessons('301', [13, 14]);
  lessons[1].id = lessons[0].id;
  assertError(validateCourse(lessons), /duplicate lesson id "CE-301-13"/i);
});

test('default validation rejects duplicate level-local lesson numbers', () => {
  const lessons = makeLevelLessons('301', [13, 14]);
  lessons[1].number = 13;
  lessons[1].id = 'CE-301-13';
  assertError(validateCourse(lessons), /contiguous lesson number 14 for level 301/i);
});

test('default validation rejects a number outside the level range even when its ID agrees', () => {
  const lesson = makeLevelLessons('301', [13])[0];
  lesson.number = 1;
  lesson.id = 'CE-301-01';
  assertError(validateCourse([lesson]), /contiguous lesson number 13 for level 301/i);
});

test('default validation rejects sparse lesson ID and level identity mismatches', () => {
  const lesson = makeLevelLessons('301', [13])[0];
  lesson.id = 'CE-401-13';
  assertError(validateCourse([lesson]), /id.*expected CE-301-13/i);
});

test('sparse partial courses still require every ordinary prerequisite to be present', () => {
  const lesson = makeLevelLessons('301', [13])[0];
  lesson.prerequisites = ['CE-201-12'];
  assertError(validateCourse([lesson]), /unknown prerequisite "CE-201-12"/i);
});

test('final validation retains the global approved order for a level-local sparse slice', () => {
  const lessons = makeLevelLessons('301', [13]);
  assert.equal(validateCourse(lessons).valid, true);
  const result = validateCourse(lessons, { final: true });
  assertError(result, /contiguous lesson number 1/i);
  assertError(result, /exactly 30 lessons/i);
  assertError(result, /exactly 242 questions/i);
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

test('final validation enforces the approved blueprint mapping and arithmetic', () => {
  const mutations = [
    (course) => { course.lessons[0].title = 'Generic Lesson'; },
    (course) => { course.lessons[3].estimatedMinutes = 5; },
    (course) => { course.lessons[7].prerequisites = ['CE-101-06']; },
    (course) => { course.lessons[12].lab.type = 'context-map'; },
    (course) => { course.lessons[15].quiz.questions.pop(); course.lessons[16].quiz.questions.push(structuredClone(course.lessons[16].quiz.questions.at(-1))); },
    (course) => { course.lessons[2].quiz.questions[0].id = 'WRONG-Q1'; },
  ];
  for (const mutate of mutations) {
    const course = makeCourse(30, { 15: 9, 19: 9 });
    mutate(course);
    assert.equal(validateCourse(course, { final: true }).valid, false);
  }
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

test('CLI directory accepts an empty manifest', (t) => {
  const result = runManifestDirectory(t, []);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /0 lessons.*0 questions/i);
});

test('CLI directory loads nested partial lessons', (t) => {
  const result = runManifestDirectory(t, makeCourse(25).lessons);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /25 lessons.*200 questions/i);
});

const ID_IDENTITY_CASES = [
  { level: '101', number: 1, expectedId: 'CE-101-01', wrongLevelId: 'CE-201-01', wrongNumberId: 'CE-101-02' },
  { level: '201', number: 7, expectedId: 'CE-201-07', wrongLevelId: 'CE-301-07', wrongNumberId: 'CE-201-08' },
  { level: '301', number: 13, expectedId: 'CE-301-13', wrongLevelId: 'CE-401-13', wrongNumberId: 'CE-301-14' },
  { level: '401', number: 19, expectedId: 'CE-401-19', wrongLevelId: 'CE-PHD-19', wrongNumberId: 'CE-401-20' },
  { level: 'PhD', number: 25, expectedId: 'CE-PHD-25', wrongLevelId: 'CE-101-25', wrongNumberId: 'CE-PHD-26' },
];

test('lesson ID identity matches level and number at every level', async (t) => {
  for (const testCase of ID_IDENTITY_CASES) {
    await t.test(`${testCase.level} accepts the matching ID`, () => {
      const course = makeCourse(testCase.number);
      const lesson = course.lessons.at(-1);
      assert.equal(lesson.level, testCase.level);
      assert.equal(lesson.id, testCase.expectedId);
      const result = validateCourse(course);
      assert.equal(result.valid, true, result.errors.join('\n'));
    });

    for (const [identity, id] of [
      ['level', testCase.wrongLevelId],
      ['number', testCase.wrongNumberId],
    ]) {
      await t.test(`${testCase.level} rejects an ID with the wrong ${identity}`, () => {
        const course = makeCourse(testCase.number);
        course.lessons.at(-1).id = id;
        assertError(
          validateCourse(course),
          new RegExp(`id.*expected ${testCase.expectedId}`, 'i'),
        );
      });
    }
  }
});

test('question type optional fields always follow their schema types', async (t) => {
  const cases = [
    ['multiple-choice answer', 0, 'answer', 'not-a-number', /answer.*finite number/i],
    ['multi-select correctOrder', 1, 'correctOrder', 'a', /correctOrder.*array/i],
    ['ordering correctOptionIds', 2, 'correctOptionIds', 'a', /correctOptionIds.*array/i],
    ['numeric modelAnswer', 3, 'modelAnswer', 42, /modelAnswer.*non-empty string/i],
    ['constructed-response tolerance', 4, 'tolerance', 'wide', /tolerance.*non-negative finite number/i],
    ['constructed-response unit', 4, 'unit', 17, /unit.*non-empty string/i],
    ['numeric rubric', 3, 'rubric', 'none', /rubric.*array of rubric criteria/i],
  ];

  for (const [name, questionIndex, field, value, pattern] of cases) {
    await t.test(name, () => {
      const lesson = copyFixture();
      lesson.quiz.questions[questionIndex][field] = value;
      assertError(validateCourse([lesson]), pattern);
    });
  }
});

test('PHD-NANO is accepted only as the Lesson 29 nano-project milestone', () => {
  const course = makeCourse(29);
  course.lessons[28].prerequisites = ['CE-PHD-28', 'PHD-NANO'];
  assert.equal(validateCourse(course.lessons).valid, true);
});

test('PHD-NANO is rejected on other lessons and unknown milestones remain rejected', () => {
  const wrongLesson = makeCourse(29);
  wrongLesson.lessons[27].prerequisites = ['CE-PHD-27', 'PHD-NANO'];
  assertError(validateCourse(wrongLesson.lessons), /unknown prerequisite "PHD-NANO"/);

  const unknownMilestone = makeCourse(29);
  unknownMilestone.lessons[28].prerequisites = ['CE-PHD-28', 'PHD-OTHER'];
  assertError(validateCourse(unknownMilestone.lessons), /unknown prerequisite "PHD-OTHER"/);
});

test('source reviewedAt requires a real ISO calendar date', () => {
  const invalid = copyFixture();
  invalid.sources[0].reviewedAt = 'not-a-date';
  assertError(validateCourse([invalid]), /reviewedAt.*date/i);
  const impossible = copyFixture();
  impossible.sources[0].reviewedAt = '2026-02-30';
  assertError(validateCourse([impossible]), /reviewedAt.*date/i);
  const valid = copyFixture();
  valid.sources[0].reviewedAt = '2026-12-27';
  assert.equal(validateCourse([valid]).valid, true);
});

test('JSON Schema nonEmptyString also rejects whitespace-only values', () => {
  const schema = JSON.parse(readFileSync(new URL('../lessons/lesson.schema.json', import.meta.url), 'utf8'));
  assert.ok(schema.$defs.nonEmptyString.pattern, 'nonEmptyString pattern is present');
  assert.match(schema.$defs.nonEmptyString.pattern, /\\S/);
});
