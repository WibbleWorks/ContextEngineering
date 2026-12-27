import { resolve } from 'node:path';
import { defineContentTests } from './content-helpers.mjs';

const expectations = [
  ['CE-201-07', 7, 'Context Budgets: Tokens, Latency, Cost, and Attention', 35, ['CE-101-06'], 'token-budget'],
  ['CE-201-08', 8, 'Retrieval Foundations', 40, ['CE-201-07'], 'retrieval-lab'],
  ['CE-201-09', 9, 'Chunking, Metadata, and Document Structure', 40, ['CE-201-08'], 'chunk-lab'],
  ['CE-201-10', 10, 'Ranking, Reranking, and Context Selection', 40, ['CE-201-09'], 'ranking-lab'],
  ['CE-201-11', 11, 'Memory, History, and State Management', 40, ['CE-201-10'], 'memory-state'],
  ['CE-201-12', 12, 'Tool Context: Schemas, Outputs, and Permissions', 40, ['CE-201-11'], 'tool-contract'],
];

defineContentTests({
  root: resolve(import.meta.dirname, '..'),
  directory: '201',
  level: '201',
  passingScore: 70,
  expectations,
  totalMinutes: 235,
  totalQuestions: 48,
});
