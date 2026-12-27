import assert from 'node:assert/strict';
import test from 'node:test';
import {
  STORAGE_KEY,
  canAccessLesson,
  completeMilestone,
  computeProgress,
  createProgress,
  exportProgress,
  importProgress,
  recordQuizAttempt,
} from '../js/progress.js';

const lessons = [
  { id: 'CE-101-01', number: 1, prerequisites: [] },
  { id: 'CE-101-02', number: 2, prerequisites: ['CE-101-01'] },
  { id: 'CE-101-03', number: 3, prerequisites: ['CE-101-02'] },
];

test('progress uses the unique storage key and all-lesson denominator', () => {
  const progress = createProgress();
  progress.completedLessons.push('CE-101-01');
  assert.equal(STORAGE_KEY, 'contextEngineeringCourseProgress');
  assert.deepEqual(computeProgress(progress, lessons), { completed: 1, total: 3, percent: 33 });
});

test('only a passing attempt completes a lesson', () => {
  let progress = createProgress();
  progress = recordQuizAttempt(progress, 'CE-101-01', { passed: false, score: 40, completedAt: '2026-12-27T00:00:00Z' });
  assert.deepEqual(progress.completedLessons, []);
  assert.equal(progress.quizAttempts['CE-101-01'].length, 1);
  progress = recordQuizAttempt(progress, 'CE-101-01', { passed: true, score: 80, completedAt: '2026-12-27T00:01:00Z' });
  assert.deepEqual(progress.completedLessons, ['CE-101-01']);
  assert.equal(progress.quizAttempts['CE-101-01'].length, 2);
});

test('prerequisites are enforced for every navigation source', () => {
  assert.equal(canAccessLesson('CE-101-01', lessons, []), true);
  assert.equal(canAccessLesson('CE-101-02', lessons, []), false);
  assert.equal(canAccessLesson('CE-101-02', lessons, ['CE-101-01']), true);
  assert.equal(canAccessLesson('CE-101-03', lessons, ['CE-101-01']), false);
  assert.equal(canAccessLesson('CE-101-03', lessons, ['CE-101-01', 'CE-101-02']), true);
  assert.equal(canAccessLesson('UNKNOWN', lessons, ['CE-101-01']), false);
});

test('export and import round-trip valid progress and reject tampering', () => {
  const progress = recordQuizAttempt(createProgress(), 'CE-101-01', { passed: true, score: 100, completedAt: '2026-12-27T00:00:00Z' });
  progress.notes['CE-101-01'] = 'Review provenance';
  const text = exportProgress(progress, lessons, '2026-12-27T00:02:00Z');
  const restored = importProgress(text, lessons);
  assert.deepEqual(restored.completedLessons, ['CE-101-01']);
  assert.equal(restored.notes['CE-101-01'], 'Review provenance');
  assert.throws(() => importProgress('{"format":"other"}', lessons), /format/i);
  assert.throws(() => importProgress('{"format":"context-engineering-progress","version":1,"courseId":"context-engineering","progress":{"version":1,"completedLessons":["UNKNOWN"]}}', lessons), /unknown lesson/i);
  assert.throws(() => importProgress('{"format":"context-engineering-progress","version":1,"courseId":"context-engineering","progress":{"version":1,"completedLessons":[],"__proto__":{"polluted":true}}}', lessons), /unsafe/i);
});

test('formative self-assessment flags are preserved and validated', () => {
  const progress = recordQuizAttempt(createProgress(), 'CE-101-01', { passed: true, score: 80, selfAssessed: true, completedAt: '2026-12-27T00:00:00Z' });
  assert.equal(progress.quizAttempts['CE-101-01'][0].selfAssessed, true);
  const restored = importProgress(exportProgress(progress, lessons), lessons);
  assert.equal(restored.quizAttempts['CE-101-01'][0].selfAssessed, true);
  assert.throws(() => recordQuizAttempt(createProgress(), 'CE-101-01', { passed: true, score: 80, selfAssessed: 'yes' }), /selfAssessed/);
});

test('review schedule metadata round-trips and validates intervals', () => {
  const progress = createProgress();
  progress.reviewSchedule = {
    'CE-101-01-Q1': { intervalDays: 1, repetitions: 1, dueAt: '2026-12-28T00:00:00.000Z', lastReviewed: '2026-12-27T00:00:00.000Z' },
  };
  const restored = importProgress(exportProgress(progress, lessons), lessons);
  assert.equal(restored.reviewSchedule['CE-101-01-Q1'].intervalDays, 1);
  const tampered = JSON.parse(exportProgress(progress, lessons));
  tampered.progress.reviewSchedule['CE-101-01-Q1'].intervalDays = 99;
  assert.throws(() => importProgress(JSON.stringify(tampered), lessons), /interval/i);
});

test('nano-project milestone is validated, completed once, and preserved on import', () => {
  let progress = completeMilestone(createProgress(), 'PHD-NANO');
  progress = completeMilestone(progress, 'PHD-NANO');
  assert.deepEqual(progress.completedLessons, ['PHD-NANO']);
  assert.equal(canAccessLesson('CE-101-02', lessons, progress.completedLessons), false);
  const phdLessons = [
    { id: 'CE-PHD-28', number: 28, prerequisites: ['CE-PHD-27'] },
    { id: 'CE-PHD-29', number: 29, prerequisites: ['CE-PHD-28', 'PHD-NANO'] },
  ];
  assert.equal(canAccessLesson('CE-PHD-29', phdLessons, progress.completedLessons), false);
  const restored = importProgress(exportProgress(progress, lessons), lessons);
  assert.deepEqual(restored.completedLessons, ['PHD-NANO']);
  progress.completedLessons.push('CE-PHD-28');
  assert.equal(canAccessLesson('CE-PHD-29', phdLessons, progress.completedLessons), true);
  assert.throws(() => completeMilestone(createProgress(), 'OTHER-MILESTONE'), /milestone/i);
});

test('attempt history is bounded and notes are size-limited', () => {
  let progress = createProgress();
  for (let index = 0; index < 60; index += 1) {
    progress = recordQuizAttempt(progress, 'CE-101-01', { passed: false, score: 0, completedAt: `2026-12-27T00:00:${String(index).padStart(2, '0')}Z` });
  }
  assert.equal(progress.quizAttempts['CE-101-01'].length, 50);
  const text = exportProgress(progress, lessons);
  const tampered = JSON.parse(text);
  tampered.progress.notes['CE-101-01'] = 'x'.repeat(6000);
  assert.throws(() => importProgress(JSON.stringify(tampered), lessons), /note/i);
});
