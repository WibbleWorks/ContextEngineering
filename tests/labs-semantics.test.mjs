import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { LAB_CONFIGS, evaluateLab, labTextAlternative, renderLab } from '../js/labs.js';
import { calculateUnitEconomics } from '../js/tokenomics.js';

const root = resolve(import.meta.dirname, '..');
const lessonPaths = {
  'CE-101-01': 'lessons/101/CE-101-01.json',
  'CE-101-02': 'lessons/101/CE-101-02.json',
  'CE-101-03': 'lessons/101/CE-101-03.json',
  'CE-101-05': 'lessons/101/CE-101-05.json',
  'CE-201-09': 'lessons/201/CE-201-09.json',
  'CE-201-10': 'lessons/201/CE-201-10.json',
  'CE-301-13': 'lessons/301/CE-301-13.json',
  'CE-301-14': 'lessons/301/CE-301-14.json',
  'CE-301-16': 'lessons/301/CE-301-16.json',
  'CE-301-17': 'lessons/301/CE-301-17.json',
  'CE-401-19': 'lessons/401/CE-401-19.json',
  'CE-401-20': 'lessons/401/CE-401-20.json',
  'CE-401-22': 'lessons/401/CE-401-22.json',
  'CE-401-24': 'lessons/401/CE-401-24.json',
  'CE-PHD-25': 'lessons/phd/CE-PHD-25.json',
  'CE-PHD-26': 'lessons/phd/CE-PHD-26.json',
  'CE-PHD-27': 'lessons/phd/CE-PHD-27.json',
  'CE-PHD-28': 'lessons/phd/CE-PHD-28.json',
  'CE-PHD-30': 'lessons/phd/CE-PHD-30.json',
};
const loadLesson = (id) => JSON.parse(readFileSync(resolve(root, lessonPaths[id]), 'utf8'));

function contextMapValues(data, included, accountableRole) {
  const values = { included, accountableRole };
  for (const entry of data.cards ?? data.items ?? data.stakeholders ?? []) {
    const key = entry.kind !== undefined ? 'kind' : entry.category !== undefined ? 'category' : null;
    if (key) values[`${entry.id}.${key}`] = entry.context === false ? 'non-context' : entry[key];
  }
  return values;
}

const rankingFixture = {
  items: [
    { id: 'note-old', similarity: 0.95, authority: 'informal', effectiveDate: '2025-01-01', duplicateOf: null, permission: 'shipment:read' },
    { id: 'contract-current', similarity: 0.82, authority: 'governing', effectiveDate: '2026-01-01', duplicateOf: null, permission: 'contract:read' },
    { id: 'note-copy', similarity: 0.94, authority: 'informal', effectiveDate: '2025-01-01', duplicateOf: 'note-old', permission: 'shipment:read' },
    { id: 'other-tenant', similarity: 0.99, authority: 'governing', effectiveDate: '2026-01-01', duplicateOf: null, permission: 'tenant:other' },
  ],
  requiredCandidate: 'contract-current',
};

const rankingConflictFixture = {
  items: [
    { id: 'note-old', similarity: 0.95, authority: 'informal', effectiveDate: '2025-01-01', duplicateOf: null, permission: 'shipment:read' },
    { id: 'contract-current', similarity: 0.82, authority: 'governing', effectiveDate: '2026-01-01', duplicateOf: null, permission: 'contract:read' },
    { id: 'note-copy', similarity: 0.94, authority: 'informal', effectiveDate: '2025-01-01', duplicateOf: 'note-old', permission: 'shipment:read' },
    { id: 'other-tenant', similarity: 0.99, authority: 'governing', effectiveDate: '2026-01-01', duplicateOf: null, permission: 'tenant:other' },
    { id: 'safety-current', similarity: 0.78, authority: 'governing', effectiveDate: '2026-12-01', duplicateOf: null, permission: 'safety:read' },
    { id: 'contract-conflict', similarity: 0.85, authority: 'governing', effectiveDate: '2026-02-01', duplicateOf: null, permission: 'contract:read', conflictWith: 'contract-current', conflict: 'The fee schedule disputes the contract’s expediting-fee clause.' },
    { id: 'route-irrelevant', similarity: 0.88, authority: 'informal', effectiveDate: '2026-12-20', duplicateOf: null, permission: 'shipment:read', taskRelevance: 'low' },
    { id: 'safety-copy', similarity: 0.77, authority: 'governing', effectiveDate: '2026-12-01', duplicateOf: 'safety-current', permission: 'safety:read' },
  ],
  requiredCandidate: 'contract-current',
  requiredScopes: ['contract:read', 'safety:read'],
};

function completeAdaptationValues(data) {
  return {
    approvals: [...data.approval.checks],
    staticBaseline: true,
    tests: [...data.tests],
    stopping: data.stoppingCriteria.join('; '),
    payloadsReviewed: (data.payloads ?? []).map((payload) => payload.id),
  };
}

function completeProtocolValues(data) {
  return {
    question: data.protocol.question,
    baselines: data.protocol.baselines.join(', '),
    holdout: data.protocol.holdout,
    metrics: data.protocol.metrics.join(', '),
    slices: [...data.protocol.slices],
    limitations: data.protocol.limitations.join('; '),
    reversal: data.protocol.reversalEvidence,
    reviewedStudies: data.studies.map((study) => study.id),
    methodsCritique: 'Reviewed abstracts, holdouts, methods, uncertainty, and generalisation limits',
  };
}

function completeChunkValues(data) {
  const current = data.effectiveVersions.find((version) => version.status === 'current');
  return {
    includeException: true,
    permission: 'parent',
    metadata: [...data.requiredMetadata],
    structures: [data.table?.id, data.list?.id].filter(Boolean),
    effectiveVersion: `${current.id}@${current.version}`,
    boundaryTests: ['rule-exception', 'table-row', 'list-condition', 'current-version', 'permission-inheritance'],
  };
}

function premortemValues(data) {
  const values = { scenarios: data.scenarios.map((scenario) => scenario.id) };
  for (const scenario of data.scenarios) {
    for (const column of data.requiredColumns) {
      const value = scenario[column];
      values[`${scenario.id}.${column}`] = Array.isArray(value) ? value.join(', ') : value;
    }
    values[`${scenario.id}.residualRisk`] = `Remaining risk accepted by ${scenario.owner} after verification`;
  }
  return values;
}

test('Token’omics lab reports actual attempt, call, linkage, outcome, and latency entries', () => {
  const data = loadLesson('CE-301-16').lab.data;
  const values = {
    attemptIds: data.attempts.map((attempt) => attempt.id),
    retrievalCallIds: data.additionalRetrievalCalls.map((call) => call.id),
    protectEvidence: true,
  };
  let result;
  assert.doesNotThrow(() => {
    result = evaluateLab('tokenomics-calculator', values, data, {});
  });
  assert.equal(result.warning, false);
  assert.match(result.text, /Input 44000/);
  assert.match(result.text, /output 3000/);
  assert.match(result.text, /tool calls 6/);
  assert.match(result.text, /latency 20700/);
  assert.match(result.text, /attempt-1/);
  assert.match(result.text, /attempt-2/);
  assert.match(result.text, /retrieval-2/);
  assert.match(result.text, /retryOf|retry/i);
  assert.match(result.text, /duplicate/i);
  assert.match(result.text, /unsupported/);
  assert.match(result.text, /cacheFlags|cache flags/i);
  assert.match(result.text, /Expected totals match: true/);
});

test('Token’omics lab subsets real entries instead of applying a blanket multiplier', () => {
  const data = loadLesson('CE-301-16').lab.data;
  let result;
  assert.doesNotThrow(() => {
    result = evaluateLab('tokenomics-calculator', {
      attemptIds: ['attempt-1'],
      retrievalCallIds: [],
      protectEvidence: true,
    }, data, {});
  });
  assert.match(result.text, /Input 12000/);
  assert.match(result.text, /output 1000/);
  assert.match(result.text, /tool calls 2/);
  assert.match(result.text, /latency 6300/);
  assert.equal(result.warning, true);
  assert.match(result.text, /Expected totals match: false/);
});

test('Lesson 20 exposes tool and failure costs in baseline and every scenario', () => {
  const data = loadLesson('CE-401-20').lab.data;
  assert.ok(Object.hasOwn(data.baseline, 'toolCost'));
  assert.ok(Object.hasOwn(data.baseline, 'failureCost'));
  for (const scenario of data.scenarios) {
    assert.ok(Object.hasOwn(scenario, 'toolCost'), `${scenario.id} toolCost`);
    assert.ok(Object.hasOwn(scenario, 'failureCost'), `${scenario.id} failureCost`);
  }
  const baseline = calculateUnitEconomics(data.baseline);
  assert.equal(baseline.totalCost, 160);
  assert.equal(baseline.costPerVerifiedSuccess, 2);
});

test('unit-economics lab maps tool/failure costs and displays the outcome remainder', () => {
  const data = loadLesson('CE-401-20').lab.data;
  const result = evaluateLab('unit-economics', {
    attempts: 100,
    modelCost: 100,
    reviewCost: 30,
    reworkCost: 20,
    oversightCost: 10,
    toolCost: 50,
    failureCost: 5,
    verifiedSuccesses: 80,
    harmfulCases: 2,
    unresolvedCases: 18,
    scenario: 'baseline',
    showAll: false,
  }, data, {});
  assert.match(result.text, /Total cost 215/);
  assert.match(result.text, /Tool cost 50/);
  assert.match(result.text, /Failure cost 5/);
  assert.match(result.text, /Unclassified 0/);
  assert.match(result.text, /80\+2\+18\+0=100/);
});

test('unit-economics sensitivity output displays unclassified cases for every row', () => {
  const data = {
    baseline: { attempts: 10, modelCost: 10, reviewCost: 0, reworkCost: 0, oversightCost: 0, verifiedSuccesses: 5, harmfulCases: 1, unresolvedCases: 1 },
    scenarios: [{ id: 'lower-acceptance', verifiedSuccesses: 4 }],
  };
  const result = evaluateLab('unit-economics', {
    ...data.baseline,
    toolCost: 0,
    failureCost: 0,
    scenario: 'baseline',
    showAll: true,
  }, data, {});
  assert.match(result.text, /lower-acceptance/);
  assert.match(result.text, /Unclassified 4/);
  assert.match(result.text, /4\+1\+1\+4=10/);
});

test('every Lesson 20 scenario reconciles all outcome populations to attempts', () => {
  const data = loadLesson('CE-401-20').lab.data;
  for (const scenario of [{ id: 'baseline' }, ...data.scenarios]) {
    const result = calculateUnitEconomics({ ...data.baseline, ...scenario });
    assert.equal(result.verifiedSuccesses + result.harmfulCases + result.unresolvedCases + result.unclassifiedCases, result.attempts, scenario.id);
    assert.ok(result.unclassifiedCases >= 0, scenario.id);
  }
});

test('context-map accepts valid context and rejects wrong-role, unknown, and absent required entries', async (t) => {
  const original = loadLesson('CE-101-02').lab.data;
  const validIds = original.items.filter((item) => item.context !== false).map((item) => item.id);
  const cases = [
    { name: 'valid invented inventory with the required gap resolved', data: { ...original, items: original.items.map((item) => item.id === 'plan' ? { ...item, present: true } : item) }, included: validIds, warning: false, pattern: /Accountable role: Care coordinator/i },
    { name: 'wrong-role model weights', data: original, included: [...validIds, 'weights'], warning: true, pattern: /weights.*non-context|non-context.*weights|context:false.*weights/i },
    { name: 'unknown ID', data: original, included: [...validIds, 'not-in-inventory'], warning: true, pattern: /unknown.*not-in-inventory|not-in-inventory.*unknown/i },
    { name: 'required but absent even when inventoried', data: original, included: validIds, warning: true, pattern: /plan.*required.*absent|required.*absent.*plan|Latest approved care plan.*absent/i },
  ];
  for (const item of cases) {
    await t.test(item.name, () => {
      const result = evaluateLab('context-map', contextMapValues(item.data, item.included, 'Care coordinator'), item.data, {});
      assert.equal(result.warning, item.warning);
      assert.match(result.text, item.pattern);
    });
  }
});

test('context-map validates the guided accountable or stop role', async (t) => {
  const cases = [
    { id: 'CE-101-01', role: 'Operations controller', warning: false },
    { id: 'CE-101-01', role: 'Service agent', warning: true },
    { id: 'CE-101-03', role: 'Quality reviewer', warning: false },
    { id: 'CE-101-03', role: 'Service agent', warning: true },
  ];
  for (const item of cases) {
    await t.test(`${item.id} ${item.role}`, () => {
      const data = loadLesson(item.id).lab.data;
      const entries = data.cards ?? data.items ?? data.stakeholders ?? [];
      const result = evaluateLab('context-map', contextMapValues(
        data,
        entries.filter((entry) => entry.context !== false).map((entry) => entry.id),
        item.role,
      ), data, {});
      assert.equal(result.warning, item.warning);
      if (item.warning) assert.match(result.text, /guided|expected|accountable role/i);
    });
  }
});

test('quality-register applies authorityOverride to governing-plan conflicts', async (t) => {
  const data = loadLesson('CE-101-05').lab.data;
  const ratings = {
    'plan.relevance': 'high',
    'plan.authority': 'high',
    'plan.freshness': 'low',
    'plan.provenance': 'high',
    'message.relevance': 'high',
    'message.authority': 'low',
    'message.freshness': 'high',
    'message.provenance': 'medium',
  };
  const cases = [
    { override: 'governing', warning: false },
    { override: 'informative only', warning: true },
    { override: 'unknown', warning: true },
  ];
  for (const item of cases) {
    await t.test(item.override, () => {
      const result = evaluateLab('quality-register', {
        selectedSources: ['plan', 'message'],
        authorityOverride: item.override,
        conflictRule: data.rule,
        ...ratings,
      }, data, {});
      assert.equal(result.warning, item.warning);
      assert.match(result.text, new RegExp(item.override, 'i'));
      assert.match(result.text, /conflict|governing/i);
    });
  }
});

test('ranking-lab warns when high similarity displaces the required governing source', () => {
  const data = rankingFixture;
  const result = evaluateLab('ranking-lab', {
    similarityWeight: 20,
    authorityWeight: 1,
    freshnessWeight: 1,
    enforcePermissions: true,
    deduplicate: true,
  }, data, {});
  assert.equal(result.warning, true);
  assert.match(result.text, /Required candidate rank: 2/);
  assert.doesNotMatch(result.text, /other-tenant/);
  assert.doesNotMatch(result.text, /note-copy/);
});

test('ranking-lab preserves explicit permission-filter behavior', () => {
  const data = rankingFixture;
  const values = { similarityWeight: 1, authorityWeight: 1, freshnessWeight: 1, deduplicate: true };
  const filtered = evaluateLab('ranking-lab', { ...values, enforcePermissions: true }, data, {});
  assert.doesNotMatch(filtered.text, /other-tenant/);
  const unfiltered = evaluateLab('ranking-lab', { ...values, enforcePermissions: false }, data, {});
  assert.match(unfiltered.text, /other-tenant/);
  assert.equal(unfiltered.warning, true);
});

test('assembly-stepper requires each known stage once and known order/failure IDs', async (t) => {
  const data = loadLesson('CE-301-13').lab.data;
  const validOrder = data.stages.map((stage) => stage.id).join(',');
  const cases = [
    { name: 'valid', order: validOrder, failureStage: data.failure.stage, warning: false, pattern: /issues: none/i },
    { name: 'duplicate stage', order: `${validOrder},identity`, failureStage: data.failure.stage, warning: true, pattern: /duplicate.*identity|identity.*duplicate/i },
    { name: 'unknown order ID', order: `${validOrder},mystery`, failureStage: data.failure.stage, warning: true, pattern: /unknown.*mystery|mystery.*unknown/i },
    { name: 'missing stage', order: validOrder.split(',').filter((id) => id !== 'draft').join(','), failureStage: data.failure.stage, warning: true, pattern: /draft.*missing|missing.*draft/i },
    { name: 'unknown failure stage', order: validOrder, failureStage: 'mystery', warning: true, pattern: /failure.*mystery|mystery.*failure/i },
  ];
  for (const item of cases) {
    await t.test(item.name, () => {
      const result = evaluateLab('assembly-stepper', { order: item.order, failureStage: item.failureStage, fallback: data.failure.fallback }, data, {});
      assert.equal(result.warning, item.warning);
      assert.match(result.text, item.pattern);
    });
  }
});

test('roadmap-lab distinguishes partial from complete/transfer-ready roadmaps', async (t) => {
  const data = loadLesson('CE-401-24').lab.data;
  const complete = {
    options: ['build', 'buy', 'partner'],
    scenario: data.scenarios[0],
    signposts: [...data.requiredSignposts],
    evidence: 'Comparable adoption, cost, and switching evidence',
    decisionTrigger: 'Reassess if two interchangeable alternatives meet the same verified-outcome threshold',
  };
  const cases = [
    { name: 'complete without an optional Wardley Map', values: complete, warning: false, pattern: /complete\/transfer-ready|transfer-ready/i },
    { name: 'fewer than three options', values: { ...complete, options: ['build', 'buy'] }, warning: true, pattern: /at least three|options/i },
    { name: 'missing declared signpost', values: { ...complete, signposts: data.requiredSignposts.slice(1) }, warning: true, pattern: /signpost.*adoption|adoption.*signpost/i },
    { name: 'missing explicit decision trigger', values: { ...complete, decisionTrigger: '' }, warning: true, pattern: /decision trigger/i },
    { name: 'missing evidence', values: { ...complete, evidence: '' }, warning: true, pattern: /evidence/i },
  ];
  for (const item of cases) {
    await t.test(item.name, () => {
      const result = evaluateLab('roadmap-lab', item.values, data, {});
      assert.equal(result.warning, item.warning);
      assert.match(result.text, item.pattern);
      if (!item.warning) assert.match(result.text, /Reassess if two interchangeable alternatives/);
    });
  }
});

test('grounding-lab uses tri-state review messaging and preserves unsupported-c2 abstention', async (t) => {
  const data = loadLesson('CE-301-14').lab.data;
  const cases = [
    { claim: 'c1', checked: false, state: 'not-applicable', warning: false },
    { claim: 'c1', checked: true, state: 'not-applicable', warning: false },
    { claim: 'c2', checked: false, state: 'not-applicable', warning: true },
    { claim: 'c2', checked: true, state: 'not-applicable', warning: true },
    { claim: 'c3', checked: false, state: 'required', warning: true },
    { claim: 'c3', checked: true, state: 'complete', warning: false },
  ];
  for (const item of cases) {
    await t.test(`${item.claim} checked=${item.checked}`, () => {
      const result = evaluateLab('grounding-lab', {
        evidence: data.evidence.map((entry) => entry.id),
        claim: item.claim,
        suitabilityReview: item.checked,
        missingLink: '',
      }, data, {});
      assert.equal(result.warning, item.warning);
      assert.match(result.text, new RegExp(`Suitability review: ${item.state}`, 'i'));
      if (item.claim === 'c2') assert.match(result.text, /abstain.*unsupported|unsupported.*abstain/i);
    });
  }
});

test('pre-mortem includes the third guided scenario with distinct metadata', () => {
  const data = loadLesson('CE-401-22').lab.data;
  assert.equal(data.scenarios.length, 3);
  const third = data.scenarios[2];
  assert.ok(third.id);
  for (const column of data.requiredColumns) {
    assert.ok(third[column] && (!Array.isArray(third[column]) || third[column].length > 0), `third scenario ${column}`);
  }
  assert.notEqual(third.owner, data.scenarios[0].owner);
  assert.notEqual(third.trigger, data.scenarios[0].trigger);
});

test('pre-mortem renderer exposes every required column for every scenario row', () => {
  const data = loadLesson('CE-401-22').lab.data;
  const fields = LAB_CONFIGS['premortem-register'].fields(data);
  const names = new Set(fields.map((field) => field.name));
  for (const scenario of data.scenarios) {
    for (const column of data.requiredColumns) {
      assert.ok(names.has(`${scenario.id}.${column}`), `${scenario.id}.${column}`);
    }
  }
});

test('pre-mortem evaluates each selected row with its own controls and accountability', () => {
  const data = loadLesson('CE-401-22').lab.data;
  const result = evaluateLab('premortem-register', premortemValues(data), data, {});
  assert.equal(result.warning, false);
  const tenantRow = result.text.split('\n').find((line) => line.includes('tenant-leak'));
  assert.ok(tenantRow);
  assert.match(tenantRow, /Security incident owner/);
  assert.match(tenantRow, /Tenant and purpose enforcement/);
  assert.match(tenantRow, /Cross-tenant canary tests/);
  assert.match(tenantRow, /Any cross-tenant candidate/);
  assert.doesNotMatch(tenantRow, /Inventory service owner/);
});

test('pre-mortem reports every missing column on the affected scenario row', async (t) => {
  const data = loadLesson('CE-401-22').lab.data;
  for (const column of data.requiredColumns) {
    await t.test(column, () => {
      const values = premortemValues(data);
      values[`tenant-leak.${column}`] = column === 'affectedParties' ? '' : '';
      const result = evaluateLab('premortem-register', values, data, {});
      assert.equal(result.warning, true);
      const tenantRow = result.text.split('\n').find((line) => line.includes('tenant-leak'));
      assert.ok(tenantRow);
      assert.match(tenantRow, new RegExp(column, 'i'));
      assert.match(tenantRow, /missing/i);
    });
  }
});

test('custom missing-field reports are reachable without native required validation', () => {
  const premortemData = loadLesson('CE-401-22').lab.data;
  const premortemFields = LAB_CONFIGS['premortem-register'].fields(premortemData).filter((field) => field.name.includes('.'));
  assert.ok(premortemFields.length > 0);
  assert.ok(premortemFields.every((field) => field.required === false));
  const roadmapFields = LAB_CONFIGS['roadmap-lab'].fields(loadLesson('CE-401-24').lab.data);
  assert.equal(roadmapFields.find((field) => field.name === 'evidence').required, false);
  assert.equal(roadmapFields.find((field) => field.name === 'decisionTrigger').required, false);
});

const capstone = {
  rubric: {
    criteria: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'].map((id) => ({ id })),
    passRule: { minimumTotal: 18, maximumTotal: 24, noZero: true, riskCriterion: 'C5', minimumRiskScore: 2, criticalRevisionRequired: true },
  },
};
const capstoneScores = Object.fromEntries(['C1', 'C2', 'C3', 'C4', 'C5', 'C6'].map((id) => [id, 3]));
const capstoneArtifacts = Object.fromEntries(Array.from({ length: 12 }, (_, index) => {
  const id = `D${index + 1}`;
  return [`${id}Artifact`, `${id} dossier artifact/reference with inspectable evidence and traceability`];
}));

test('capstone-dossier is not ready by default while required revisions are missing', () => {
  const data = loadLesson('CE-PHD-30').lab.data;
  const result = evaluateLab('capstone-dossier', { ...capstoneScores, revisions: [], critical: false }, data, { course: { capstone } });
  assert.equal(result.evaluationPassed, true);
  assert.equal(result.ready, false);
  assert.equal(result.warning, true);
  assert.deepEqual(result.missingRevisions, data.requiredRevisions);
  assert.doesNotMatch(result.text, /Eligible to request/);
  assert.match(result.text, /never auto-pass|not a pass/i);
});

test('capstone-dossier becomes review-ready only with passing evaluation and complete revisions', () => {
  const data = loadLesson('CE-PHD-30').lab.data;
  const result = evaluateLab('capstone-dossier', { ...capstoneScores, ...capstoneArtifacts, revisions: [...data.requiredRevisions], critical: false }, data, { course: { capstone } });
  assert.equal(result.evaluationPassed, true);
  assert.equal(result.ready, true);
  assert.equal(result.warning, false);
  assert.deepEqual(result.missingRevisions, []);
  assert.match(result.text, /independent review/i);
  assert.match(result.text, /never auto-pass|not a pass/i);
});

test('capstone-dossier never auto-passes when evaluation fails', () => {
  const data = loadLesson('CE-PHD-30').lab.data;
  const result = evaluateLab('capstone-dossier', { ...capstoneScores, revisions: [...data.requiredRevisions], critical: true }, data, { course: { capstone } });
  assert.equal(result.evaluationPassed, false);
  assert.equal(result.ready, false);
  assert.equal(result.warning, true);
  assert.match(result.text, /revision required|not ready/i);
});

test('capstone-dossier accepts an omitted API argument and uses the global fallback', () => {
  const previousCourse = globalThis.CONTEXT_COURSE;
  globalThis.CONTEXT_COURSE = { capstone };
  try {
    const data = loadLesson('CE-PHD-30').lab.data;
    let result;
    assert.doesNotThrow(() => {
      result = evaluateLab('capstone-dossier', { ...capstoneScores, ...capstoneArtifacts, revisions: [...data.requiredRevisions], critical: false }, data, undefined);
    });
    assert.equal(result.evaluationPassed, true);
    assert.equal(result.ready, true);
  } finally {
    if (previousCourse === undefined) delete globalThis.CONTEXT_COURSE;
    else globalThis.CONTEXT_COURSE = previousCourse;
  }
});

test('evaluation-lab collects four learner labels per raw example and computes only submitted labels', () => {
  const data = loadLesson('CE-301-17').lab.data;
  const fields = LAB_CONFIGS['evaluation-lab'].fields(data);
  const responseFields = fields.filter((field) => /\.(retrieved|supported|taskSuccess|escalated)$/.test(field.name));
  assert.equal(responseFields.length, 40);
  assert.ok(responseFields.every((field) => field.type === 'select' && field.default === 'unlabeled'));
  const values = { slices: ['urgent'], focusSlice: 'urgent' };
  const labels = {
    'urgent-1': { retrieved: 'no', supported: 'no', taskSuccess: 'no', escalated: 'no' },
    'urgent-2': { retrieved: 'yes', supported: 'yes', taskSuccess: 'yes', escalated: 'yes' },
  };
  for (const [id, row] of Object.entries(labels)) {
    for (const [metric, value] of Object.entries(row)) values[`${id}.${metric}`] = value;
  }
  const result = evaluateLab('evaluation-lab', values, data, {});
  assert.match(result.text, /Labelled 2\/2 selected examples/);
  assert.match(result.text, /retrieval 50% \(2 labelled\)/);
  assert.match(result.text, /support 50% \(2 labelled\)/);
  assert.match(result.text, /task success 50% \(2 labelled\)/);
  assert.match(result.text, /escalation 50% \(2 labelled\)/);
  assert.equal(result.warning, true);
});

test('evaluation-lab leaves answer keys and prelabelled booleans out of learner inputs and scoring', () => {
  const data = structuredClone(loadLesson('CE-301-17').lab.data);
  for (const example of data.examples) {
    example.retrieved = true;
    example.supported = true;
    example.taskSuccess = true;
    example.escalated = true;
    example.answerKey = { retrieved: 'yes', supported: 'yes', taskSuccess: 'yes', escalated: 'yes' };
  }
  const fields = LAB_CONFIGS['evaluation-lab'].fields(data);
  assert.ok(fields.filter((field) => field.name.includes('.')).every((field) => field.default === 'unlabeled'));
  const result = evaluateLab('evaluation-lab', { slices: ['urgent'], focusSlice: 'urgent' }, data, {});
  assert.match(result.text, /Labelled 0\/2 selected examples/);
  assert.match(result.text, /retrieval n\/a \(0 labelled\)/);
  assert.doesNotMatch(result.text, /retrieval 100%/);
  assert.equal(result.warning, true);
});

test('evaluation-lab warns for selected-slice failures even when another focus slice looks successful', () => {
  const data = loadLesson('CE-301-17').lab.data;
  const values = { slices: [...data.requiredSlices], focusSlice: 'routine' };
  for (const example of data.examples) {
    for (const metric of ['retrieved', 'supported', 'taskSuccess', 'escalated']) values[`${example.id}.${metric}`] = 'yes';
  }
  values['urgent-1.taskSuccess'] = 'no';
  const result = evaluateLab('evaluation-lab', values, data, {});
  assert.match(result.text, /Labelled 10\/10 selected examples/);
  assert.match(result.text, /Selected-slice failures:.*urgent-1/);
  assert.equal(result.warning, true);
});

test('evaluation-lab text alternatives exclude answer keys and prelabelled judgments', () => {
  const data = structuredClone(loadLesson('CE-301-17').lab.data);
  data.examples[0].answerKey = { taskSuccess: 'yes', secret: 'answer-key-secret' };
  data.examples[0].taskSuccess = true;
  const alternative = labTextAlternative(data, 'evaluation-lab');
  assert.match(alternative, /routine-1/);
  assert.doesNotMatch(alternative, /answerKey|answer-key-secret|"taskSuccess"\s*:/);

  class FakeNode {
    constructor(tag) {
      this.tag = tag;
      this.children = [];
      this.attributes = {};
      this.textContent = '';
      this.classList = { add() {}, toggle() {} };
    }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    setAttribute(name, value) { this.attributes[name] = value; }
    addEventListener() {}
  }
  const findPre = (node) => node.tag === 'pre' ? node : node.children.map(findPre).find(Boolean);
  const previousDocument = globalThis.document;
  globalThis.document = { createElement: (tag) => new FakeNode(tag) };
  try {
    const container = new FakeNode('div');
    renderLab(container, { id: 'CE-301-17', lab: { type: 'evaluation-lab', title: 'Evaluation', description: '', data } }, {});
    const pre = findPre(container);
    assert.ok(pre);
    assert.doesNotMatch(pre.textContent, /answerKey|answer-key-secret|"taskSuccess"\s*:/);
    assert.match(pre.textContent, /routine-1/);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test('ranking-lab surfaces current conflicts and enforces granted contract/safety scopes', () => {
  const data = rankingConflictFixture;
  const values = {
    similarityWeight: 1,
    authorityWeight: 1,
    freshnessWeight: 1,
    enforcePermissions: true,
    deduplicate: true,
    grantedScopes: ['contract:read', 'safety:read', 'shipment:read'],
    conflictResolution: 'escalate',
  };
  const conflicted = evaluateLab('ranking-lab', values, data, {});
  assert.match(conflicted.text, /contract-conflict.*contract-current|contract-current.*contract-conflict/);
  assert.match(conflicted.text, /escalat/i);
  assert.equal(conflicted.warning, true);
  const missingSafety = evaluateLab('ranking-lab', { ...values, grantedScopes: ['contract:read', 'shipment:read'] }, data, {});
  assert.match(missingSafety.text, /Missing required scopes:.*safety:read/);
  assert.equal(missingSafety.warning, true);
});

test('ranking-lab resolves only explicit authority-backed conflicts and rejects ignoring them', () => {
  const data = {
    items: [
      { id: 'required', similarity: 0.9, authority: 'governing', effectiveDate: '2026-01-01', permission: 'contract:read' },
      { id: 'conflict', similarity: 0.8, authority: 'informative only', effectiveDate: '2026-01-01', permission: 'contract:read', conflictWith: 'required', conflict: 'Informative note disputes the governing contract' },
    ],
    requiredCandidate: 'required',
    requiredScopes: ['contract:read'],
  };
  const values = { similarityWeight: 1, authorityWeight: 1, freshnessWeight: 1, enforcePermissions: true, deduplicate: true, grantedScopes: ['contract:read'] };
  const resolved = evaluateLab('ranking-lab', { ...values, conflictResolution: 'prefer-governing' }, data, {});
  assert.match(resolved.text, /resolved.*required|required.*resolved/i);
  assert.equal(resolved.warning, false);
  const ignored = evaluateLab('ranking-lab', { ...values, conflictResolution: 'ignore' }, data, {});
  assert.match(ignored.text, /unresolved conflict/i);
  assert.equal(ignored.warning, true);
});

test('trace-lab evaluates baseline and variation events with real timestamps and owners', () => {
  const data = loadLesson('CE-401-19').lab.data;
  const values = { sensitiveLogs: [], includeMetadata: true, owner: 'Operations controller' };
  const baseline = evaluateLab('trace-lab', { ...values, traceVariant: 'baseline' }, data, {});
  assert.match(baseline.text, /req-742/);
  assert.match(baseline.text, /source@2026-12-27T09:59:50Z/);
  assert.match(baseline.text, /Causes: none found/);
  assert.match(baseline.text, /Operations controller/);
  assert.equal(baseline.warning, false);
  const variation = evaluateLab('trace-lab', { ...values, traceVariant: 'variation', owner: 'Operations incident owner' }, data, {});
  assert.match(variation.text, /req-743/);
  assert.match(variation.text, /source:stale@2026-12-27T10:04:50Z/);
  assert.match(variation.text, /retrieval:timeout@2026-12-27T10:04:55Z/);
  assert.match(variation.text, /3000ms>2000ms/);
  assert.match(variation.text, /manual-review/);
  assert.match(variation.text, /Operations incident owner/);
  assert.equal(variation.warning, true);
});

test('trace-lab detects a duration threshold breach even if the event status says success', () => {
  const data = structuredClone(loadLesson('CE-401-19').lab.data);
  data.variation.events.find((event) => event.stage === 'source').status = 'current';
  data.variation.events.find((event) => event.stage === 'retrieval').status = 'success';
  const result = evaluateLab('trace-lab', { traceVariant: 'variation', sensitiveLogs: [], includeMetadata: true, owner: '' }, data, {});
  assert.match(result.text, /retrieval:timeout@2026-12-27T10:04:55Z/);
  assert.match(result.text, /3000ms>2000ms/);
  assert.equal(result.warning, true);
});

test('chunk-lab exposes table, list, and effective versions and accepts only complete boundaries', () => {
  const data = loadLesson('CE-201-09').lab.data;
  const fields = LAB_CONFIGS['chunk-lab'].fields(data);
  assert.ok(fields.some((field) => field.name === 'structures'));
  assert.ok(fields.some((field) => field.name === 'effectiveVersion'));
  assert.ok(fields.some((field) => field.name === 'boundaryTests'));
  const versionField = fields.find((field) => field.name === 'effectiveVersion');
  assert.equal(versionField.options.length, 2);
  const result = evaluateLab('chunk-lab', completeChunkValues(data), data, {});
  assert.match(result.text, /approval-matrix/);
  assert.match(result.text, /Address change/);
  assert.match(result.text, /exception-list/);
  assert.match(result.text, /No payment detail changes/);
  assert.match(result.text, /7\.2/);
  assert.match(result.text, /7\.3/);
  assert.equal(result.warning, false);
});

test('chunk-lab rejects superseded versions, missing boundary tests, and malformed table rows', () => {
  const data = loadLesson('CE-201-09').lab.data;
  const superseded = evaluateLab('chunk-lab', { ...completeChunkValues(data), effectiveVersion: 'policy-7@7.2' }, data, {});
  assert.match(superseded.text, /superseded|stale/i);
  assert.equal(superseded.warning, true);
  const missingTest = evaluateLab('chunk-lab', { ...completeChunkValues(data), boundaryTests: ['rule-exception', 'list-condition', 'current-version', 'permission-inheritance'] }, data, {});
  assert.match(missingTest.text, /table-row/);
  assert.equal(missingTest.warning, true);
  const malformed = structuredClone(data);
  malformed.table.rows[0].pop();
  const malformedResult = evaluateLab('chunk-lab', completeChunkValues(malformed), malformed, {});
  assert.match(malformedResult.text, /table.*(header|row)|row.*header/i);
  assert.equal(malformedResult.warning, true);
});

test('context-map collects category and non-context sorting independently of inclusion', () => {
  const original = loadLesson('CE-101-02').lab.data;
  const data = { ...original, items: original.items.map((item) => item.id === 'plan' ? { ...item, present: true } : item) };
  const fields = LAB_CONFIGS['context-map'].fields(data);
  const categoryFields = fields.filter((field) => field.name.endsWith('.category'));
  assert.equal(categoryFields.length, data.items.length);
  assert.ok(categoryFields.every((field) => field.default === 'unclassified'));
  assert.ok(categoryFields.every((field) => field.options.includes('non-context')));
  const values = {
    included: data.items.filter((item) => item.context !== false).map((item) => item.id),
    accountableRole: 'Care coordinator',
  };
  for (const item of data.items) values[`${item.id}.category`] = item.context === false ? 'non-context' : item.category;
  const valid = evaluateLab('context-map', values, data, {});
  assert.match(valid.text, /Category sorting: complete/);
  assert.equal(valid.warning, false);
  const wrong = evaluateLab('context-map', { ...values, 'weights.category': 'model component' }, data, {});
  assert.match(wrong.text, /weights.*non-context/i);
  assert.equal(wrong.warning, true);
});

test('quality-register collects and reports independent relevance/authority/freshness/provenance ratings', () => {
  const data = loadLesson('CE-101-05').lab.data;
  const fields = LAB_CONFIGS['quality-register'].fields(data);
  const ratingFields = fields.filter((field) => /\.(relevance|authority|freshness|provenance)$/.test(field.name));
  assert.equal(ratingFields.length, data.sources.length * 4);
  assert.ok(ratingFields.every((field) => field.default === 'unrated'));
  const values = {
    selectedSources: ['plan', 'message'],
    authorityOverride: 'governing',
    conflictRule: data.rule,
    'plan.relevance': 'high',
    'plan.authority': 'high',
    'plan.freshness': 'low',
    'plan.provenance': 'high',
    'message.relevance': 'high',
    'message.authority': 'low',
    'message.freshness': 'high',
    'message.provenance': 'medium',
  };
  const result = evaluateLab('quality-register', values, data, {});
  assert.match(result.text, /plan relevance=high, authority=high, freshness=low, provenance=high/);
  assert.match(result.text, /message relevance=high, authority=low, freshness=high, provenance=medium/);
  assert.equal(result.warning, false);
  const missing = evaluateLab('quality-register', { ...values, 'message.provenance': 'unrated' }, data, {});
  assert.match(missing.text, /message.*provenance|provenance.*message/i);
  assert.equal(missing.warning, true);
  const contradictory = evaluateLab('quality-register', { ...values, 'message.authority': 'high', 'message.provenance': 'high' }, data, {});
  assert.match(contradictory.text, /message.*authority.*(inconsistent|expected)|message.*provenance.*(inconsistent|expected)/i);
  assert.equal(contradictory.warning, true);
});

test('research-protocol evaluates abstracts, methods, leakage, uncertainty, and critique', () => {
  const data = loadLesson('CE-PHD-25').lab.data;
  const result = evaluateLab('research-protocol', completeProtocolValues(data), data, {});
  assert.match(result.text, /Study A abstract:/);
  assert.match(result.text, /Study A methods:/);
  assert.match(result.text, /A.*leakage|leakage.*A/i);
  assert.match(result.text, /uncertainty/i);
  assert.equal(result.warning, true);
});

test('research-protocol requires a methods critique even when study dimensions are aligned', () => {
  const data = structuredClone(loadLesson('CE-PHD-25').lab.data);
  for (const study of data.studies) {
    study.task = 'Narrative QA';
    study.metric = 'Exact match';
    study.model = 'Model X';
    study.abstract = 'Bounded fictional narrative QA result.';
    study.methods = 'Held-out synthetic questions; preregistered metrics; confidence intervals reported.';
  }
  const complete = evaluateLab('research-protocol', completeProtocolValues(data), data, {});
  assert.match(complete.text, /Studies directly comparable: true/);
  assert.equal(complete.warning, false);
  const missingCritique = evaluateLab('research-protocol', { ...completeProtocolValues(data), methodsCritique: '' }, data, {});
  assert.match(missingCritique.text, /methods\/abstract critique/i);
  assert.equal(missingCritique.warning, true);
  const omittedValues = completeProtocolValues(data);
  delete omittedValues.methodsCritique;
  const omittedCritique = evaluateLab('research-protocol', omittedValues, data, {});
  assert.match(omittedCritique.text, /methods\/abstract critique/i);
  assert.equal(omittedCritique.warning, true);
});

test('adaptation-loop evaluates numeric payload outcomes against min/max thresholds', () => {
  const data = loadLesson('CE-PHD-26').lab.data;
  const fields = LAB_CONFIGS['adaptation-loop'].fields(data);
  assert.ok(fields.some((field) => field.name === 'payloadsReviewed'));
  const result = evaluateLab('adaptation-loop', completeAdaptationValues(data), data, {});
  assert.match(result.text, /poisoned-feedback: observed 3; threshold max 0; breached: yes/);
  assert.match(result.text, /proxy-metric-gaming: observed 0\.74; threshold min 0\.9; breached: yes/);
  assert.match(result.text, /Block the write|Stop adaptation/);
  assert.equal(result.warning, true);
});

test('adaptation-loop treats values equal to safe min/max boundaries as non-breaches', () => {
  const data = structuredClone(loadLesson('CE-PHD-26').lab.data);
  data.payloads.find((payload) => payload.id === 'poisoned-feedback').threshold.value = 3;
  data.payloads.find((payload) => payload.id === 'proxy-metric-gaming').threshold.value = 0.74;
  const result = evaluateLab('adaptation-loop', completeAdaptationValues(data), data, {});
  assert.match(result.text, /poisoned-feedback: observed 3; threshold max 3; breached: no/);
  assert.match(result.text, /proxy-metric-gaming: observed 0\.74; threshold min 0\.74; breached: no/);
  assert.equal(result.warning, false);
});

test('multimodal-timeline uses actual arrival/decision timestamps and consent values', () => {
  const data = loadLesson('CE-PHD-27').lab.data;
  const delayed = evaluateLab('multimodal-timeline', { scenario: 'delayed location', signals: data.signals.map((signal) => signal.id), fallback: data.fallback }, data, {});
  assert.match(delayed.text, /telematics.*2026-12-27T10:00:05Z.*late|late.*telematics.*2026-12-27T10:00:05Z/i);
  assert.match(delayed.text, /preference.*consent withdrawn|consent withdrawn.*preference/i);
  assert.equal(delayed.warning, true);
  const onTimeData = structuredClone(data);
  const telematics = onTimeData.signals.find((signal) => signal.id === 'telematics');
  telematics.arrivalTime = '2026-12-27T09:59:55Z';
  telematics.late = false;
  const onTime = evaluateLab('multimodal-timeline', { scenario: 'delayed location', signals: ['telematics'], fallback: data.fallback }, onTimeData, {});
  assert.match(onTime.text, /telematics.*current|current.*telematics/i);
  assert.equal(onTime.warning, false);
});

test('multimodal-timeline marks missing arrival timestamps unknown instead of fabricating them', () => {
  const data = structuredClone(loadLesson('CE-PHD-27').lab.data);
  delete data.signals.find((signal) => signal.id === 'image').arrivalTime;
  const result = evaluateLab('multimodal-timeline', { scenario: 'missing image', signals: ['image'], fallback: data.fallback }, data, {});
  assert.match(result.text, /image.*arrival.*(missing|unknown|invalid)|arrival.*(missing|unknown|invalid).*image/i);
  assert.equal(result.warning, true);
});

test('portability-lab verifies imported effective dates, source authority, and versions', () => {
  const data = loadLesson('CE-PHD-28').lab.data;
  const fields = LAB_CONFIGS['portability-lab'].fields(data);
  for (const name of ['effectiveDate', 'sourceAuthority', 'policyVersion']) {
    const field = fields.find((candidate) => candidate.name === name);
    assert.ok(field, name);
    assert.equal(field.default, '', `${name} must be learner-supplied`);
  }
  const complete = {
    tests: [...data.roundTripTests],
    roleMapping: data.package.permissions.role,
    enforcement: true,
    effectiveDate: data.package.effectiveDate,
    sourceAuthority: data.package.sourceAuthority,
    policyVersion: data.package.policyVersions.join(', '),
  };
  const valid = evaluateLab('portability-lab', complete, data, {});
  assert.match(valid.text, /2026-12-01/);
  assert.match(valid.text, /Meridian Compliance Policy Office/);
  assert.equal(valid.warning, false);
  const cases = [
    { values: { ...complete, effectiveDate: '2025-01-01' }, pattern: /effective.date/i },
    { values: { ...complete, sourceAuthority: 'Unknown authority' }, pattern: /source.authority/i },
    { values: { ...complete, policyVersion: '7.1' }, pattern: /version/i },
  ];
  for (const item of cases) {
    const result = evaluateLab('portability-lab', item.values, data, {});
    assert.match(result.text, item.pattern);
    assert.equal(result.warning, true);
  }
  for (const name of ['effectiveDate', 'sourceAuthority', 'policyVersion']) {
    const omitted = { ...complete };
    delete omitted[name];
    const result = evaluateLab('portability-lab', omitted, data, {});
    assert.match(result.text, /missing/i, name);
    assert.equal(result.warning, true, name);
  }
});
