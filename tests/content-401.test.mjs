import { resolve } from 'node:path';
import { defineContentTests } from './content-helpers.mjs';

const expectations = [
  ['CE-401-19', 19, 'Observability, Tracing, and Reliability', 45, ['CE-301-18'], 'trace-lab'],
  ['CE-401-20', 20, 'Token’omics II: Unit Economics, Optimisation, and Strategy', 45, ['CE-401-19', 'CE-301-16'], 'unit-economics'],
  ['CE-401-21', 21, 'Governance, Versioning, Audit, and Compliance', 45, ['CE-401-20'], 'governance-register'],
  ['CE-401-22', 22, 'Context Pre-Mortems and Negative-Outcome Planning', 45, ['CE-401-21'], 'premortem-register'],
  ['CE-401-23', 23, 'Organisational Operating Models and Roles', 40, ['CE-401-22'], 'operating-model'],
  ['CE-401-24', 24, 'Market Positioning and Roadmapping to Commodity', 45, ['CE-401-23'], 'roadmap-lab'],
];

defineContentTests({
  root: resolve(import.meta.dirname, '..'),
  directory: '401',
  level: '401',
  passingScore: 80,
  expectations,
  totalMinutes: 265,
  totalQuestions: 49,
});
