import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { flattenLessons } from '../js/course.js';
import { certificateEligible, createCertificateModel } from '../js/study-tools.js';
import * as progressApi from '../js/progress.js';
import {
  canAccessLesson,
  createProgress,
  exportProgress,
  importProgress,
  loadProgressResult,
  recordQuizAttempt,
  STORAGE_KEY,
} from '../js/progress.js';
import { loadCourse as loadSourceCourse } from '../scripts/build-course-data.mjs';
import { loadCourse } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const nanoProjects = JSON.parse(readFileSync(resolve(root, 'nano-projects.json'), 'utf8'));
const course = { ...loadCourse(root), nanoProjects };
const lessons = flattenLessons(course);
const VALID_DATE = '2026-12-27T00:00:00Z';
const REQUIREMENTS = [
  'Research question and comparable baseline',
  'Holdout, metrics, and risk slices',
  'Limitations and reproducibility materials',
  'Risk review and a decision-changing result',
];

function possibleFor(question) {
  return question.type === 'constructed-response'
    ? question.rubric.reduce((total, criterion) => total + criterion.points, 0)
    : 1;
}

function validAttempt(lesson, overrides = {}) {
  const questions = lesson.quiz.questions.slice(0, lesson.quiz.sampleSize);
  const possible = questions.reduce((total, question) => total + possibleFor(question), 0);
  return {
    passed: true,
    score: 100,
    earned: possible,
    possible,
    completedAt: VALID_DATE,
    questionIds: questions.map((question) => question.id),
    conceptScores: {},
    ...overrides,
  };
}

function validProposal(overrides = {}) {
  return {
    status: 'approved',
    proposalArtifact: 'Fixture proposal artifact or reference (test data)',
    panelFeedback: 'Fixture panel feedback with architecture, risk, and economic challenges (test data)',
    revisionLog: 'Fixture revision log recording the response and decision rationale (test data)',
    reviewedAt: VALID_DATE,
    reviewer: {
      name: 'Fixture Reviewer (test data)',
      role: 'Automated fixture metadata; not independent human review',
    },
    localAttestation: true,
    attestationStatus: 'unverified-local',
    ...overrides,
  };
}

function validNanoEvidence(spec) {
  return {
    completedAt: VALID_DATE,
    artifacts: Object.fromEntries(spec.requiredArtifactFields.map((field) => [field.id, `Fixture ${field.label} artifact (test data)`])),
    confirmations: Object.fromEntries(spec.checklist.map((item) => [item.id, true])),
  };
}

function validProgress() {
  const progress = createProgress();
  for (const lesson of lessons.slice(0, -1)) {
    const attempt = validAttempt(lesson);
    progress.completedLessons.push(lesson.id);
    progress.quizAttempts[lesson.id] = [attempt];
    progress.completionEvidence[lesson.id] = attempt;
  }
  progress.completedLessons.push('PHD-NANO');
  progress.milestoneEvidence = { completedAt: VALID_DATE, requirements: [...REQUIREMENTS] };
  progress.completedLessons.push('CE-PHD-30');
  progress.capstoneResult = {
    reviewer: 'Independent Reviewer',
    reviewedAt: VALID_DATE,
    total: 24,
    riskScore: 4,
    passed: true,
    independentAttestation: true,
    noZero: true,
    criticalIssue: false,
    scores: { C1: 4, C2: 4, C3: 4, C4: 4, C5: 4, C6: 4 },
  };
  progress.nanoProjects = Object.fromEntries(nanoProjects.map((spec) => [spec.id, validNanoEvidence(spec)]));
  progress.proposalReview = validProposal();
  return progress;
}

function wrapper(progress) {
  return JSON.stringify({
    format: 'context-engineering-progress',
    version: 1,
    courseId: 'context-engineering',
    exportedAt: VALID_DATE,
    progress,
  });
}

function importFull(progress) {
  return importProgress(wrapper(progress), lessons, course.capstone, nanoProjects);
}

function exportFull(progress) {
  return exportProgress(progress, lessons, VALID_DATE, course.capstone, nanoProjects);
}

test('strict full-course evidence has a valid control', () => {
  const progress = validProgress();
  const restored = importFull(progress);
  assert.equal(restored.completedLessons.length, 31);
  assert.equal(certificateEligible(restored, course), true);
});

test('import rejects empty question evidence even when raw totals look plausible', () => {
  const progress = validProgress();
  for (const lesson of lessons.slice(0, -1)) {
    progress.quizAttempts[lesson.id][0].questionIds = [];
    progress.completionEvidence[lesson.id].questionIds = [];
  }
  assert.throws(() => importFull(progress), /question/i);
});

test('import rejects invalid attempt dates', () => {
  const progress = validProgress();
  progress.quizAttempts[lessons[0].id][0].completedAt = 'not-a-date';
  progress.completionEvidence[lessons[0].id].completedAt = 'not-a-date';
  assert.throws(() => importFull(progress), /date/i);
});

test('import rejects raw totals inconsistent with the sampled questions', () => {
  const progress = validProgress();
  const lesson = lessons[0];
  progress.quizAttempts[lesson.id][0] = validAttempt(lesson, { earned: 1, possible: 1 });
  progress.completionEvidence[lesson.id] = validAttempt(lesson, { earned: 1, possible: 1 });
  assert.throws(() => importFull(progress), /possible|question|ratio/i);
});

test('import rejects arbitrary nano-project requirement strings', () => {
  const progress = validProgress();
  progress.milestoneEvidence.requirements = ['x', 'x', 'x', 'x'];
  assert.throws(() => importFull(progress), /milestone|requirement/i);
});

test('recording enforces prerequisites and complete attempt shapes', () => {
  const second = lessons[1];
  assert.throws(() => recordQuizAttempt(createProgress(), second.id, validAttempt(second), second), /prerequisite|locked/i);
  const first = lessons[0];
  assert.throws(() => recordQuizAttempt(createProgress(), first.id, validAttempt(first, { questionIds: [null] }), first), /question/i);
});

test('certificate eligibility uses strict evidence validation and does not claim labs', () => {
  const progress = validProgress();
  const first = lessons[0];
  progress.completionEvidence[first.id] = validAttempt(first, { score: 200, earned: 200, possible: 100, completedAt: 'bad' });
  progress.milestoneEvidence = {};
  progress.capstoneResult.reviewer = '';
  progress.capstoneResult.reviewedAt = 'bad';
  assert.equal(certificateEligible(progress, course), false);
  assert.throws(() => exportFull(progress));
  const valid = validProgress();
  assert.doesNotMatch(createCertificateModel(course, valid).statement, /labs/i);
});

test('source course loading includes five authoritative nano-project specs', () => {
  const sourceCourse = loadSourceCourse(root);
  assert.deepEqual(sourceCourse.nanoProjects.map((spec) => spec.id), ['101', '201', '301', '401', 'PhD']);
  assert.deepEqual(sourceCourse.nanoProjects.map((spec) => spec.anchorLesson), ['CE-101-06', 'CE-201-12', 'CE-301-18', 'CE-401-24', 'CE-PHD-28']);
  const phd = sourceCourse.nanoProjects.at(-1);
  for (const field of ['miniStudyProtocol', 'baselineComparison', 'adaptationPortabilityTest', 'evidenceCritique', 'reproducibilityLimitations', 'riskReview', 'decisionChangingResult']) {
    assert.ok(phd.requiredArtifactFields.some((candidate) => candidate.id === field), `Missing PhD artifact field ${field}`);
  }
  assert.equal(sourceCourse.diagnostic.ungraded, true);
  assert.equal(sourceCourse.diagnostic.locksContent, false);
  assert.deepEqual(sourceCourse.diagnostic.areas.map((area) => area.id), ['terminology', 'artifacts', 'evidenceFormat', 'reviewTopics']);
});

test('proposal review recording validates before mutation and labels attestation unverified', () => {
  const original = validProgress();
  original.proposalReview = null;
  const recorded = progressApi.recordProposalReview(original, validProposal({ status: 'revised' }));
  assert.equal(recorded.proposalReview.status, 'revised');
  assert.equal(recorded.proposalReview.attestationStatus, 'unverified-local');
  assert.equal(recorded.proposalReview.localAttestation, true);
  assert.equal(original.proposalReview, null, 'Recording must not mutate the input before validation');

  const invalidReviews = [
    validProposal({ status: 'independent-human-approved' }),
    validProposal({ proposalArtifact: '  ' }),
    validProposal({ panelFeedback: '' }),
    validProposal({ revisionLog: '' }),
    validProposal({ reviewedAt: 'not-a-date' }),
    validProposal({ reviewer: { name: '', role: 'Fixture role' } }),
    validProposal({ localAttestation: false }),
    validProposal({ attestationStatus: 'independent-human-proof' }),
  ];
  for (const review of invalidReviews) {
    assert.throws(() => progressApi.recordProposalReview(original, review), /proposal|reviewer|attestation|date|status/i);
  }
});

test('Lesson 30 navigation, recording, import, export, and load require proposal evidence', () => {
  const progress = validProgress();
  delete progress.nanoProjects;
  delete progress.proposalReview;
  const lesson30 = lessons.at(-1);
  assert.equal(canAccessLesson(lesson30.id, lessons, progress.completedLessons, progress), false);
  assert.throws(() => recordQuizAttempt(progress, lesson30.id, validAttempt(lesson30), lesson30), /proposal/i);
  const scores = Object.fromEntries(course.capstone.rubric.criteria.map((criterion) => [criterion.id, 4]));
  assert.throws(() => progressApi.recordCapstoneResult(progress, course.capstone, scores, { reviewer: 'Fixture Reviewer', independentAttestation: true }), /proposal/i);
  assert.throws(() => importFull(progress), /proposal/i);
  assert.throws(() => exportFull(progress), /proposal/i);
  const storage = { getItem: () => JSON.stringify(progress), setItem: () => {} };
  const loaded = loadProgressResult(storage, lessons, course.capstone, nanoProjects);
  assert.match(loaded.error?.message ?? '', /proposal/i);
  assert.equal(certificateEligible(progress, course), false);
});

test('direct capstone recording requires Lesson 29 as well as proposal evidence', () => {
  const progress = validProgress();
  progress.completedLessons = progress.completedLessons.filter((id) => id !== 'CE-PHD-29' && id !== 'CE-PHD-30');
  progress.capstoneResult = null;
  const scores = Object.fromEntries(course.capstone.rubric.criteria.map((criterion) => [criterion.id, 4]));
  assert.throws(() => progressApi.recordCapstoneResult(progress, course.capstone, scores, { reviewer: 'Fixture Reviewer', independentAttestation: true }), /CE-PHD-29|prerequisite/i);
});

test('nano-project recording requires inspectable artifacts and confirmations', () => {
  const spec = nanoProjects[0];
  const original = validProgress();
  delete original.nanoProjects[spec.id];
  const before = original.completedLessons.length;
  const recorded = progressApi.recordNanoProject(original, spec.id, validNanoEvidence(spec), spec);
  assert.equal(recorded.nanoProjects[spec.id].artifacts.taskContextContract.includes('Fixture'), true);
  assert.equal(recorded.completedLessons.length, before, 'Non-PhD projects must not add lesson milestones');
  assert.equal(original.nanoProjects[spec.id], undefined, 'Recording must not mutate the input');

  const emptyArtifacts = validNanoEvidence(spec);
  emptyArtifacts.artifacts.taskContextContract = '  ';
  assert.throws(() => progressApi.recordNanoProject(original, spec.id, emptyArtifacts, spec), /artifact/i);
  const missingConfirmation = validNanoEvidence(spec);
  delete missingConfirmation.confirmations.humanOwner;
  assert.throws(() => progressApi.recordNanoProject(original, spec.id, missingConfirmation, spec), /confirmation|checklist/i);
  assert.throws(() => progressApi.completeMilestone(validProgress(), 'PHD-NANO'), /artifact|evidence/i);
});

test('import rejects empty nano artifacts and inconsistent PhD milestone evidence', () => {
  const empty = validProgress();
  empty.nanoProjects['201'].artifacts.chunkMetadataSpecification = '';
  assert.throws(() => importFull(empty), /artifact/i);

  const inconsistent = validProgress();
  inconsistent.milestoneEvidence.completedAt = '2026-12-26T00:00:00Z';
  assert.throws(() => importFull(inconsistent), /milestone|nano|completedAt/i);
});

test('export and import preserve every nano artifact and proposal field', () => {
  const progress = validProgress();
  const restored = importProgress(exportFull(progress), lessons, course.capstone, nanoProjects);
  assert.deepEqual(restored.nanoProjects, progress.nanoProjects);
  assert.deepEqual(restored.proposalReview, progress.proposalReview);
  assert.equal(restored.proposalReview.attestationStatus, 'unverified-local');
});

test('certificate eligibility requires proposal evidence and all five valid nano projects', () => {
  const legacy = validProgress();
  delete legacy.nanoProjects;
  delete legacy.proposalReview;
  assert.equal(certificateEligible(legacy, course), false);

  for (const spec of nanoProjects) {
    const missing = validProgress();
    delete missing.nanoProjects[spec.id];
    assert.equal(certificateEligible(missing, course), false, `Certificate must require ${spec.id}`);
  }
  const missingProposal = validProgress();
  missingProposal.proposalReview = null;
  assert.equal(certificateEligible(missingProposal, course), false);
});

test('legacy completion evidence migrates to the latest passing attempt', () => {
  const lesson = { id: 'CE-101-01', number: 1, prerequisites: [], quiz: { passingScore: 60 } };
  const older = { passed: true, score: 80, completedAt: '2026-12-27T00:00:00Z' };
  const newer = { passed: true, score: 100, completedAt: '2026-12-27T00:01:00Z' };
  const progress = createProgress();
  progress.completedLessons = [lesson.id];
  progress.quizAttempts[lesson.id] = [older, newer, { passed: false, score: 0, completedAt: '2026-12-27T00:02:00Z' }];
  progress.completionEvidence[lesson.id] = older;
  const restored = progressApi.normaliseProgress(progress, [lesson], { requirePassingAttempts: true });
  assert.equal(restored.completionEvidence[lesson.id].completedAt, newer.completedAt);
  assert.equal(restored.completionEvidence[lesson.id].score, 100);
});

test('import rejects unknown review question IDs when authoritative quiz metadata exists', () => {
  const lesson = {
    id: 'CE-101-01',
    number: 1,
    prerequisites: [],
    quiz: { passingScore: 60, sampleSize: 1, questions: [{ id: 'CE-101-01-Q1', type: 'multiple-choice' }] },
  };
  const known = createProgress();
  known.reviewQueue = ['CE-101-01-Q1'];
  known.reviewSchedule['CE-101-01-Q1'] = { intervalDays: 0, repetitions: 0, dueAt: VALID_DATE, lastReviewed: VALID_DATE };
  assert.doesNotThrow(() => importProgress(wrapper(known), [lesson]));

  const unknownQueue = createProgress();
  unknownQueue.reviewQueue = ['CE-101-01-Q999'];
  assert.throws(() => importProgress(wrapper(unknownQueue), [lesson]), /review|question/i);
  const unknownSchedule = createProgress();
  unknownSchedule.reviewSchedule['CE-101-01-Q999'] = { intervalDays: 0, repetitions: 0, dueAt: VALID_DATE, lastReviewed: VALID_DATE };
  assert.throws(() => importProgress(wrapper(unknownSchedule), [lesson]), /review|question/i);
});

test('case selection persists with guidance metadata and own-case protections remain unverified local attestations', () => {
  const original = createProgress();
  const selected = progressApi.recordCaseSelection(original, { id: 'aster', label: 'Aster Health', source: 'course-pack' }, lessons);
  assert.equal(original.selectedCase, null);
  const restored = importProgress(wrapper(selected), lessons, course.capstone, nanoProjects);
  assert.deepEqual(restored.selectedCase, { id: 'aster', label: 'Aster Health', source: 'course-pack' });
  assert.equal(canAccessLesson('CE-101-02', lessons, ['CE-101-01'], restored), true, 'Case selection and diagnostic responses never gate content');

  const own = progressApi.recordCaseSelection(createProgress(), {
    id: 'own-organisation',
    label: 'Authorised sanitised fixture case',
    source: 'own-organisation',
    authorisedSanitised: true,
    equivalentProtections: true,
    attestationStatus: 'unverified-local',
  }, lessons);
  assert.equal(own.selectedCase.attestationStatus, 'unverified-local');
  assert.throws(() => progressApi.recordCaseSelection(createProgress(), {
    id: 'own-organisation',
    label: 'Unverified case',
    source: 'own-organisation',
    authorisedSanitised: false,
    equivalentProtections: false,
    attestationStatus: 'independent-proof',
  }, lessons), /sanitised|protection|attestation/i);
});
