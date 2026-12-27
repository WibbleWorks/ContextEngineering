const INPUT_FIELDS = ['instructionTokens', 'retrievalTokens', 'historyTokens', 'toolSchemaResultTokens'];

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

export function calculateAttempt(attempt) {
  const inputTokens = sumFields(attempt, INPUT_FIELDS);
  const outputTokens = nonNegativeInteger(attempt.outputTokens ?? 0, 'outputTokens');
  const cachedTokens = nonNegativeInteger(attempt.cachedTokensIncludedInInput ?? 0, 'cachedTokensIncludedInInput');
  if (cachedTokens > inputTokens) throw new Error('cachedTokens cannot exceed inputTokens; cached tokens must be a subset of input.');
  return {
    inputTokens,
    outputTokens,
    cachedTokens,
    toolCalls: nonNegativeInteger(attempt.toolCalls ?? 0, 'toolCalls'),
  };
}

export function calculateTrace(attempts, additionalRetrievalCalls = []) {
  if (!Array.isArray(attempts) || !Array.isArray(additionalRetrievalCalls)) throw new Error('Trace attempts and additional calls must be arrays.');
  const totals = attempts.map(calculateAttempt);
  const additionalInput = additionalRetrievalCalls.reduce((total, call) => total + nonNegativeInteger(call.tokens, 'additional retrieval tokens'), 0);
  return {
    inputTokens: totals.reduce((total, attempt) => total + attempt.inputTokens, additionalInput),
    outputTokens: totals.reduce((total, attempt) => total + attempt.outputTokens, 0),
    cachedTokens: totals.reduce((total, attempt) => total + attempt.cachedTokens, 0),
    toolCalls: totals.reduce((total, attempt) => total + attempt.toolCalls, additionalRetrievalCalls.length),
    attempts: totals,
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
  const failureCost = nonNegative(input.failureCost ?? 0, 'failureCost');
  const totalCost = modelCost + reviewCost + reworkCost + oversightCost + failureCost;
  return {
    totalCost,
    modelCostPerAttempt: modelCost / attempts,
    fullyLoadedCostPerAttempt: totalCost / attempts,
    costPerVerifiedSuccess: verifiedSuccesses === 0 ? null : totalCost / verifiedSuccesses,
    verifiedSuccesses,
    harmfulCases,
    unresolvedCases,
  };
}

export function sensitivityAnalysis(baseline, scenarios) {
  if (!Array.isArray(scenarios)) throw new Error('Scenarios must be an array.');
  return scenarios.map((scenario) => {
    const { id, ...overrides } = scenario;
    return { id, ...calculateUnitEconomics({ ...baseline, ...overrides }) };
  });
}
