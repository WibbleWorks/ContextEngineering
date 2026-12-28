import { resolve } from 'node:path';
import { defineContentTests } from './content-helpers.mjs';

const expectations = [
  ['CE-301-13', 13, 'Context Assembly Pipelines and Orchestration', 40, ['CE-201-12'], 'assembly-stepper'],
  ['CE-301-14', 14, 'Advanced Retrieval and Grounded Generation', 45, ['CE-301-13'], 'grounding-lab'],
  ['CE-301-15', 15, 'Context Architecture Options: Long Context vs Retrieval vs Fine-Tuning', 45, ['CE-301-14'], 'architecture-options'],
  ['CE-301-16', 16, 'Token’omics I: Context Budgets and Cost Amplification', 50, ['CE-301-15'], 'tokenomics-calculator'],
  ['CE-301-17', 17, 'Evaluating Retrieval, Context, and Task Quality', 45, ['CE-301-16'], 'evaluation-lab'],
  ['CE-301-18', 18, 'Security, Privacy, and Adversarial Context', 45, ['CE-301-17'], 'threat-model'],
];

defineContentTests({
  root: resolve(import.meta.dirname, '..'),
  directory: '301',
  level: '301',
  passingScore: 75,
  expectations,
  totalMinutes: 270,
  totalQuestions: 49,
});
