import { normaliseReviewSchedule } from './study-tools.js';

export const STORAGE_KEY = 'contextEngineeringCourseProgress';
export const PROGRESS_FORMAT = 'context-engineering-progress';
const COURSE_ID = 'context-engineering';
const MILESTONE_IDS = new Set(['PHD-NANO']);
const MAX_ATTEMPTS = 50;
const MAX_NOTE_LENGTH = 5000;
const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function createProgress() {
  return {
    version: 1,
    completedLessons: [],
    quizAttempts: {},
    notes: {},
    currentLessonId: null,
    reviewQueue: [],
    reviewSchedule: {},
    theme: 'light',
    lastVisited: null,
  };
}

export function completeMilestone(progress, milestoneId) {
  if (!MILESTONE_IDS.has(milestoneId)) throw new Error(`Unknown milestone: ${milestoneId}`);
  const next = JSON.parse(JSON.stringify(progress));
  if (!next.completedLessons.includes(milestoneId)) next.completedLessons.push(milestoneId);
  next.lastVisited = new Date().toISOString();
  return next;
}

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertSafeKeys(value, depth = 0) {
  if (depth > 6 || value === null || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (UNSAFE_KEYS.has(key)) throw new Error(`Unsafe progress key: ${key}`);
    assertSafeKeys(child, depth + 1);
  }
}

function assertAllowedFields(value, allowed, label) {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) throw new Error(`Unsafe or unknown ${label} field: ${key}`);
  }
}

function validLessonSet(lessons) {
  return new Set(lessons.map((lesson) => lesson.id));
}

export function normaliseProgress(input, lessons) {
  if (!isObject(input)) throw new Error('Progress must be an object.');
  assertSafeKeys(input);
  const allowed = new Set(['version', 'completedLessons', 'quizAttempts', 'notes', 'currentLessonId', 'reviewQueue', 'reviewSchedule', 'theme', 'lastVisited']);
  assertAllowedFields(input, allowed, 'progress');
  if (input.version !== 1) throw new Error('Unsupported progress version.');
  const lessonIds = validLessonSet(lessons);
  const progress = createProgress();

  if (!Array.isArray(input.completedLessons)) throw new Error('completedLessons must be an array.');
  progress.completedLessons = [...new Set(input.completedLessons)];
  for (const id of progress.completedLessons) {
    if (typeof id !== 'string' || (!lessonIds.has(id) && !MILESTONE_IDS.has(id))) throw new Error(`Unknown lesson in completedLessons: ${id}`);
  }

  if (!isObject(input.quizAttempts)) throw new Error('quizAttempts must be an object.');
  for (const [lessonId, attempts] of Object.entries(input.quizAttempts)) {
    if (!lessonIds.has(lessonId)) throw new Error(`Unknown lesson in quizAttempts: ${lessonId}`);
    if (!Array.isArray(attempts) || attempts.length > MAX_ATTEMPTS) throw new Error(`Invalid attempt history for ${lessonId}`);
    progress.quizAttempts[lessonId] = attempts.map((attempt) => {
      if (!isObject(attempt)) throw new Error('Quiz attempt must be an object.');
      assertSafeKeys(attempt);
      assertAllowedFields(attempt, new Set(['passed', 'score', 'completedAt', 'questionIds', 'conceptScores', 'selfAssessed']), 'quiz attempt');
      if (typeof attempt.passed !== 'boolean' || typeof attempt.score !== 'number' || !Number.isFinite(attempt.score) || attempt.score < 0 || attempt.score > 100) {
        throw new Error('Invalid quiz attempt score or pass flag.');
      }
      if (typeof attempt.completedAt !== 'string') throw new Error('Quiz attempt completedAt must be a string.');
      const clean = { passed: attempt.passed, score: attempt.score, completedAt: attempt.completedAt };
      if (attempt.selfAssessed !== undefined) {
        if (typeof attempt.selfAssessed !== 'boolean') throw new Error('selfAssessed must be a boolean.');
        clean.selfAssessed = attempt.selfAssessed;
      }
      if (attempt.questionIds !== undefined) {
        if (!Array.isArray(attempt.questionIds) || attempt.questionIds.some((id) => typeof id !== 'string')) throw new Error('Invalid questionIds.');
        clean.questionIds = [...attempt.questionIds];
      }
      if (attempt.conceptScores !== undefined) {
        if (!isObject(attempt.conceptScores)) throw new Error('conceptScores must be an object.');
        clean.conceptScores = { ...attempt.conceptScores };
        for (const score of Object.values(clean.conceptScores)) {
          if (typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 100) throw new Error('Invalid concept score.');
        }
      }
      return clean;
    });
  }

  if (!isObject(input.notes)) throw new Error('notes must be an object.');
  for (const [lessonId, note] of Object.entries(input.notes)) {
    if (!lessonIds.has(lessonId)) throw new Error(`Unknown lesson in notes: ${lessonId}`);
    if (typeof note !== 'string' || note.length > MAX_NOTE_LENGTH) throw new Error(`Invalid note for ${lessonId}`);
    progress.notes[lessonId] = note;
  }

  if (input.currentLessonId !== null && input.currentLessonId !== undefined) {
    if (typeof input.currentLessonId !== 'string' || !lessonIds.has(input.currentLessonId)) throw new Error('Unknown currentLessonId.');
    progress.currentLessonId = input.currentLessonId;
  }
  if (!Array.isArray(input.reviewQueue) || input.reviewQueue.length > 500 || input.reviewQueue.some((id) => typeof id !== 'string' || !id.startsWith('CE-'))) {
    throw new Error('Invalid reviewQueue.');
  }
  progress.reviewQueue = [...new Set(input.reviewQueue)];
  progress.reviewSchedule = normaliseReviewSchedule(input.reviewSchedule ?? {});
  if (input.theme !== undefined && input.theme !== 'light' && input.theme !== 'dark') throw new Error('Invalid theme.');
  if (input.theme) progress.theme = input.theme;
  if (input.lastVisited !== null && input.lastVisited !== undefined) {
    if (typeof input.lastVisited !== 'string' || input.lastVisited.length > 40) throw new Error('Invalid lastVisited.');
    progress.lastVisited = input.lastVisited;
  }
  return progress;
}

export function computeProgress(progress, lessons) {
  const lessonIds = validLessonSet(lessons);
  const completed = new Set(progress.completedLessons.filter((id) => lessonIds.has(id)));
  const total = lessons.length;
  return {
    completed: completed.size,
    total,
    percent: total === 0 ? 0 : Math.round((completed.size / total) * 100),
  };
}

export function canAccessLesson(lessonId, lessons, completedIds) {
  const lesson = lessons.find((item) => item.id === lessonId);
  if (!lesson) return false;
  if (lesson.number === 1) return true;
  const completed = new Set(completedIds);
  return (lesson.prerequisites ?? []).every((prerequisite) => completed.has(prerequisite));
}

export function recordQuizAttempt(progress, lessonId, attempt) {
  if (typeof lessonId !== 'string' || lessonId.length === 0) throw new Error('A lesson ID is required.');
  if (typeof attempt.passed !== 'boolean' || typeof attempt.score !== 'number' || !Number.isFinite(attempt.score) || attempt.score < 0 || attempt.score > 100) {
    throw new Error('Invalid quiz attempt.');
  }
  if (attempt.selfAssessed !== undefined && typeof attempt.selfAssessed !== 'boolean') {
    throw new Error('selfAssessed must be a boolean.');
  }
  const next = JSON.parse(JSON.stringify(progress));
  const completedAt = attempt.completedAt ?? new Date().toISOString();
  const clean = { passed: attempt.passed, score: attempt.score, completedAt };
  if (attempt.selfAssessed !== undefined) clean.selfAssessed = attempt.selfAssessed;
  if (attempt.questionIds) clean.questionIds = [...attempt.questionIds];
  if (attempt.conceptScores) clean.conceptScores = { ...attempt.conceptScores };
  const history = next.quizAttempts[lessonId] ?? [];
  history.push(clean);
  next.quizAttempts[lessonId] = history.slice(-MAX_ATTEMPTS);
  if (attempt.passed && !next.completedLessons.includes(lessonId)) next.completedLessons.push(lessonId);
  next.currentLessonId = lessonId;
  next.lastVisited = completedAt;
  return next;
}

export function exportProgress(progress, lessons, exportedAt = new Date().toISOString()) {
  const clean = normaliseProgress(progress, lessons);
  return JSON.stringify({
    format: PROGRESS_FORMAT,
    version: 1,
    courseId: COURSE_ID,
    exportedAt,
    progress: clean,
  }, null, 2);
}

export function importProgress(text, lessons) {
  let wrapper;
  try {
    wrapper = JSON.parse(text);
  } catch {
    throw new Error('Progress import is not valid JSON.');
  }
  if (!isObject(wrapper) || wrapper.format !== PROGRESS_FORMAT) throw new Error('Unsupported progress import format.');
  if (wrapper.version !== 1 || wrapper.courseId !== COURSE_ID) throw new Error('Progress import course or version mismatch.');
  assertSafeKeys(wrapper);
  assertAllowedFields(wrapper, new Set(['format', 'version', 'courseId', 'exportedAt', 'progress']), 'import');
  return normaliseProgress(wrapper.progress, lessons);
}

export function loadProgress(storage, lessons) {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return createProgress();
  try {
    return normaliseProgress(JSON.parse(raw), lessons);
  } catch {
    return createProgress();
  }
}

export function saveProgress(storage, progress) {
  storage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

export function addReviewItems(queue, details, limit = 500) {
  if (!Number.isInteger(limit) || limit < 1) throw new Error('Review queue limit must be positive.');
  const missed = details.filter((detail) => !detail.correct && typeof detail.questionId === 'string').map((detail) => detail.questionId);
  return [...new Set([...queue, ...missed])].slice(-limit);
}

export function clearReviewItem(queue, questionId, correct) {
  return correct ? queue.filter((id) => id !== questionId) : [...queue];
}
