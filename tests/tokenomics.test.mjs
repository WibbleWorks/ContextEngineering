import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateAttempt,
  calculateLatency,
  calculateTrace,
  calculateUnitEconomics,
  sensitivityAnalysis,
} from '../js/tokenomics.js';

const template = {
  instructionTokens: 2000,
  retrievalTokens: 6000,
  historyTokens: 1000,
  toolSchemaResultTokens: 3000,
  outputTokens: 1000,
  cachedTokensIncludedInInput: 0,
  toolCalls: 2,
};

test('attempt and trace calculations reconcile input, output, cache, and tools', () => {
  assert.deepEqual(calculateAttempt(template), {
    inputTokens: 12000,
    outputTokens: 1000,
    cachedTokens: 0,
    toolCalls: 2,
  });
  const result = calculateTrace([template, template, template], [{ tokens: 4000 }, { tokens: 4000 }]);
  assert.equal(result.inputTokens, 44000);
  assert.equal(result.outputTokens, 3000);
  assert.equal(result.toolCalls, 6);
  assert.equal(result.attempts.length, 3);
});

test('cached tokens are a subset and are never added twice', () => {
  const result = calculateTrace([{ ...template, cachedTokensIncludedInInput: 2000 }]);
  assert.equal(result.inputTokens, 12000);
  assert.equal(result.cachedTokens, 2000);
  assert.throws(() => calculateAttempt({ ...template, instructionTokens: -1 }), /non-negative/i);
  assert.throws(() => calculateAttempt({ ...template, retrievalTokens: 'many' }), /finite/i);
});

test('token counts are integers and cached tokens cannot exceed input tokens', () => {
  assert.throws(() => calculateAttempt({ ...template, retrievalTokens: 1.5 }), /integer/i);
  assert.throws(() => calculateAttempt({ ...template, instructionTokens: 1, retrievalTokens: 0, historyTokens: 0, toolSchemaResultTokens: 0, cachedTokensIncludedInInput: 2 }), /cached.*input|subset/i);
});

test('latency sums every component and rejects invalid values', () => {
  assert.equal(calculateLatency({ retrieval: 900, queue: 200, generation: 4200, tools: 700, orchestration: 300, retries: 1200 }), 7500);
  assert.throws(() => calculateLatency({ retrieval: -5 }), /non-negative/i);
  assert.throws(() => calculateLatency({ retrieval: 0.5 }), /integer/i);
});

test('unit economics separates model bill, loaded attempt, and verified outcome', () => {
  const baseline = {
    attempts: 100,
    modelCost: 100,
    reviewCost: 30,
    reworkCost: 20,
    oversightCost: 10,
    verifiedSuccesses: 80,
    harmfulCases: 2,
    unresolvedCases: 18,
  };
  const result = calculateUnitEconomics(baseline);
  assert.equal(result.totalCost, 160);
  assert.equal(result.modelCostPerAttempt, 1);
  assert.equal(result.fullyLoadedCostPerAttempt, 1.6);
  assert.equal(result.costPerVerifiedSuccess, 2);
  assert.equal(result.harmfulCases, 2);
  assert.equal(result.unresolvedCases, 18);
});

test('zero successes returns null rather than infinity and invalid populations fail', () => {
  const result = calculateUnitEconomics({ attempts: 10, modelCost: 10, reviewCost: 0, reworkCost: 0, oversightCost: 0, verifiedSuccesses: 0, harmfulCases: 0, unresolvedCases: 10 });
  assert.equal(result.costPerVerifiedSuccess, null);
  assert.throws(() => calculateUnitEconomics({ attempts: 0, modelCost: 0, verifiedSuccesses: 0 }), /attempts/i);
  assert.throws(() => calculateUnitEconomics({ attempts: 10, modelCost: 1, verifiedSuccesses: 11 }), /population/i);
});

test('sensitivity analysis evaluates every scenario with the same cost model', () => {
  const baseline = { attempts: 100, modelCost: 100, reviewCost: 30, reworkCost: 20, oversightCost: 10, verifiedSuccesses: 80, harmfulCases: 2, unresolvedCases: 18 };
  const results = sensitivityAnalysis(baseline, [
    { id: 'price-drop', modelCost: 60 },
    { id: 'acceptance-drop', verifiedSuccesses: 60, reviewCost: 45, reworkCost: 35 },
    { id: 'tool-and-failure-heavy', toolCost: 50, failureCost: 5 },
  ]);
  assert.equal(results.length, 3);
  assert.equal(results[0].costPerVerifiedSuccess, 1.5);
  assert.ok(Math.abs(results[1].costPerVerifiedSuccess - (190 / 60)) < 0.0001);
  assert.equal(results[2].totalCost, 215);
  assert.equal(results[2].toolCost, 50);
  assert.equal(results[2].failureCost, 5);
  assert.ok(Math.abs(results[2].costPerVerifiedSuccess - (215 / 80)) < 0.0001);
});

test('tool and failure costs load every unit-economic denominator', () => {
  const baseline = {
    attempts: 100,
    modelCost: 100,
    reviewCost: 30,
    reworkCost: 20,
    oversightCost: 10,
    verifiedSuccesses: 80,
    harmfulCases: 2,
    unresolvedCases: 18,
  };
  const toolOnly = calculateUnitEconomics({ ...baseline, toolCost: 50 });
  assert.equal(toolOnly.totalCost, 210);
  assert.equal(toolOnly.fullyLoadedCostPerAttempt, 2.1);
  assert.equal(toolOnly.costPerVerifiedSuccess, 2.625);
  assert.equal(toolOnly.toolCost, 50);
  assert.equal(toolOnly.failureCost, 0);

  const toolAndFailure = calculateUnitEconomics({ ...baseline, toolCost: 50, failureCost: 5 });
  assert.equal(toolAndFailure.totalCost, 215);
  assert.equal(toolAndFailure.fullyLoadedCostPerAttempt, 2.15);
  assert.equal(toolAndFailure.costPerVerifiedSuccess, 2.6875);
  assert.equal(toolAndFailure.failureCost, 5);
  assert.throws(() => calculateUnitEconomics({ ...baseline, toolCost: -1 }), /toolCost.*non-negative/i);
});

test('outcome reporting derives rather than drops unclassified attempts', () => {
  const result = calculateUnitEconomics({
    attempts: 100,
    modelCost: 100,
    verifiedSuccesses: 70,
    harmfulCases: 5,
    unresolvedCases: 10,
  });
  assert.equal(result.attempts, 100);
  assert.equal(result.unclassifiedCases, 15);
  assert.equal(result.verifiedSuccesses + result.harmfulCases + result.unresolvedCases + result.unclassifiedCases, result.attempts);
});

test('blank required attempt and additional-call token inputs are rejected rather than treated as zero', () => {
  assert.throws(() => calculateAttempt({ ...template, retrievalTokens: null }), /retrievalTokens.*(?:required|finite|integer)|(?:required|finite|integer).*retrievalTokens/i);
  const omitted = { ...template };
  delete omitted.retrievalTokens;
  assert.throws(() => calculateAttempt(omitted), /retrievalTokens.*(?:required|finite|integer)|(?:required|finite|integer).*retrievalTokens/i);
  const omittedOutput = { ...template };
  delete omittedOutput.outputTokens;
  assert.throws(() => calculateAttempt(omittedOutput), /outputTokens.*(?:required|finite|integer)|(?:required|finite|integer).*outputTokens/i);
  assert.throws(() => calculateTrace([template], [{ id: 'blank-call', kind: 'retrieval', tokens: null }]), /tokens.*(?:required|finite|integer)|(?:required|finite|integer).*tokens/i);
});
