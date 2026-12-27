import { normaliseReviewSchedule } from './study-tools.js';
import { capstoneResultPasses, evaluateCapstone } from './capstone-shared.js';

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
    completionEvidence: {},
    notes: {},
    currentLessonId: null,
    reviewQueue: [],
    reviewSchedule: {},
    milestoneEvidence: null,
    capstoneResult: null,
    theme: 'light',
    lastVisited: null,
  };
}

export function completeMilestone(progress, milestoneId) {
  if (!MILESTONE_IDS.has(milestoneId)) throw new Error(`Unknown milestone: ${milestoneId}`);
  const next = JSON.parse(JSON.stringify(progress));
  if (!next.completedLessons.includes(milestoneId)) next.completedLessons.push(milestoneId);
  next.milestoneEvidence = {
    completedAt: new Date().toISOString(),
    requirements: [
      'Research question and comparable baseline',
      'Holdout, metrics, and risk slices',
      'Limitations and reproducibility materials',
      'Risk review and a decision-changing result',
    ],
  };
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

function rawAttemptRatio(attempt) {
  if (attempt.earned !== undefined || attempt.possible !== undefined) {
    const { earned, possible } = attempt;
    if (typeof earned !== 'number' || typeof possible !== 'number' || !Number.isFinite(earned) || !Number.isFinite(possible) || earned < 0 || possible <= 0 || earned > possible) {
      throw new Error('Invalid raw quiz earned/possible evidence.');
    }
    if (attempt.score !== Math.round((earned / possible) * 100)) throw new Error('Quiz score does not match its raw earned/possible ratio.');
    return { earned, possible };
  }
  const conceptScores = Object.values(attempt.conceptScores ?? {});
  if (conceptScores.length > 0 && conceptScores.every((score) => isObject(score) && typeof score.earned === 'number' && typeof score.possible === 'number')) {
    const earned = conceptScores.reduce((total, score) => total + score.earned, 0);
    const possible = conceptScores.reduce((total, score) => total + score.possible, 0);
    if (possible <= 0 || earned < 0 || earned > possible || attempt.score !== Math.round((earned / possible) * 100)) {
      throw new Error('Quiz score does not match its concept-score ratio.');
    }
    return { earned, possible };
  }
  return null;
}

function validateAttemptEvidence(attempt, lesson) {
  const raw = rawAttemptRatio(attempt);
  const passingScore = lesson?.quiz?.passingScore;
  if (typeof passingScore !== 'number') return;
  if (raw) {
    const expectedPassed = (raw.earned / raw.possible) * 100 >= passingScore;
    if (attempt.passed !== expectedPassed) throw new Error(`Quiz pass flag does not match the raw ratio for ${lesson.id}.`);
    return;
  }
  // Legacy attempts only have a rounded score. Equality is ambiguous at the raw-ratio boundary.
  if ((attempt.passed && attempt.score < passingScore) || (!attempt.passed && attempt.score > passingScore)) {
    throw new Error(`Quiz pass flag and rounded score are inconsistent for ${lesson.id}.`);
  }
}

function normaliseAttempt(attempt, lesson) {
  if (!isObject(attempt)) throw new Error('Quiz attempt must be an object.');
  assertSafeKeys(attempt);
  assertAllowedFields(attempt, new Set(['passed', 'score', 'earned', 'possible', 'completedAt', 'questionIds', 'conceptScores', 'selfAssessed']), 'quiz attempt');
  if (typeof attempt.passed !== 'boolean' || typeof attempt.score !== 'number' || !Number.isFinite(attempt.score) || attempt.score < 0 || attempt.score > 100) {
    throw new Error('Invalid quiz attempt score or pass flag.');
  }
  if (typeof attempt.completedAt !== 'string') throw new Error('Quiz attempt completedAt must be a string.');
  const clean = { passed: attempt.passed, score: attempt.score, completedAt: attempt.completedAt };
  if (attempt.earned !== undefined || attempt.possible !== undefined) {
    clean.earned = attempt.earned;
    clean.possible = attempt.possible;
  }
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
    clean.conceptScores = {};
    for (const [concept, score] of Object.entries(attempt.conceptScores)) {
      if (typeof score === 'number') {
        if (!Number.isFinite(score) || score < 0 || score > 100) throw new Error(`Invalid concept score for ${concept}.`);
        clean.conceptScores[concept] = score;
      } else if (isObject(score)) {
        assertAllowedFields(score, new Set(['earned', 'possible', 'percent']), 'concept score');
        const { earned, possible, percent } = score;
        if (![earned, possible, percent].every((value) => typeof value === 'number' && Number.isFinite(value)) || earned < 0 || possible <= 0 || earned > possible || percent < 0 || percent > 100) {
          throw new Error(`Invalid nested concept score for ${concept}.`);
        }
        clean.conceptScores[concept] = { earned, possible, percent };
      } else {
        throw new Error(`Invalid concept score for ${concept}.`);
      }
    }
  }
  validateAttemptEvidence(clean, lesson);
  return clean;
}

export function normaliseProgress(input, lessons, { requirePassingAttempts = false, capstone = null } = {}) {
  if (!isObject(input)) throw new Error('Progress must be an object.');
  assertSafeKeys(input);
  const allowed = new Set(['version', 'completedLessons', 'quizAttempts', 'completionEvidence', 'notes', 'currentLessonId', 'reviewQueue', 'reviewSchedule', 'milestoneEvidence', 'capstoneResult', 'theme', 'lastVisited']);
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
    const lesson = lessons.find((item) => item.id === lessonId);
    progress.quizAttempts[lessonId] = attempts.map((attempt) => normaliseAttempt(attempt, lesson));
  }

  if (input.completionEvidence !== undefined) {
    if (!isObject(input.completionEvidence)) throw new Error('completionEvidence must be an object.');
    for (const [lessonId, attempt] of Object.entries(input.completionEvidence)) {
      if (!lessonIds.has(lessonId) || lessonId === 'CE-PHD-30') throw new Error(`Unknown ordinary lesson in completionEvidence: ${lessonId}`);
      const evidence = normaliseAttempt(attempt, lessons.find((lesson) => lesson.id === lessonId));
      if (!evidence.passed) throw new Error(`Completion evidence for ${lessonId} must be a passing attempt.`);
      progress.completionEvidence[lessonId] = evidence;
    }
  }
  for (const [lessonId, attempts] of Object.entries(progress.quizAttempts)) {
    if (lessonId === 'CE-PHD-30' || progress.completionEvidence[lessonId]) continue;
    const passingAttempt = [...attempts].reverse().find((attempt) => attempt.passed);
    if (passingAttempt) progress.completionEvidence[lessonId] = JSON.parse(JSON.stringify(passingAttempt));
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
  if (input.milestoneEvidence !== undefined && input.milestoneEvidence !== null) {
    const evidence = input.milestoneEvidence;
    if (!isObject(evidence) || typeof evidence.completedAt !== 'string' || !Number.isFinite(Date.parse(evidence.completedAt)) || !Array.isArray(evidence.requirements) || evidence.requirements.length < 4 || evidence.requirements.some((item) => typeof item !== 'string' || !item.trim())) {
      throw new Error('Invalid milestone evidence.');
    }
    progress.milestoneEvidence = { completedAt: evidence.completedAt, requirements: [...evidence.requirements] };
  }
  if (input.capstoneResult !== undefined && input.capstoneResult !== null) {
    const result = input.capstoneResult;
    if (!isObject(result)) throw new Error('Invalid capstone result.');
    assertAllowedFields(result, new Set(['reviewer', 'reviewedAt', 'total', 'riskScore', 'passed', 'independentAttestation', 'noZero', 'criticalIssue', 'scores']), 'capstone result');
    if (result.passed === true && result.independentAttestation !== true) throw new Error('Independent capstone attestation is required.');
    if (typeof result.reviewer !== 'string' || !result.reviewer.trim() || result.reviewer.length > 80 || typeof result.reviewedAt !== 'string' || !Number.isFinite(Date.parse(result.reviewedAt)) || !Number.isInteger(result.total) || result.total < 0 || result.total > 24 || !Number.isInteger(result.riskScore) || result.riskScore < 0 || result.riskScore > 4 || typeof result.passed !== 'boolean' || typeof result.independentAttestation !== 'boolean' || typeof result.noZero !== 'boolean' || typeof result.criticalIssue !== 'boolean') {
      throw new Error('Invalid capstone result evidence.');
    }
    const cleanResult = { reviewer: result.reviewer, reviewedAt: result.reviewedAt, total: result.total, riskScore: result.riskScore, passed: result.passed, independentAttestation: result.independentAttestation, noZero: result.noZero, criticalIssue: result.criticalIssue };
    if (result.scores !== undefined) {
      if (!isObject(result.scores)) throw new Error('Invalid capstone criterion scores.');
      cleanResult.scores = { ...result.scores };
    }
    if (result.passed && !capstoneResultPasses(cleanResult, capstone)) {
      throw new Error('Capstone result does not satisfy the independent pass rule.');
    }
    progress.capstoneResult = cleanResult;
  }
  if (progress.completedLessons.includes('CE-PHD-30') && !capstoneResultPasses(progress.capstoneResult, capstone)) {
    throw new Error('Capstone completion requires independent review evidence and attestation.');
  }
  if (requirePassingAttempts) {
    for (const id of progress.completedLessons) {
      if (id === 'PHD-NANO') {
        if (!progress.milestoneEvidence) throw new Error('Milestone evidence is required for PHD-NANO.');
      } else if (id === 'CE-PHD-30') {
        if (!capstoneResultPasses(progress.capstoneResult, capstone)) throw new Error('Independent capstone evidence is required for CE-PHD-30.');
      } else if (!progress.completionEvidence[id]?.passed) {
        throw new Error(`Passing attempt evidence is required for ${id}.`);
      }
    }
    const completed = new Set(progress.completedLessons);
    for (const lesson of lessons) {
      if (!completed.has(lesson.id)) continue;
      for (const prerequisite of lesson.prerequisites ?? []) {
        if (!completed.has(prerequisite)) {
          throw new Error(`Prerequisite closure is required for ${lesson.id}: missing ${prerequisite}.`);
        }
      }
    }
    if (completed.has('PHD-NANO') && !completed.has('CE-PHD-28')) {
      throw new Error('Prerequisite closure is required for PHD-NANO: missing CE-PHD-28.');
    }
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

export function recordQuizAttempt(progress, lessonId, attempt, lesson) {
  if (typeof lessonId !== 'string' || lessonId.length === 0) throw new Error('A lesson ID is required.');
  if (!lesson || lesson.id !== lessonId) throw new Error('A matching lesson is required to validate a quiz attempt.');
  if (typeof attempt.passed !== 'boolean' || typeof attempt.score !== 'number' || !Number.isFinite(attempt.score) || attempt.score < 0 || attempt.score > 100) {
    throw new Error('Invalid quiz attempt.');
  }
  if (attempt.selfAssessed !== undefined && typeof attempt.selfAssessed !== 'boolean') {
    throw new Error('selfAssessed must be a boolean.');
  }
  const completedAt = attempt.completedAt ?? new Date().toISOString();
  const clean = { passed: attempt.passed, score: attempt.score, completedAt };
  if (attempt.earned !== undefined || attempt.possible !== undefined) {
    clean.earned = attempt.earned;
    clean.possible = attempt.possible;
  }
  if (attempt.selfAssessed !== undefined) clean.selfAssessed = attempt.selfAssessed;
  if (attempt.questionIds) clean.questionIds = [...attempt.questionIds];
  if (attempt.conceptScores) clean.conceptScores = { ...attempt.conceptScores };
  validateAttemptEvidence(clean, lesson);
  const next = JSON.parse(JSON.stringify(progress));
  if (attempt.passed && lessonId !== 'CE-PHD-30') {
    if (!next.completedLessons.includes(lessonId)) next.completedLessons.push(lessonId);
    next.completionEvidence ??= {};
    next.completionEvidence[lessonId] = JSON.parse(JSON.stringify(clean));
  }
  const history = next.quizAttempts[lessonId] ?? [];
  history.push(clean);
  next.quizAttempts[lessonId] = history.slice(-MAX_ATTEMPTS);
  next.currentLessonId = lessonId;
  next.lastVisited = completedAt;
  return next;
}

export function recordCapstoneResult(progress, capstone, scores, { reviewer, reviewedAt = new Date().toISOString(), independentAttestation = false, criticalIssue = false } = {}) {
  if (typeof reviewer !== 'string' || !reviewer.trim() || reviewer.length > 80) throw new Error('An independent reviewer name is required.');
  if (independentAttestation !== true) throw new Error('Independent reviewer attestation is required.');
  if (typeof reviewedAt !== 'string' || !Number.isFinite(Date.parse(reviewedAt))) throw new Error('Invalid capstone review date.');
  const evaluation = evaluateCapstone(capstone, scores, { criticalIssue });
  if (!evaluation.passed) throw new Error('Capstone did not meet the independent pass rule.');
  const next = JSON.parse(JSON.stringify(progress));
  next.capstoneResult = {
    reviewer: reviewer.trim(),
    reviewedAt,
    total: evaluation.total,
    riskScore: evaluation.riskScore,
    passed: true,
    independentAttestation,
    noZero: evaluation.noZero,
    criticalIssue: evaluation.criticalRevisionRequired,
    scores: { ...scores },
  };
  if (!next.completedLessons.includes('CE-PHD-30')) next.completedLessons.push('CE-PHD-30');
  next.lastVisited = reviewedAt;
  return next;
}

export function exportProgress(progress, lessons, exportedAt = new Date().toISOString(), capstone = null) {
  const clean = normaliseProgress(progress, lessons, { requirePassingAttempts: true, capstone });
  return JSON.stringify({
    format: PROGRESS_FORMAT,
    version: 1,
    courseId: COURSE_ID,
    exportedAt,
    progress: clean,
  }, null, 2);
}

export function importProgress(text, lessons, capstone = null) {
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
  return normaliseProgress(wrapper.progress, lessons, { requirePassingAttempts: true, capstone });
}

export function loadProgressResult(storage, lessons, capstone = null) {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return { progress: createProgress(), error: null };
  try {
    return { progress: normaliseProgress(JSON.parse(raw), lessons, { requirePassingAttempts: true, capstone }), error: null };
  } catch (error) {
    storage.setItem(`${STORAGE_KEY}:invalid-backup`, raw);
    return { progress: createProgress(), error };
  }
}

export function loadProgress(storage, lessons, capstone = null) {
  return loadProgressResult(storage, lessons, capstone).progress;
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
