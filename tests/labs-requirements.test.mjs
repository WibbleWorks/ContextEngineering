import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { LAB_CONFIGS, evaluateLab } from '../js/labs.js';

const root = resolve(import.meta.dirname, '..');
const lessonPaths = {
  'CE-201-07': 'lessons/201/CE-201-07.json',
  'CE-301-16': 'lessons/301/CE-301-16.json',
  'CE-401-21': 'lessons/401/CE-401-21.json',
  'CE-PHD-25': 'lessons/phd/CE-PHD-25.json',
  'CE-PHD-29': 'lessons/phd/CE-PHD-29.json',
};
const loadLesson = (id) => JSON.parse(readFileSync(resolve(root, lessonPaths[id]), 'utf8'));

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

function alignedProtocolData(data) {
  const aligned = structuredClone(data);
  for (const study of aligned.studies) {
    study.task = 'Narrative QA';
    study.metric = 'Exact match';
    study.model = 'Model X';
    study.abstract = 'Bounded fictional narrative QA result.';
    study.methods = 'Held-out synthetic questions; preregistered metrics; confidence intervals reported.';
  }
  return aligned;
}

test('governance register requires audit evidence in addition to approval, test, and rollback', () => {
  const data = loadLesson('CE-401-21').lab.data;
  const values = {
    artifacts: data.artifacts.map((artifact) => artifact.id),
    newVersion: '4.1',
    approval: true,
    tested: true,
    safeRollback: true,
    auditEvidence: '',
  };
  const missingAudit = evaluateLab('governance-register', values, data, {});
  assert.equal(missingAudit.warning, true);
  assert.match(missingAudit.text, /audit/i);
  assert.doesNotMatch(missingAudit.text, /Missing controls: none/i);

  const complete = evaluateLab('governance-register', {
    ...values,
    auditEvidence: 'Audit log records the approver, timestamp, and before/after versions',
  }, data, {});
  assert.equal(complete.warning, false);
  assert.match(complete.text, /audit/i);
});

test('governance register evaluates every declared requiredEvidence entry and fails closed on unknown requirements', () => {
  const data = structuredClone(loadLesson('CE-401-21').lab.data);
  data.emergencyChange.requiredEvidence.push('independent review');
  const result = evaluateLab('governance-register', {
    artifacts: data.artifacts.map((artifact) => artifact.id),
    newVersion: '4.1',
    approval: true,
    tested: true,
    safeRollback: true,
    auditEvidence: 'Audit log records the approver, timestamp, and before/after versions',
  }, data, {});
  assert.equal(result.warning, true);
  assert.match(result.text, /independent review/i);
  assert.match(result.text, /unsupported|missing|no evaluator|not evaluated/i);
});

test('governance audit evidence must be an observable record rather than a placeholder', () => {
  const data = loadLesson('CE-401-21').lab.data;
  const result = evaluateLab('governance-register', {
    artifacts: data.artifacts.map((artifact) => artifact.id),
    newVersion: '4.1',
    approval: true,
    tested: true,
    safeRollback: true,
    auditEvidence: 'done',
  }, data, {});
  assert.equal(result.warning, true);
  assert.match(result.text, /audit.*(?:evidence|record|log)|(?:evidence|record|log).*audit/i);
});

test('proposal defence rejects model-bill-only economics even when every other field is complete', () => {
  const data = loadLesson('CE-PHD-29').lab.data;
  const complete = {
    baseline: 'Comparable retrieval baseline with the same holdout',
    riskOwner: 'Clinical safety officer',
    economicDenominator: 'model bill only',
    reversal: 'Switch options if verified task success falls below the agreed threshold',
    revisions: [...data.requiredRevisions],
  };
  const invalid = evaluateLab('proposal-defence', complete, data, {});
  assert.equal(invalid.warning, true);
  assert.match(invalid.text, /economicDenominator|economic denominator/i);
  assert.match(invalid.text, /verified.*outcome|verified.*success/i);
  assert.match(invalid.text, /review/i);
  assert.match(invalid.text, /rework/i);
  assert.doesNotMatch(invalid.text, /Missing fields: none/i);

  const valid = evaluateLab('proposal-defence', {
    ...complete,
    economicDenominator: 'Cost per verified successful outcome including model, review, and rework costs',
  }, data, {});
  assert.equal(valid.warning, false);
});

test('research protocol reports every required slice omitted from the learner selection', () => {
  const data = alignedProtocolData(loadLesson('CE-PHD-25').lab.data);
  const values = { ...completeProtocolValues(data), slices: ['no-answer'] };
  const result = evaluateLab('research-protocol', values, data, {});
  assert.equal(result.warning, true);
  assert.match(result.text, /Protocol missing:[^\n]*urgent/);
  assert.match(result.text, /Protocol missing:[^\n]*stale/);
  assert.match(result.text, /Protocol missing:[^\n]*cross-tenant/);
  assert.doesNotMatch(result.text, /Protocol missing: none/i);
});

test('research protocol rejects unknown slices as well as missing required slices', () => {
  const data = alignedProtocolData(loadLesson('CE-PHD-25').lab.data);
  const values = { ...completeProtocolValues(data), slices: [...data.protocol.slices, 'invented-slice'] };
  const result = evaluateLab('research-protocol', values, data, {});
  assert.equal(result.warning, true);
  assert.match(result.text, /unknown.*invented-slice|invented-slice.*unknown/i);
});

test('blank Token’omics numeric inputs are missing evidence, not zero or null success', async (t) => {
  const data = loadLesson('CE-201-07').lab.data;
  const fields = LAB_CONFIGS['token-budget'].fields(data);
  const complete = Object.fromEntries(fields.map((field) => [field.name, field.default]));
  for (const name of ['duplicateTokens', 'outputTokens']) {
    await t.test(name, () => {
      const result = evaluateLab('token-budget', { ...complete, [name]: null }, data, {});
      assert.equal(result.warning, true);
      assert.match(result.text, new RegExp(`${name}.*missing|missing.*${name}`, 'i'));
      assert.doesNotMatch(result.text, /null/);
      assert.doesNotMatch(result.text, /Input: \d+ tokens/);
    });
  }
  await t.test('protected category blank is also explicit missing input', () => {
    const result = evaluateLab('token-budget', { ...complete, instructionsTokens: '' }, data, {});
    assert.equal(result.warning, true);
    assert.match(result.text, /instructionsTokens.*missing|missing.*instructionsTokens/i);
    assert.doesNotMatch(result.text, /Input: \d+ tokens/);
  });
});

test('Token’omics lab displays linked source amounts and cross-reference exclusion metadata', () => {
  const data = structuredClone(loadLesson('CE-301-16').lab.data);
  data.additionalRetrievalCalls.find((call) => call.id === 'retrieval-1').tokens = 6000;
  const result = evaluateLab('tokenomics-calculator', {
    attemptIds: data.attempts.map((attempt) => attempt.id),
    retrievalCallIds: data.additionalRetrievalCalls.map((call) => call.id),
    protectEvidence: true,
  }, data, {});
  assert.equal(result.warning, false);
  assert.match(result.text, /Expected totals match: true/);
  const linkedRow = result.text.split('\n').find((line) => line.includes('retrieval-1@'));
  assert.ok(linkedRow);
  assert.match(linkedRow, /inputTokens=6000/);
  assert.match(linkedRow, /countedInTotals=false/);
  assert.match(linkedRow, /includedInAttemptId=attempt-1/);
});
