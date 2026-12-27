const INPUT_FIELDS = ['instructionTokens', 'retrievalTokens', 'historyTokens'];
const ATTEMPT_METADATA_FIELDS = ['id', 'timestamp', 'outcome', 'retryOf', 'loopId', 'duplicateOf', 'duplicateRetrievalIds', 'cacheFlags'];

function nonNegative(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${label} must be a finite number.`);
  if (value < 0) throw new Error(`${label} must be non-negative.`);
  return value;
}

function nonNegativeInteger(value, label) {
  const number = nonNegative(value, label);
  if (!Number.isInteger(number)) throw new Error(`${label} must be an integer.`);
  return number;
}

function sumFields(object, fields) {
  return fields.reduce((total, field) => total + nonNegativeInteger(object[field] ?? 0, field), 0);
}

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isRetrievalCall(call) {
  const kind = String(call?.kind ?? call?.type ?? '').toLowerCase();
  const callKind = String(call?.callKind ?? '').toLowerCase();
  return ['retrieval', 'retrieval-only'].includes(kind) || ['retrieval', 'retrieval-only'].includes(callKind);
}

function isExplicitToolCall(call) {
  const kind = String(call?.kind ?? call?.type ?? '').toLowerCase();
  return kind === 'tool' && !isRetrievalCall(call);
}

function countToolCalls(value) {
  if (Array.isArray(value)) {
    if (!value.every(isRecord)) throw new Error('Tool call records must be objects.');
    return value.filter(isExplicitToolCall).length;
  }
  return nonNegativeInteger(value ?? 0, 'toolCalls');
}

function normalizeLatency(latencyMs, label) {
  if (latencyMs === undefined) return null;
  if (!isRecord(latencyMs)) throw new Error(`${label} latencyMs must be an object.`);
  return Object.fromEntries(Object.entries(latencyMs).map(([component, value]) => [component, nonNegativeInteger(value, `${label} ${component} latency`)]));
}

function calculateAdditionalCall(call, index) {
  if (!isRecord(call)) throw new Error(`Additional call ${index} must be an object.`);
  const inputTokens = nonNegativeInteger(call.tokens ?? call.inputTokens ?? 0, 'additional retrieval tokens');
  const outputTokens = nonNegativeInteger(call.outputTokens ?? 0, 'additional call outputTokens');
  const cachedTokens = nonNegativeInteger(call.cachedTokensIncludedInInput ?? 0, 'additional call cachedTokensIncludedInInput');
  if (cachedTokens > inputTokens) throw new Error('cachedTokens cannot exceed inputTokens; cached tokens must be a subset of input.');
  const latencyMs = normalizeLatency(call.latencyMs, `Additional call ${call.id ?? index}`);
  return {
    ...call,
    inputTokens,
    outputTokens,
    cachedTokens,
    ...(latencyMs ? { latencyMs, totalLatencyMs: calculateLatency(latencyMs) } : {}),
  };
}

export function calculateAttempt(attempt) {
  if (!isRecord(attempt)) throw new Error('Trace attempts must be objects.');
  const hasSchemaTokens = attempt.toolSchemaTokens !== undefined;
  const hasResultTokens = attempt.toolResultTokens !== undefined;
  if (hasSchemaTokens !== hasResultTokens) throw new Error('toolSchemaTokens and toolResultTokens must be supplied together.');
  const toolTokenFields = hasSchemaTokens ? ['toolSchemaTokens', 'toolResultTokens'] : ['toolSchemaResultTokens'];
  const inputTokens = sumFields(attempt, [...INPUT_FIELDS, ...toolTokenFields]);
  const outputTokens = nonNegativeInteger(attempt.outputTokens ?? 0, 'outputTokens');
  const cachedTokens = nonNegativeInteger(attempt.cachedTokensIncludedInInput ?? 0, 'cachedTokensIncludedInInput');
  if (cachedTokens > inputTokens) throw new Error('cachedTokens cannot exceed inputTokens; cached tokens must be a subset of input.');
  const calculated = {
    inputTokens,
    outputTokens,
    cachedTokens,
    toolCalls: countToolCalls(attempt.toolCalls),
  };
  for (const field of ['toolSchemaTokens', 'toolResultTokens']) {
    if (attempt[field] !== undefined) calculated[field] = nonNegativeInteger(attempt[field], field);
  }
  for (const field of ATTEMPT_METADATA_FIELDS) {
    if (attempt[field] !== undefined) calculated[field] = attempt[field];
  }
  if (Array.isArray(attempt.toolCalls)) {
    const calls = attempt.toolCalls.map((call) => ({ ...call }));
    calculated.toolCallRecords = calls.filter(isExplicitToolCall);
    calculated.retrievalCallRecords = calls.filter(isRetrievalCall);
    calculated.unclassifiedCallRecords = calls.filter((call) => !isExplicitToolCall(call) && !isRetrievalCall(call));
  }
  const latencyMs = normalizeLatency(attempt.latencyMs, `Attempt ${attempt.id ?? ''}`);
  if (latencyMs) {
    calculated.latencyMs = latencyMs;
    calculated.totalLatencyMs = calculateLatency(latencyMs);
  }
  return calculated;
}

export function calculateTrace(attempts, additionalRetrievalCalls = []) {
  if (!Array.isArray(attempts) || !Array.isArray(additionalRetrievalCalls)) throw new Error('Trace attempts and additional calls must be arrays.');
  const totals = attempts.map(calculateAttempt);
  const additionalCalls = additionalRetrievalCalls.map(calculateAdditionalCall);
  const attemptCalls = attempts.flatMap((attempt, index) => Array.isArray(attempt.toolCalls)
    ? attempt.toolCalls.map((call) => ({ ...call, attemptId: attempt.id ?? totals[index].id }))
    : []);
  const latencyMs = {};
  for (const entry of [...totals, ...additionalCalls]) {
    for (const [component, value] of Object.entries(entry.latencyMs ?? {})) {
      latencyMs[component] = (latencyMs[component] ?? 0) + value;
    }
  }
  return {
    inputTokens: totals.reduce((total, attempt) => total + attempt.inputTokens, 0) + additionalCalls.reduce((total, call) => total + call.inputTokens, 0),
    outputTokens: totals.reduce((total, attempt) => total + attempt.outputTokens, 0) + additionalCalls.reduce((total, call) => total + call.outputTokens, 0),
    cachedTokens: totals.reduce((total, attempt) => total + attempt.cachedTokens, 0) + additionalCalls.reduce((total, call) => total + call.cachedTokens, 0),
    toolCalls: totals.reduce((total, attempt) => total + attempt.toolCalls, 0) + additionalCalls.filter(isExplicitToolCall).length,
    attempts: totals,
    toolCallRecords: [...attemptCalls.filter(isExplicitToolCall), ...additionalCalls.filter(isExplicitToolCall)],
    retrievalCalls: [...attemptCalls.filter(isRetrievalCall), ...additionalCalls.filter(isRetrievalCall)],
    unclassifiedCallRecords: [...attemptCalls, ...additionalCalls].filter((call) => !isExplicitToolCall(call) && !isRetrievalCall(call)),
    latencyMs,
    totalLatencyMs: calculateLatency(latencyMs),
  };
}

export function calculateLatency(components) {
  return Object.entries(components).reduce((total, [label, value]) => total + nonNegativeInteger(value, label), 0);
}

export function calculateUnitEconomics(input) {
  const attempts = nonNegative(input.attempts, 'attempts');
  if (!Number.isInteger(attempts) || attempts <= 0) throw new Error('attempts must be a positive integer.');
  const verifiedSuccesses = nonNegative(input.verifiedSuccesses, 'verifiedSuccesses');
  const harmfulCases = nonNegative(input.harmfulCases ?? 0, 'harmfulCases');
  const unresolvedCases = nonNegative(input.unresolvedCases ?? 0, 'unresolvedCases');
  if (!Number.isInteger(verifiedSuccesses) || !Number.isInteger(harmfulCases) || !Number.isInteger(unresolvedCases)) {
    throw new Error('Outcome populations must be integers.');
  }
  if (verifiedSuccesses + harmfulCases + unresolvedCases > attempts) {
    throw new Error('Outcome population exceeds attempts; check the population denominator.');
  }
  const modelCost = nonNegative(input.modelCost, 'modelCost');
  const reviewCost = nonNegative(input.reviewCost ?? 0, 'reviewCost');
  const reworkCost = nonNegative(input.reworkCost ?? 0, 'reworkCost');
  const oversightCost = nonNegative(input.oversightCost ?? 0, 'oversightCost');
  const toolCost = nonNegative(input.toolCost ?? 0, 'toolCost');
  const failureCost = nonNegative(input.failureCost ?? 0, 'failureCost');
  const totalCost = modelCost + reviewCost + reworkCost + oversightCost + toolCost + failureCost;
  const unclassifiedCases = attempts - verifiedSuccesses - harmfulCases - unresolvedCases;
  return {
    totalCost,
    modelCostPerAttempt: modelCost / attempts,
    fullyLoadedCostPerAttempt: totalCost / attempts,
    costPerVerifiedSuccess: verifiedSuccesses === 0 ? null : totalCost / verifiedSuccesses,
    attempts,
    verifiedSuccesses,
    harmfulCases,
    unresolvedCases,
    unclassifiedCases,
    toolCost,
    failureCost,
  };
}

export function sensitivityAnalysis(baseline, scenarios) {
  if (!Array.isArray(scenarios)) throw new Error('Scenarios must be an array.');
  return scenarios.map((scenario) => {
    const { id, ...overrides } = scenario;
    return { id, ...calculateUnitEconomics({ ...baseline, ...overrides }) };
  });
}
