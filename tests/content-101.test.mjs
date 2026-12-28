import { resolve } from 'node:path';
import { defineContentTests } from './content-helpers.mjs';

const expectations = [
  ['CE-101-01', 1, 'From Prompt Engineering to Context Engineering', 30, [], 'context-map'],
  ['CE-101-02', 2, 'What Counts as Context?', 30, ['CE-101-01'], 'context-map'],
  ['CE-101-03', 3, 'Context as a Socio-Technical System', 35, ['CE-101-02'], 'context-map'],
  ['CE-101-04', 4, 'Task and Context Contracts', 35, ['CE-101-03'], 'contract-builder'],
  ['CE-101-05', 5, 'Context Quality: Relevance, Authority, Freshness, and Provenance', 35, ['CE-101-04'], 'quality-register'],
  ['CE-101-06', 6, 'Anatomy of Context Failures', 35, ['CE-101-05'], 'failure-chain'],
];

defineContentTests({
  root: resolve(import.meta.dirname, '..'),
  directory: '101',
  level: '101',
  passingScore: 60,
  expectations,
  totalMinutes: 200,
  totalQuestions: 48,
});
