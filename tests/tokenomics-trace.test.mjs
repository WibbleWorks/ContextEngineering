import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { calculateAttempt, calculateTrace } from '../js/tokenomics.js';

const root = resolve(import.meta.dirname, '..');
const lesson = JSON.parse(readFileSync(resolve(root, 'lessons/301/CE-301-16.json'), 'utf8'));

const baseAttempt = {
  instructionTokens: 2000,
  retrievalTokens: 6000,
  historyTokens: 1000,
  toolSchemaResultTokens: 3000,
  outputTokens: 1000,
  cachedTokensIncludedInInput: 0,
  toolCalls: 2,
};

test('split tool tokens take precedence over a legacy aggregate without double counting', () => {
  const result = calculateAttempt({
    ...baseAttempt,
    id: 'attempt-1',
    timestamp: '2026-12-27T10:00:00Z',
    outcome: 'unsupported',
    retryOf: null,
    loopId: 'loop-1',
    duplicateRetrievalIds: ['retrieval-0'],
    cacheFlags: { retrieval: true, history: false },
    toolSchemaTokens: 1200,
    toolResultTokens: 1800,
    latencyMs: { retrieval: 900, queue: 200, generation: 4200, tools: 700, orchestration: 300, retries: 0 },
  });
  assert.equal(result.inputTokens, 12000);
  assert.equal(result.toolSchemaTokens, 1200);
  assert.equal(result.toolResultTokens, 1800);
  assert.equal(result.id, 'attempt-1');
  assert.equal(result.timestamp, '2026-12-27T10:00:00Z');
  assert.equal(result.outcome, 'unsupported');
  assert.equal(result.loopId, 'loop-1');
  assert.deepEqual(result.duplicateRetrievalIds, ['retrieval-0']);
  assert.deepEqual(result.cacheFlags, { retrieval: true, history: false });
  assert.equal(result.totalLatencyMs, 6300);
});

test('explicit tool records count by kind while retrieval-only calls do not', () => {
  let result;
  assert.doesNotThrow(() => {
    result = calculateTrace([
      {
        ...baseAttempt,
        id: 'attempt-1',
        toolCalls: [
          { id: 'tool-1', kind: 'tool', callKind: 'contract.validate', outcome: 'success' },
          { id: 'tool-2', kind: 'tool', callKind: 'safety.check', outcome: 'success', retryOf: 'tool-0' },
        ],
      },
    ], [
      { id: 'retrieval-2', kind: 'retrieval', callKind: 'contract.search', tokens: 4000, duplicateOf: 'retrieval-1', outcome: 'duplicate' },
    ]);
  });
  assert.equal(result.toolCalls, 2);
  assert.equal(result.toolCallRecords.length, 2);
  assert.equal(result.toolCallRecords[1].retryOf, 'tool-0');
  assert.equal(result.retrievalCalls.length, 1);
  assert.equal(result.retrievalCalls[0].id, 'retrieval-2');
  assert.equal(result.retrievalCalls[0].duplicateOf, 'retrieval-1');
  assert.equal(result.retrievalCalls[0].outcome, 'duplicate');
});

test('explicit, retrieval, missing, and unknown call kinds are classified consistently', async (t) => {
  const records = [
    { id: 'tool', kind: 'tool', callKind: 'contract.validate' },
    { id: 'retrieval', kind: 'retrieval', callKind: 'contract.search' },
    { id: 'missing', callKind: 'contract.search' },
    { id: 'unknown', kind: 'mystery', callKind: 'contract.search' },
  ];
  for (const source of ['attempt', 'additional']) {
    await t.test(source, () => {
      const result = source === 'attempt'
        ? calculateTrace([{ ...baseAttempt, id: 'attempt-1', toolCalls: records }], [])
        : calculateTrace([{ ...baseAttempt, toolCalls: 0 }], records.map((call) => ({ ...call, tokens: 1 })));
      assert.equal(result.toolCalls, 1);
      assert.deepEqual(result.toolCallRecords.map((call) => call.id), ['tool']);
      assert.deepEqual(result.retrievalCalls.map((call) => call.id), ['retrieval']);
      assert.deepEqual(result.unclassifiedCallRecords.map((call) => call.id), ['missing', 'unknown']);
    });
  }
});

test('trace latency is summed from actual attempt and call entries', () => {
  const result = calculateTrace([
    { ...baseAttempt, id: 'attempt-1', latencyMs: { retrieval: 900, generation: 4200, retries: 0 } },
    { ...baseAttempt, id: 'attempt-2', latencyMs: { retrieval: 900, generation: 4200, retries: 600 } },
  ], [
    { id: 'retrieval-2', kind: 'retrieval', tokens: 4000, latencyMs: { retrieval: 300 } },
    { id: 'retrieval-3', kind: 'retrieval', tokens: 4000, latencyMs: { retrieval: 300 } },
  ]);
  assert.equal(result.attempts[0].totalLatencyMs, 5100);
  assert.equal(result.attempts[1].totalLatencyMs, 5700);
  assert.equal(result.latencyMs.retrieval, 2400);
  assert.equal(result.latencyMs.generation, 8400);
  assert.equal(result.latencyMs.retries, 600);
  assert.equal(result.totalLatencyMs, 11400);
});

test('CE-301-16 publishes nonidentical attempt-level records with links, outcomes, and cache flags', () => {
  const { attempts, additionalRetrievalCalls, pricing } = lesson.lab.data;
  assert.equal(attempts.length, 3);
  assert.ok(attempts.every((attempt) => attempt && typeof attempt === 'object' && !Array.isArray(attempt)));
  assert.equal(new Set(attempts.map((attempt) => JSON.stringify(attempt))).size, 3);
  for (const attempt of attempts) {
    assert.ok(attempt.id);
    assert.ok(attempt.timestamp);
    assert.ok(attempt.outcome);
    assert.ok(attempt.cacheFlags && typeof attempt.cacheFlags === 'object');
    assert.ok(Number.isInteger(attempt.toolSchemaTokens));
    assert.ok(Number.isInteger(attempt.toolResultTokens));
    assert.ok(Array.isArray(attempt.toolCalls));
    assert.ok(attempt.latencyMs && typeof attempt.latencyMs === 'object');
  }
  assert.ok(attempts.some((attempt) => attempt.retryOf));
  assert.ok(attempts.some((attempt) => attempt.loopId));
  assert.ok(attempts.some((attempt) => attempt.duplicateRetrievalIds?.length > 0));
  assert.ok(additionalRetrievalCalls.every((call) => call.kind === 'retrieval' && call.id && call.timestamp && call.outcome));
  assert.ok(Object.values(pricing).filter((value) => value === null).length >= 4);
});

test('CE-301-16 trace references resolve without double counting the original retrieval', () => {
  const data = lesson.lab.data;
  const records = [...data.attempts, ...data.additionalRetrievalCalls, ...data.attempts.flatMap((attempt) => attempt.toolCalls ?? [])];
  const ids = new Set(records.map((record) => record.id));
  for (const record of records) {
    for (const field of ['duplicateOf', 'retryOf']) {
      if (record[field]) assert.ok(ids.has(record[field]), `${record.id} has missing ${field} ${record[field]}`);
    }
    for (const id of record.duplicateRetrievalIds ?? []) assert.ok(ids.has(id), `${record.id} has missing duplicate ${id}`);
  }
  const honestData = structuredClone(data);
  const original = honestData.additionalRetrievalCalls.find((call) => call.id === 'retrieval-1');
  original.tokens = 6000;
  assert.equal(original.includedInAttemptId, 'attempt-1');
  const result = calculateTrace(honestData.attempts, honestData.additionalRetrievalCalls);
  assert.equal(result.inputTokens, 44000);
  assert.equal(result.outputTokens, 3000);
  assert.equal(result.retrievalCalls.find((call) => call.id === 'retrieval-1').inputTokens, 6000);
  assert.equal(result.retrievalCalls.find((call) => call.id === 'retrieval-1').countedInTotals, false);
});

test('CE-301-16 attempt records reconcile to the published 44,000/3,000 arithmetic', () => {
  const data = lesson.lab.data;
  assert.ok(data.attempts.every((attempt) => attempt && typeof attempt === 'object' && !Array.isArray(attempt)));
  const result = calculateTrace(data.attempts, data.additionalRetrievalCalls);
  assert.equal(result.inputTokens, 44000);
  assert.equal(result.outputTokens, 3000);
  assert.equal(result.inputTokens, data.expectedTotals.inputTokens);
  assert.equal(result.outputTokens, data.expectedTotals.outputTokens);
  assert.equal(result.cachedTokens, data.expectedTotals.cachedTokens);
  assert.equal(result.toolCalls, data.expectedTotals.toolCalls);
  assert.equal(result.totalLatencyMs, data.expectedTotals.totalLatencyMs);
});

test('included cross-reference calls retain source amounts without adding tokens, output, cache, or latency twice', () => {
  const attempt = {
    id: 'attempt-1',
    instructionTokens: 100,
    retrievalTokens: 0,
    historyTokens: 0,
    toolSchemaResultTokens: 0,
    outputTokens: 0,
    cachedTokensIncludedInInput: 0,
    toolCalls: 0,
  };
  const included = {
    id: 'retrieval-included',
    kind: 'retrieval',
    tokens: 100,
    outputTokens: 25,
    cachedTokensIncludedInInput: 20,
    includedInAttemptId: 'attempt-1',
    latencyMs: { retrieval: 50 },
  };
  const result = calculateTrace([attempt], [included]);
  assert.equal(result.inputTokens, 100);
  assert.equal(result.outputTokens, 0);
  assert.equal(result.cachedTokens, 0);
  assert.equal(result.totalLatencyMs, 0);
  assert.equal(result.retrievalCalls.length, 1);
  assert.equal(result.retrievalCalls[0].inputTokens, 100);
  assert.equal(result.retrievalCalls[0].outputTokens, 25);
  assert.equal(result.retrievalCalls[0].countedInTotals, false);
  assert.equal(result.retrievalCalls[0].includedInAttemptId, 'attempt-1');
});

test('cross-reference accounting markers work without a separate includedInAttemptId field', () => {
  const result = calculateTrace([{
    id: 'attempt-1',
    instructionTokens: 100,
    retrievalTokens: 0,
    historyTokens: 0,
    toolSchemaResultTokens: 0,
    outputTokens: 0,
    toolCalls: 0,
  }], [{
    id: 'retrieval-included',
    kind: 'retrieval',
    tokens: 100,
    accounting: 'cross-reference-only-already-counted-in-attempt-1',
  }]);
  assert.equal(result.inputTokens, 100);
  assert.equal(result.retrievalCalls[0].includedInAttemptId, 'attempt-1');
  assert.equal(result.retrievalCalls[0].countedInTotals, false);
});

test('extended cross-reference markers retain the attempt ID without treating instructions as part of it', () => {
  const data = structuredClone(lesson.lab.data);
  const original = data.additionalRetrievalCalls.find((call) => call.id === 'retrieval-1');
  delete original.includedInAttemptId;
  original.accounting = 'cross-reference-only-already-counted-in-attempt-1; exclude by marker rather than by a zero amount';
  const result = calculateTrace(data.attempts, data.additionalRetrievalCalls);
  assert.equal(result.inputTokens, 44000);
  assert.equal(result.retrievalCalls.find((call) => call.id === 'retrieval-1').includedInAttemptId, 'attempt-1');
});

test('ordinary additional and duplicate calls still add their actual token amounts', () => {
  const attempt = {
    id: 'attempt-1',
    instructionTokens: 100,
    retrievalTokens: 0,
    historyTokens: 0,
    toolSchemaResultTokens: 0,
    outputTokens: 10,
    toolCalls: 0,
  };
  const result = calculateTrace([attempt], [
    { id: 'ordinary', kind: 'retrieval', tokens: 40, outputTokens: 5 },
    { id: 'duplicate', kind: 'retrieval', tokens: 30, duplicateOf: 'ordinary', outputTokens: 2 },
  ]);
  assert.equal(result.inputTokens, 170);
  assert.equal(result.outputTokens, 17);
  assert.ok(result.retrievalCalls.every((call) => call.countedInTotals));
});

test('split tool tokens remain the attempt total when a linked call is cross-referenced', () => {
  const result = calculateTrace([{
    id: 'attempt-1',
    instructionTokens: 0,
    retrievalTokens: 0,
    historyTokens: 0,
    toolSchemaTokens: 40,
    toolResultTokens: 60,
    outputTokens: 0,
    toolCalls: 1,
  }], [{
    id: 'included-tool-result',
    kind: 'tool',
    callKind: 'contract.validate',
    tokens: 60,
    includedInAttemptId: 'attempt-1',
  }]);
  assert.equal(result.inputTokens, 100);
  assert.equal(result.toolCalls, 1);
  assert.equal(result.toolCallRecords.length, 1);
  assert.equal(result.toolCallRecords[0].countedInTotals, false);
});

test('cross-references to unknown attempts fail closed instead of silently double counting', () => {
  assert.throws(() => calculateTrace([{
    id: 'attempt-1',
    instructionTokens: 100,
    retrievalTokens: 0,
    historyTokens: 0,
    toolSchemaResultTokens: 0,
    outputTokens: 0,
    toolCalls: 0,
  }], [{
    id: 'orphaned-call',
    kind: 'retrieval',
    tokens: 100,
    includedInAttemptId: 'attempt-unknown',
  }]), /includedInAttemptId.*unknown|unknown.*includedInAttemptId|unknown attempt/i);
});

test('conflicting includedInAttemptId and accounting markers are rejected', () => {
  assert.throws(() => calculateTrace([{
    id: 'attempt-1',
    instructionTokens: 100,
    retrievalTokens: 0,
    historyTokens: 0,
    toolSchemaResultTokens: 0,
    outputTokens: 0,
    toolCalls: 0,
  }], [{
    id: 'conflicting-call',
    kind: 'retrieval',
    tokens: 100,
    includedInAttemptId: 'attempt-1',
    accounting: 'cross-reference-only-already-counted-in-attempt-2',
  }]), /conflict|mismatch|includedInAttemptId/i);
});
