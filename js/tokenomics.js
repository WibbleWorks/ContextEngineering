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
  return fields.reduce((total, field) => {
    const value = object[field];
    if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
      throw new Error(`${field} must be supplied as a non-negative integer; missing or blank is not zero.`);
    }
    return total + nonNegativeInteger(value ?? 0, field);
  }, 0);
}

function optionalNonNegativeInteger(value, label) {
  if (value === null || (typeof value === 'string' && value.trim() === '')) {
    throw new Error(`${label} must be supplied as a non-negative integer; blank is not zero.`);
  }
  return nonNegativeInteger(value ?? 0, label);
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
  if (value === undefined) return 0;
  if (value === null || (typeof value === 'string' && value.trim() === '')) {
    throw new Error('toolCalls must be supplied as a non-negative integer; blank is not zero.');
  }
  return nonNegativeInteger(value, 'toolCalls');
}

function normalizeLatency(latencyMs, label) {
  if (latencyMs === undefined) return null;
  if (!isRecord(latencyMs)) throw new Error(`${label} latencyMs must be an object.`);
  return Object.fromEntries(Object.entries(latencyMs).map(([component, value]) => [component, nonNegativeInteger(value, `${label} ${component} latency`)]));
}

function calculateAdditionalCall(call, index) {
  if (!isRecord(call)) throw new Error(`Additional call ${index} must be an object.`);
  const sourceInputTokens = call.tokens !== undefined ? call.tokens : call.inputTokens;
  if (sourceInputTokens === undefined || sourceInputTokens === null || (typeof sourceInputTokens === 'string' && sourceInputTokens.trim() === '')) {
    throw new Error(`Additional call ${call.id ?? index} tokens must be supplied as a non-negative integer; blank is not zero.`);
  }
  const inputTokens = nonNegativeInteger(sourceInputTokens, 'additional retrieval tokens');
  const outputTokens = optionalNonNegativeInteger(call.outputTokens, 'additional call outputTokens');
  const cachedTokens = optionalNonNegativeInteger(call.cachedTokensIncludedInInput, 'additional call cachedTokensIncludedInInput');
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
  if (attempt.outputTokens === undefined || attempt.outputTokens === null || (typeof attempt.outputTokens === 'string' && attempt.outputTokens.trim() === '')) {
    throw new Error('outputTokens must be supplied as a non-negative integer; missing or blank is not zero.');
  }
  const outputTokens = optionalNonNegativeInteger(attempt.outputTokens, 'outputTokens');
  const cachedTokens = optionalNonNegativeInteger(attempt.cachedTokensIncludedInInput, 'cachedTokensIncludedInInput');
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

function includedAttemptReference(call) {
  const marker = String(call.accounting ?? '').trim();
  const markerMatch = marker.match(/^cross-reference-only-already-counted-in-([^\s;]+)/i);
  const markerReference = markerMatch?.[1]?.trim() ?? null;
  if (call.includedInAttemptId !== undefined) {
    if (typeof call.includedInAttemptId !== 'string' || !call.includedInAttemptId.trim()) {
      throw new Error(`Additional call ${call.id ?? ''} includedInAttemptId must be a non-empty attempt ID.`);
    }
    const explicitReference = call.includedInAttemptId.trim();
    if (markerReference && markerReference !== explicitReference) {
      throw new Error(`Additional call ${call.id ?? ''} has conflicting includedInAttemptId ${explicitReference} and accounting marker ${markerReference}.`);
    }
    return explicitReference;
  }
  if (markerReference) return markerReference;
  if (/cross-reference-only|already[- ]counted/i.test(marker)) {
    throw new Error(`Additional call ${call.id ?? ''} has an unrecognised cross-reference accounting marker; supply includedInAttemptId.`);
  }
  return null;
}

export function calculateTrace(attempts, additionalRetrievalCalls = []) {
  if (!Array.isArray(attempts) || !Array.isArray(additionalRetrievalCalls)) throw new Error('Trace attempts and additional calls must be arrays.');
  const seenIds = new Map();
  const registerId = (id, label) => {
    if (id === undefined || id === null) return;
    const key = String(id).trim();
    if (!key) return;
    if (seenIds.has(key)) throw new Error(`Duplicate trace ID ${key}: used by ${seenIds.get(key)} and ${label}.`);
    seenIds.set(key, label);
  };
  attempts.forEach((attempt, index) => {
    if (!isRecord(attempt)) return;
    registerId(attempt.id, `attempt ${attempt.id ?? index}`);
    if (Array.isArray(attempt.toolCalls)) {
      attempt.toolCalls.forEach((call, callIndex) => {
        if (isRecord(call)) registerId(call.id, `attempt ${attempt.id ?? index} tool call ${callIndex}`);
      });
    }
  });
  additionalRetrievalCalls.forEach((call, index) => {
    if (isRecord(call)) registerId(call.id, `additional retrieval call ${call.id ?? index}`);
  });
  const totals = attempts.map(calculateAttempt);
  const attemptIds = new Set(totals.map((attempt) => attempt.id).filter(Boolean));
  const additionalCalls = additionalRetrievalCalls.map(calculateAdditionalCall).map((call) => {
    const includedInAttemptId = includedAttemptReference(call);
    if (includedInAttemptId && !attemptIds.has(includedInAttemptId)) {
      throw new Error(`Additional call ${call.id ?? ''} includedInAttemptId references unknown attempt ${includedInAttemptId}.`);
    }
    return {
      ...call,
      ...(includedInAttemptId ? { includedInAttemptId } : {}),
      countedInTotals: !includedInAttemptId,
      accountingStatus: includedInAttemptId ? 'already-counted-in-attempt' : 'additional',
    };
  });
  const countedAdditionalCalls = additionalCalls.filter((call) => call.countedInTotals);
  const includedCalls = additionalCalls.filter((call) => !call.countedInTotals);
  const attemptCalls = attempts.flatMap((attempt, index) => Array.isArray(attempt.toolCalls)
    ? attempt.toolCalls.map((call) => ({
      ...call,
      attemptId: attempt.id ?? totals[index].id,
      countedInTotals: true,
      accountingStatus: 'attempt-aggregate',
    }))
    : []);
  const latencyMs = {};
  for (const entry of [...totals, ...countedAdditionalCalls]) {
    for (const [component, value] of Object.entries(entry.latencyMs ?? {})) {
      latencyMs[component] = (latencyMs[component] ?? 0) + value;
    }
  }
  return {
    inputTokens: totals.reduce((total, attempt) => total + attempt.inputTokens, 0) + countedAdditionalCalls.reduce((total, call) => total + call.inputTokens, 0),
    outputTokens: totals.reduce((total, attempt) => total + attempt.outputTokens, 0) + countedAdditionalCalls.reduce((total, call) => total + call.outputTokens, 0),
    cachedTokens: totals.reduce((total, attempt) => total + attempt.cachedTokens, 0) + countedAdditionalCalls.reduce((total, call) => total + call.cachedTokens, 0),
    toolCalls: totals.reduce((total, attempt) => total + attempt.toolCalls, 0) + countedAdditionalCalls.filter(isExplicitToolCall).length,
    attempts: totals,
    toolCallRecords: [...attemptCalls.filter(isExplicitToolCall), ...additionalCalls.filter(isExplicitToolCall)],
    retrievalCalls: [...attemptCalls.filter(isRetrievalCall), ...additionalCalls.filter(isRetrievalCall)],
    unclassifiedCallRecords: [...attemptCalls, ...additionalCalls].filter((call) => !isExplicitToolCall(call) && !isRetrievalCall(call)),
    includedCalls,
    latencyMs,
    totalLatencyMs: calculateLatency(latencyMs),
  };
}

export function calculateLatency(components) {
  return Object.entries(components).reduce((total, [label, value]) => total + nonNegativeInteger(value, label), 0);
}

function optionalCost(value, label) {
  if (value === undefined) return 0;
  return nonNegative(value, label);
}

function requiredPopulation(value, label) {
  if (value === undefined) {
    throw new Error(`${label} must be supplied as a non-negative integer; the outcome population cannot be reconciled from missing evidence.`);
  }
  return nonNegative(value, label);
}

export function calculateUnitEconomics(input) {
  const attempts = nonNegative(input.attempts, 'attempts');
  if (!Number.isInteger(attempts) || attempts <= 0) throw new Error('attempts must be a positive integer.');
  const verifiedSuccesses = nonNegative(input.verifiedSuccesses, 'verifiedSuccesses');
  const harmfulCases = requiredPopulation(input.harmfulCases, 'harmfulCases');
  const unresolvedCases = requiredPopulation(input.unresolvedCases, 'unresolvedCases');
  if (!Number.isInteger(verifiedSuccesses) || !Number.isInteger(harmfulCases) || !Number.isInteger(unresolvedCases)) {
    throw new Error('Outcome populations must be integers.');
  }
  if (verifiedSuccesses + harmfulCases + unresolvedCases > attempts) {
    throw new Error('Outcome population exceeds attempts; check the population denominator.');
  }
  const modelCost = nonNegative(input.modelCost, 'modelCost');
  const reviewCost = optionalCost(input.reviewCost, 'reviewCost');
  const reworkCost = optionalCost(input.reworkCost, 'reworkCost');
  const oversightCost = optionalCost(input.oversightCost, 'oversightCost');
  const toolCost = optionalCost(input.toolCost, 'toolCost');
  const failureCost = optionalCost(input.failureCost, 'failureCost');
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
