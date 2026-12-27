import { flattenLessons } from './course.js';
import { capstoneResultPasses } from './capstone-shared.js';

const DAY_MS = 86400000;
const INTERVALS = [1, 3, 7];

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validDate(value) {
  return typeof value === 'string' && value.length >= 10 && Number.isFinite(Date.parse(value));
}

export function normaliseReviewSchedule(input) {
  if (!isObject(input)) throw new Error('Review schedule must be an object.');
  const output = {};
  for (const [questionId, value] of Object.entries(input)) {
    if (!questionId.startsWith('CE-') || !isObject(value)) throw new Error(`Invalid review schedule entry: ${questionId}`);
    for (const key of Object.keys(value)) {
      if (!['intervalDays', 'repetitions', 'dueAt', 'lastReviewed'].includes(key)) throw new Error(`Unsafe review schedule field: ${key}`);
    }
    if (![0, 1, 3, 7].includes(value.intervalDays)) throw new Error(`Invalid review interval for ${questionId}`);
    if (!Number.isInteger(value.repetitions) || value.repetitions < 0) throw new Error(`Invalid repetitions for ${questionId}`);
    if (!validDate(value.dueAt) || !validDate(value.lastReviewed)) throw new Error(`Invalid review date for ${questionId}`);
    output[questionId] = {
      intervalDays: value.intervalDays,
      repetitions: value.repetitions,
      dueAt: value.dueAt,
      lastReviewed: value.lastReviewed,
    };
  }
  return output;
}

export function reviewScheduled(schedule, questionId, correct, now = new Date()) {
  if (typeof questionId !== 'string' || !questionId.startsWith('CE-')) throw new Error('A valid question ID is required.');
  const timestamp = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(timestamp.getTime())) throw new Error('Invalid review timestamp.');
  const current = normaliseReviewSchedule(schedule);
  const previous = current[questionId] ?? { intervalDays: 0, repetitions: 0 };
  const repetitions = correct ? previous.repetitions + 1 : 0;
  const intervalDays = correct ? INTERVALS[Math.min(repetitions - 1, INTERVALS.length - 1)] : 0;
  return {
    ...current,
    [questionId]: {
      intervalDays,
      repetitions,
      dueAt: new Date(timestamp.getTime() + intervalDays * DAY_MS).toISOString(),
      lastReviewed: timestamp.toISOString(),
    },
  };
}

export function dueReviews(schedule, now = new Date()) {
  const timestamp = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(timestamp.getTime())) throw new Error('Invalid review timestamp.');
  return Object.entries(normaliseReviewSchedule(schedule))
    .filter(([, value]) => Date.parse(value.dueAt) <= timestamp.getTime())
    .sort(([leftId, left], [rightId, right]) => Date.parse(left.dueAt) - Date.parse(right.dueAt) || leftId.localeCompare(rightId))
    .map(([questionId]) => questionId);
}

export function getReviewIds(progress, now = new Date()) {
  return [...new Set([...(progress.reviewQueue ?? []), ...dueReviews(progress.reviewSchedule ?? {}, now)])];
}

export function certificateEligible(progress, course) {
  const lessons = flattenLessons(course);
  if (lessons.length === 0) return false;
  const completed = new Set(progress.completedLessons ?? []);
  for (const lesson of lessons) {
    if (!completed.has(lesson.id)) return false;
    for (const prerequisite of lesson.prerequisites ?? []) {
      if (!completed.has(prerequisite)) return false;
    }
    if (lesson.id === 'CE-PHD-30') {
      if (!capstoneResultPasses(progress.capstoneResult, course.capstone)) return false;
      continue;
    }
    const passingScore = lesson.quiz?.passingScore;
    const retainedEvidence = progress.completionEvidence?.[lesson.id];
    const attempts = retainedEvidence ? [retainedEvidence, ...(progress.quizAttempts?.[lesson.id] ?? [])] : (progress.quizAttempts?.[lesson.id] ?? []);
    const hasPassingAttempt = attempts.some((attempt) => {
      if (attempt?.passed !== true) return false;
      if (typeof passingScore !== 'number') return true;
      if (typeof attempt.earned === 'number' && typeof attempt.possible === 'number' && attempt.possible > 0) {
        return attempt.score === Math.round((attempt.earned / attempt.possible) * 100) && (attempt.earned / attempt.possible) * 100 >= passingScore;
      }
      return typeof attempt.score === 'number' && attempt.score >= passingScore;
    });
    if (!hasPassingAttempt) return false;
  }
  if (completed.has('PHD-NANO') && (!completed.has('CE-PHD-28') || !progress.milestoneEvidence)) return false;
  return true;
}

export function createCertificateModel(course, progress, { learnerName = '', issuedAt = new Date().toISOString() } = {}) {
  if (!certificateEligible(progress, course)) throw new Error('Certificate requires all lessons to be complete.');
  const name = learnerName.trim() || 'Independent learner';
  if (name.length > 80) throw new Error('Learner name must be 80 characters or fewer.');
  if (!validDate(issuedAt)) throw new Error('Invalid certificate issue date.');
  const lessons = flattenLessons(course);
  return {
    title: 'Certificate of Completion',
    courseTitle: course.course.title,
    learnerName: name,
    issuedAt,
    lessonsCompleted: lessons.length,
    totalLessons: lessons.length,
    statement: `${name} completed all ${lessons.length} lessons in ${course.course.title}, including lessons, assessments, labs, and the independent capstone brief.`,
  };
}

export function renderCertificate(container, model) {
  container.replaceChildren();
  const article = document.createElement('article');
  article.className = 'certificate-sheet';
  const title = document.createElement('h1');
  title.id = 'certificate-title';
  title.textContent = model.title;
  const course = document.createElement('p');
  course.className = 'eyebrow';
  course.textContent = model.courseTitle;
  const name = document.createElement('h2');
  name.textContent = model.learnerName;
  const statement = document.createElement('p');
  statement.textContent = model.statement;
  const meta = document.createElement('dl');
  for (const [label, value] of [['Issued', model.issuedAt], ['Lessons', `${model.lessonsCompleted} / ${model.totalLessons}`]]) {
    const term = document.createElement('dt');
    term.textContent = label;
    const description = document.createElement('dd');
    description.textContent = value;
    meta.append(term, description);
  }
  const note = document.createElement('p');
  note.className = 'helper-text';
  note.textContent = 'Local completion record · no account or central registry · independent capstone assessment is separate';
  article.append(title, course, name, statement, meta, note);
  container.append(article);
}
