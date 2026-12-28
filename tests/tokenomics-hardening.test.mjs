import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { calculateAttempt, calculateTrace, calculateUnitEconomics } from '../js/tokenomics.js';
import { evaluateLab } from '../js/labs.js';

const root = resolve(import.meta.dirname, '..');
const lesson16 = () => JSON.parse(readFileSync(resolve(root, 'lessons/301/CE-301-16.json'), 'utf8')).lab.data;
const lesson20 = () => JSON.parse(readFileSync(resolve(root, 'lessons/401/CE-401-20.json'), 'utf8')).lab.data;

const template = {
  instructionTokens: 2000,
  retrievalTokens: 6000,
  historyTokens: 1000,
  toolSchemaResultTokens: 3000,
  outputTokens: 1000,
  cachedTokensIncludedInInput: 0,
  toolCalls: 2,
};

function tokenValues(data, variant = '') {
  return {
    attemptIds: data.attempts.map((attempt) => attempt.id),
    retrievalCallIds: data.additionalRetrievalCalls.map((call) => call.id),
    protectEvidence: true,
    sensitivityVariant: variant,
  };
}

test('cached token pricing charges the cached subset once instead of double charging input', () => {
  const data = structuredClone(lesson16());
  data.pricing = {
    inputPerMillion: 10,
    outputPerMillion: 20,
    cachedPerMillion: 2,
    cachedTokensChargedSeparately: true,
    toolChargePerCall: 3,
  };
  const variant = data.sensitivityExtension.variants.find((candidate) => candidate.id === 'smaller-retrieval');
  variant.expectedCost = 18.436;
  const result = evaluateLab('tokenomics-calculator', tokenValues(data, 'smaller-retrieval'), data, {});
  assert.equal(result.variant.arithmeticMatches, true);
  assert.equal(result.variant.costAvailable, true);
  assert.ok(Math.abs(result.variant.cost - 18.436) < 1e-9);
  assert.equal(result.warning, false);

  const bundled = structuredClone(data);
  bundled.pricing.cachedTokensChargedSeparately = false;
  bundled.pricing.cachedPerMillion = null;
  const bundledVariant = bundled.sensitivityExtension.variants.find((candidate) => candidate.id === 'smaller-retrieval');
  bundledVariant.expectedCost = 18.46;
  const bundledResult = evaluateLab('tokenomics-calculator', tokenValues(bundled, 'smaller-retrieval'), bundled, {});
  assert.equal(bundledResult.variant.arithmeticMatches, true);
  assert.ok(Math.abs(bundledResult.variant.cost - 18.46) < 1e-9);
  assert.equal(bundledResult.warning, false);
});

test('authored lesson pricing shape with toolCharges and inferred cache semantics is accepted when populated', () => {
  const data = structuredClone(lesson16());
  data.pricing = {
    inputPerMillion: 10,
    outputPerMillion: 20,
    cachedPerMillion: 2,
    toolCharges: 3,
    note: 'Fictional rate fixture for contract test only',
  };
  const variant = data.sensitivityExtension.variants.find((candidate) => candidate.id === 'smaller-retrieval');
  variant.expectedCost = 18.436;
  const result = evaluateLab('tokenomics-calculator', tokenValues(data, 'smaller-retrieval'), data, {});
  assert.equal(result.variant.arithmeticMatches, true);
  assert.equal(result.variant.costAvailable, true);
  assert.ok(Math.abs(result.variant.cost - 18.436) < 1e-9);
  assert.equal(result.warning, false);

  const bundled = structuredClone(data);
  bundled.pricing.cachedPerMillion = null;
  const bundledVariant = bundled.sensitivityExtension.variants.find((candidate) => candidate.id === 'smaller-retrieval');
  bundledVariant.expectedCost = 18.46;
  const bundledResult = evaluateLab('tokenomics-calculator', tokenValues(bundled, 'smaller-retrieval'), bundled, {});
  assert.equal(bundledResult.variant.arithmeticMatches, true);
  assert.ok(Math.abs(bundledResult.variant.cost - 18.46) < 1e-9);
  assert.equal(bundledResult.warning, false);

  const missing = structuredClone(lesson16());
  const missingResult = evaluateLab('tokenomics-calculator', tokenValues(missing, 'smaller-retrieval'), missing, {});
  assert.equal(missingResult.variant.costAvailable, false);
  assert.match(missingResult.text, /cost unavailable/i);
});

test('negative or fractional pricing rates fail closed instead of producing negative cost', () => {
  for (const rates of [
    { inputPerMillion: -100, outputPerMillion: 10, cachedPerMillion: 2, cachedTokensChargedSeparately: true, toolChargePerCall: 1 },
    { inputPerMillion: 10, outputPerMillion: -5, cachedPerMillion: 2, cachedTokensChargedSeparately: true, toolChargePerCall: 1 },
    { inputPerMillion: 10, outputPerMillion: 5, cachedPerMillion: -1, cachedTokensChargedSeparately: true, toolChargePerCall: 1 },
    { inputPerMillion: 10, outputPerMillion: 5, cachedPerMillion: 2, cachedTokensChargedSeparately: true, toolChargePerCall: -1 },
    { inputPerMillion: 0.5, outputPerMillion: 5, cachedPerMillion: 2, cachedTokensChargedSeparately: true, toolChargePerCall: 1 },
  ]) {
    const data = structuredClone(lesson16());
    data.pricing = rates;
    const result = evaluateLab('tokenomics-calculator', tokenValues(data, 'smaller-retrieval'), data, {});
    assert.equal(result.warning, true, JSON.stringify(rates));
    assert.match(result.text, /cost unavailable|pricing|non-negative integer/i);
  }
});

test('duplicate trace attempt and call IDs fail closed', () => {
  assert.throws(() => calculateTrace([
    { ...template, id: 'attempt-1' },
    { ...template, id: 'attempt-1' },
  ], []), /duplicate.*attempt-1|duplicate.*ID/i);
  assert.throws(() => calculateTrace([{ ...template, id: 'attempt-1' }], [
    { id: 'retrieval-1', kind: 'retrieval', tokens: 100 },
    { id: 'retrieval-1', kind: 'retrieval', tokens: 100 },
  ]), /duplicate.*retrieval-1|duplicate.*ID/i);
  assert.throws(() => calculateTrace([{ ...template, id: 'shared-id' }], [
    { id: 'shared-id', kind: 'retrieval', tokens: 100 },
  ]), /duplicate.*shared-id|duplicate.*ID/i);
  assert.throws(() => calculateTrace([{
    ...template,
    id: 'attempt-1',
    toolCalls: [
      { id: 'tool-1', kind: 'tool' },
      { id: 'tool-1', kind: 'tool' },
    ],
  }], []), /duplicate.*tool-1|duplicate.*ID/i);

  const data = structuredClone(lesson16());
  data.attempts[1].id = data.attempts[0].id;
  assert.throws(() => evaluateLab('tokenomics-calculator', tokenValues(data), data, {}), /duplicate|ID/i);
});

test('explicit null and blank numeric evidence is rejected rather than becoming zero', () => {
  const baseline = {
    attempts: 100,
    modelCost: 100,
    reviewCost: 30,
    reworkCost: 20,
    oversightCost: 10,
    toolCost: 0,
    failureCost: 0,
    verifiedSuccesses: 80,
    harmfulCases: 2,
    unresolvedCases: 18,
  };
  for (const field of ['reviewCost', 'reworkCost', 'oversightCost', 'toolCost', 'failureCost', 'harmfulCases', 'unresolvedCases']) {
    assert.throws(() => calculateUnitEconomics({ ...baseline, [field]: null }), new RegExp(field), field);
    assert.throws(() => calculateUnitEconomics({ ...baseline, [field]: '' }), new RegExp(field), field);
  }
  assert.throws(() => calculateAttempt({ ...template, toolCalls: null }), /toolCalls/i);
  assert.throws(() => calculateAttempt({ ...template, cachedTokensIncludedInInput: null }), /cachedTokensIncludedInInput/i);

  const data = lesson20();
  const result = evaluateLab('unit-economics', {
    ...data.baseline,
    reviewCost: null,
    scenario: 'baseline',
    showAll: false,
    team: 'Meridian operations',
    qualityGuardrails: [...(data.optimisationGuardrails ?? [])],
  }, data, {});
  assert.equal(result.warning, true);
  assert.match(result.text, /reviewCost/i);
  assert.doesNotMatch(result.text, /Total cost 160/);
});

test('tokenomics-calculator requires explicit trace selections and rejects blank selections', () => {
  const data = lesson16();
  for (const values of [
    { protectEvidence: true },
    { attemptIds: null, retrievalCallIds: null, protectEvidence: true },
    { attemptIds: [], retrievalCallIds: [], protectEvidence: true },
  ]) {
    const result = evaluateLab('tokenomics-calculator', values, data, {});
    assert.equal(result.warning, true);
    assert.match(result.text, /select|selection|missing|blank/i);
  }
});

test('published tokenomics arithmetic remains unchanged', () => {
  const data = lesson16();
  const trace = calculateTrace(data.attempts, data.additionalRetrievalCalls);
  assert.equal(trace.inputTokens, 44000);
  assert.equal(trace.outputTokens, 3000);
  assert.equal(trace.cachedTokens, 3000);
  assert.equal(trace.toolCalls, 6);
  assert.equal(trace.totalLatencyMs, 20700);

  const base = lesson20().baseline;
  assert.equal(calculateUnitEconomics(base).totalCost, 160);
  assert.equal(calculateUnitEconomics({ ...base, toolCost: 50 }).totalCost, 210);
  assert.equal(calculateUnitEconomics({ ...base, toolCost: 50, failureCost: 5 }).totalCost, 215);
});
