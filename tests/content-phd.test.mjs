import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { defineContentTests } from './content-helpers.mjs';

const root = resolve(import.meta.dirname, '..');
const expectations = [
  ['CE-PHD-25', 25, 'Research Methods and Evidence for Context Systems', 40, ['CE-401-24'], 'research-protocol'],
  ['CE-PHD-26', 26, 'Adaptive and Self-Improving Context', 45, ['CE-PHD-25'], 'adaptation-loop'],
  ['CE-PHD-27', 27, 'Frontier Topics: Multimodal, Real-Time, and Personalised Context', 45, ['CE-PHD-26'], 'multimodal-timeline'],
  ['CE-PHD-28', 28, 'Interoperability, Standards, and Portable Context', 40, ['CE-PHD-27'], 'portability-lab'],
  ['CE-PHD-29', 29, 'Capstone Design Studio and Proposal Defence', 60, ['CE-PHD-28', 'PHD-NANO'], 'proposal-defence'],
  ['CE-PHD-30', 30, 'Independent Capstone: Context System Design and Evaluation Dossier', 300, ['CE-PHD-29'], 'capstone-dossier'],
];

defineContentTests({
  root,
  directory: 'phd',
  level: 'PhD',
  passingScore: 80,
  expectations,
  totalMinutes: 530,
  totalQuestions: 48,
});

test('capstone encodes the independent dossier, rubric, defence, and artifact options', () => {
  const capstone = JSON.parse(readFileSync(resolve(root, 'capstone.json'), 'utf8'));
  assert.equal(capstone.dossierRequirements.length, 12);
  assert.equal(capstone.rubric.criteria.length, 6);
  assert.equal(capstone.rubric.scale.min, 0);
  assert.equal(capstone.rubric.scale.max, 4);
  assert.equal(capstone.rubric.passRule.minimumTotal, 18);
  assert.equal(capstone.rubric.passRule.maximumTotal, 24);
  assert.equal(capstone.rubric.passRule.noZero, true);
  assert.equal(capstone.rubric.passRule.riskCriterion, 'C5');
  assert.equal(capstone.rubric.passRule.minimumRiskScore, 2);
  assert.equal(capstone.rubric.criteria.find((criterion) => criterion.id === 'C5').risk, true);
  assert.equal(capstone.rubric.passRule.criticalRevisionRequired, true);
  assert.ok(capstone.defenceChecklist.length >= 6);
  assert.ok(capstone.artifactOptions.business.length >= 1);
  assert.ok(capstone.artifactOptions.technical.length >= 1);
  assert.ok(capstone.artifactOptions.commonRequirement.length > 20);
});

test('final course totals are exactly 30 lessons, 242 questions, and 1500 minutes', () => {
  const manifest = JSON.parse(readFileSync(resolve(root, 'lessons/manifest.json'), 'utf8'));
  const lessons = manifest.levels.flatMap((level) => level.lessons.map((path) => JSON.parse(readFileSync(resolve(root, 'lessons', path), 'utf8'))));
  assert.equal(lessons.length, 30);
  assert.equal(lessons.reduce((total, lesson) => total + lesson.quiz.questions.length, 0), 242);
  assert.equal(lessons.reduce((total, lesson) => total + lesson.estimatedMinutes, 0), 1500);
});
