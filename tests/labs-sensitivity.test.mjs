import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { LAB_CONFIGS, evaluateLab } from '../js/labs.js';

const root = resolve(import.meta.dirname, '..');
const loadLesson = (path) => JSON.parse(readFileSync(resolve(root, path), 'utf8'));
const lesson16 = () => loadLesson('lessons/301/CE-301-16.json').lab.data;
const lesson20 = () => loadLesson('lessons/401/CE-401-20.json').lab.data;

function tokenValues(data, variant = '') {
  return {
    attemptIds: data.attempts.map((attempt) => attempt.id),
    retrievalCallIds: data.additionalRetrievalCalls.map((call) => call.id),
    protectEvidence: true,
    sensitivityVariant: variant,
  };
}

function unitValues(data, overrides = {}) {
  return {
    ...data.baseline,
    scenario: 'baseline',
    showAll: false,
    team: 'Meridian operations',
    qualityGuardrails: [...(data.optimisationGuardrails ?? [])],
    ...overrides,
  };
}

function withSensitivity(data) {
  const fitted = structuredClone(data);
  const demand = fitted.scenarios.find((scenario) => scenario.id === 'demand-shock');
  fitted.sensitivity = {
    retrievalSize: {
      baseline: { retrievalTokensPerAttempt: 6000, otherInputTokensPerAttempt: 6000 },
      inputs: { ...fitted.baseline, modelCost: 150, retrievalTokensPerAttempt: 12000, otherInputTokensPerAttempt: 6000 },
      expected: { inputTokensPerAttempt: 18000, totalCost: 210, fullyLoadedCostPerAttempt: 2.1, costPerVerifiedSuccess: 2.625, unclassifiedCases: 0 },
      formula: '100 × 18,000 / 12,000 = 150',
    },
    retries: {
      baseline: { initialAttempts: 100 },
      inputs: { ...fitted.baseline, attempts: 120, modelCost: 120, unresolvedCases: 38, initialAttempts: 100, retryRate: 0.2, retryAttempts: 20 },
      expected: { retryAttempts: 20, attempts: 120, totalCost: 180, fullyLoadedCostPerAttempt: 1.5, costPerVerifiedSuccess: 2.25, unclassifiedCases: 0 },
      formula: '100 × 0.2 = 20; 80 + 2 + 38 + 0 = 120',
    },
    extensions: [
      {
        type: 'demand-shock',
        coreScenarioId: 'demand-shock',
        inputs: { ...fitted.baseline, ...demand },
        expected: { totalCost: 445, fullyLoadedCostPerAttempt: 2.225, costPerVerifiedSuccess: 445 / 140, unclassifiedCases: 40 },
        formula: '200 attempts; 140 + 2 + 18 + 40 = 200',
      },
      {
        type: 'regulation-driven-review-increase',
        inputs: { ...fitted.baseline, reviewCost: 60 },
        expected: { totalCost: 190, fullyLoadedCostPerAttempt: 1.9, costPerVerifiedSuccess: 2.375, unclassifiedCases: 0 },
        formula: '100 + 60 + 20 + 10 + 0 + 0 = 190',
      },
    ],
  };
  return fitted;
}

test('CE-301-16 exposes and evaluates the smaller-retrieval variant from actual records', () => {
  const data = lesson16();
  const fields = LAB_CONFIGS['tokenomics-calculator'].fields(data);
  const variantField = fields.find((field) => field.name === 'sensitivityVariant');
  assert.ok(variantField.options.some((option) => (option.value ?? option) === 'smaller-retrieval'));

  const result = evaluateLab('tokenomics-calculator', tokenValues(data, 'smaller-retrieval'), data, {});
  assert.equal(result.variant.arithmeticMatches, true);
  assert.equal(result.variant.inputTokens, 40000);
  assert.equal(result.variant.outputTokens, 3000);
  assert.equal(result.variant.cachedTokens, 3000);
  assert.equal(result.variant.toolCalls, 6);
  assert.equal(result.variant.totalLatencyMs, 20700);
  assert.equal(result.variant.relevantContextTokens, 27000);
  assert.equal(result.variant.relevantContextRatio, 0.675);
  assert.match(result.text, /Input 40000/);
  assert.match(result.text, /27000\/40000=67\.50%/);
  assert.match(result.text, /latency 20700/);
  assert.match(result.text, /attempt-3/);
  assert.match(result.text, /retrieval-3/);
  assert.match(result.text, /less context is not better|required evidence is lost/i);
  assert.match(result.text, /not attention|not .*task quality|does not prove/i);
  assert.equal(result.variant.costAvailable, false);
  assert.equal(result.warning, true);
  assert.match(result.text, /cost unavailable|pricing.*missing|missing.*pricing/i);
});

test('CE-301-16 evaluates one-fewer-retry without fabricating attempts or calls', () => {
  const data = lesson16();
  const result = evaluateLab('tokenomics-calculator', tokenValues(data, 'one-fewer-retry'), data, {});
  assert.equal(result.variant.arithmeticMatches, true);
  assert.equal(result.variant.inputTokens, 28000);
  assert.equal(result.variant.outputTokens, 2000);
  assert.equal(result.variant.cachedTokens, 2000);
  assert.equal(result.variant.toolCalls, 4);
  assert.equal(result.variant.totalLatencyMs, 13500);
  assert.equal(result.variant.relevantContextTokens, 18000);
  assert.ok(Math.abs(result.variant.relevantContextRatio - 18000 / 28000) < 1e-12);
  assert.match(result.text, /Input 28000/);
  assert.match(result.text, /18000\/28000=64\.29%/);
  assert.match(result.text, /latency 13500/);
  assert.match(result.text, /attempt-2/);
  assert.match(result.text, /retrieval-2/);
  assert.doesNotMatch(result.text, /attempt-3|retrieval-3/);
});

test('CE-301-16 rejects incorrect variant expectations and insufficient actual records', async (t) => {
  const data = lesson16();
  await t.test('wrong expected input', () => {
    const changed = structuredClone(data);
    changed.sensitivityExtension.variants.find((variant) => variant.id === 'smaller-retrieval').expectedInputTokens = 39999;
    const result = evaluateLab('tokenomics-calculator', tokenValues(changed, 'smaller-retrieval'), changed, {});
    assert.equal(result.variant.arithmeticMatches, false);
    assert.equal(result.warning, true);
    assert.match(result.text, /39999|expected.*40000|40000.*expected/i);
  });
  await t.test('variant demands more attempts than the trace contains', () => {
    const changed = structuredClone(data);
    changed.sensitivityExtension.variants.find((variant) => variant.id === 'one-fewer-retry').attempts = 4;
    const result = evaluateLab('tokenomics-calculator', tokenValues(changed, 'one-fewer-retry'), changed, {});
    assert.equal(result.warning, true);
    assert.match(result.text, /insufficient|not enough|only 3|actual attempts/i);
  });
  await t.test('unknown variant fails closed', () => {
    const result = evaluateLab('tokenomics-calculator', tokenValues(data, 'invented-variant'), data, {});
    assert.equal(result.warning, true);
    assert.match(result.text, /unknown.*invented-variant|invented-variant.*unknown/i);
  });
});

test('CE-301-16 reconciles relevant context and consumes the budget recommendation', () => {
  const data = lesson16();
  const valid = evaluateLab('tokenomics-calculator', tokenValues(data), data, {});
  assert.equal(valid.warning, false);
  assert.match(valid.text, /27000\/44000=61\.36%/);
  assert.match(valid.text, /not attention|not .*task quality|does not prove/i);
  assert.match(valid.text, /Deduplicate retrieval and cap the loop at three total attempts/);
  assert.match(valid.text, /Current authorised carrier contract/);
  assert.match(valid.text, /Current route safety constraint/);

  const changed = structuredClone(data);
  changed.relevantContextMeasure.totalRelevantTokens = 26000;
  const invalid = evaluateLab('tokenomics-calculator', tokenValues(changed), changed, {});
  assert.equal(invalid.warning, true);
  assert.match(invalid.text, /relevant.*26000|26000.*relevant|relevant.*mismatch/i);
});

test('CE-401-20 evaluates retrieval-size sensitivity with exact token and cost arithmetic', () => {
  const data = withSensitivity(lesson20());
  const result = evaluateLab('unit-economics', unitValues(data, { scenario: 'sensitivity:retrievalSize' }), data, {});
  assert.equal(result.contractValid, true);
  assert.equal(result.warning, true);
  assert.match(result.text, /retrievalSize/);
  assert.match(result.text, /inputTokensPerAttempt[ =:]+18000/);
  assert.match(result.text, /modelCost[ =:]+150/);
  assert.match(result.text, /Total cost 210/);
  assert.match(result.text, /2\.10/);
  assert.match(result.text, /2\.625/);
  assert.match(result.text, /Unclassified 0/);
});

test('CE-401-20 evaluates retry sensitivity and outcome reconciliation exactly', () => {
  const data = withSensitivity(lesson20());
  const result = evaluateLab('unit-economics', unitValues(data, { scenario: 'sensitivity:retries' }), data, {});
  assert.equal(result.contractValid, true);
  assert.equal(result.warning, true);
  assert.match(result.text, /retries/);
  assert.match(result.text, /retryAttempts[ =:]+20/);
  assert.match(result.text, /attempts[ =:]+120/);
  assert.match(result.text, /Total cost 180/);
  assert.match(result.text, /1\.50/);
  assert.match(result.text, /2\.25/);
  assert.match(result.text, /80\+2\+38\+0=120/);
});

test('CE-401-20 evaluates demand and regulation-driven review extensions', async (t) => {
  const data = withSensitivity(lesson20());
  await t.test('demand shock remains linked to its core scenario', () => {
    const result = evaluateLab('unit-economics', unitValues(data, { scenario: 'sensitivity:extension:demand-shock' }), data, {});
    assert.equal(result.contractValid, true);
    assert.equal(result.warning, true);
    assert.match(result.text, /demand-shock/);
    assert.match(result.text, /Total cost 445/);
    assert.match(result.text, /2\.225/);
    assert.match(result.text, /3\.178571/);
    assert.match(result.text, /Unclassified 40/);
  });
  await t.test('regulation-driven review increase uses the actual 60 review cost', () => {
    const result = evaluateLab('unit-economics', unitValues(data, { scenario: 'sensitivity:extension:regulation-driven-review-increase' }), data, {});
    assert.equal(result.contractValid, true);
    assert.equal(result.warning, true);
    assert.match(result.text, /regulation-driven-review-increase/);
    assert.match(result.text, /reviewCost[ =:]+60/);
    assert.match(result.text, /Total cost 190/);
    assert.match(result.text, /1\.90/);
    assert.match(result.text, /2\.375/);
  });
});

test('CE-401-20 showAll includes core and sensitivity variants rather than ignoring them', () => {
  const data = withSensitivity(lesson20());
  const result = evaluateLab('unit-economics', unitValues(data, { showAll: true }), data, {});
  assert.equal(result.contractValid, true);
  assert.equal(result.warning, true);
  for (const id of ['acceptance-drop', 'price-drop', 'demand-shock', 'retrievalSize', 'retries', 'regulation-driven-review-increase']) {
    assert.match(result.text, new RegExp(id, 'i'));
  }
  assert.match(result.text, /Total cost 245/);
  assert.match(result.text, /Total cost 210/);
  assert.match(result.text, /Total cost 180/);
  assert.match(result.text, /Total cost 445/);
  assert.match(result.text, /Total cost 190/);
});

test('CE-401-20 evaluates the curriculum worker actual sensitivity JSON', () => {
  const data = lesson20();
  assert.ok(data.sensitivity?.retrievalSize && data.sensitivity?.retries && data.sensitivity?.extensions);
  const result = evaluateLab('unit-economics', unitValues(data, { showAll: true }), data, {});
  assert.equal(result.contractValid, true);
  assert.match(result.text, /Total cost 210/);
  assert.match(result.text, /Total cost 180/);
  assert.match(result.text, /Total cost 445/);
  assert.match(result.text, /Total cost 190/);
  assert.match(result.text, /2\.25/);
});

test('CE-401-20 rejects incorrect sensitivity arithmetic and disconnected records', async (t) => {
  await t.test('retrieval model cost does not follow the declared scaling', () => {
    const data = withSensitivity(lesson20());
    data.sensitivity.retrievalSize.inputs.modelCost = 100;
    const result = evaluateLab('unit-economics', unitValues(data, { scenario: 'sensitivity:retrievalSize' }), data, {});
    assert.equal(result.warning, true);
    assert.match(result.text, /modelCost.*150|150.*modelCost|scaling/i);
  });
  await t.test('retry count contradicts initial attempts and retry rate', () => {
    const data = withSensitivity(lesson20());
    data.sensitivity.retries.inputs.retryAttempts = 10;
    const result = evaluateLab('unit-economics', unitValues(data, { scenario: 'sensitivity:retries' }), data, {});
    assert.equal(result.warning, true);
    assert.match(result.text, /retryAttempts.*20|20.*retryAttempts|retry.*mismatch/i);
  });
  await t.test('retry model cost contradicts the baseline per-attempt rate', () => {
    const data = withSensitivity(lesson20());
    data.sensitivity.retries.baseline.modelCostPerAttempt = 1;
    data.sensitivity.retries.inputs.modelCost = 100;
    const result = evaluateLab('unit-economics', unitValues(data, { scenario: 'sensitivity:retries' }), data, {});
    assert.equal(result.warning, true);
    assert.match(result.text, /modelCost scaling expected 120/i);
  });
  await t.test('regulation record does not actually increase review cost', () => {
    const data = withSensitivity(lesson20());
    data.sensitivity.extensions.find((item) => item.type === 'regulation-driven-review-increase').inputs.reviewCost = 30;
    const result = evaluateLab('unit-economics', unitValues(data, { scenario: 'sensitivity:extension:regulation-driven-review-increase' }), data, {});
    assert.equal(result.warning, true);
    assert.match(result.text, /regulation.*review|review.*increase/i);
  });
  await t.test('expected total is reconciled rather than ignored', () => {
    const data = withSensitivity(lesson20());
    data.sensitivity.retrievalSize.expected.totalCost = 209;
    const result = evaluateLab('unit-economics', unitValues(data, { scenario: 'sensitivity:retrievalSize' }), data, {});
    assert.equal(result.warning, true);
    assert.match(result.text, /209|expected.*210|210.*expected/i);
  });
});

test('CE-401-20 consumes trace, showback, and investment roadmap contracts', async (t) => {
  await t.test('trace attempt mismatch is visible', () => {
    const data = withSensitivity(lesson20());
    data.trace.attemptCount = 99;
    const result = evaluateLab('unit-economics', unitValues(data), data, {});
    assert.equal(result.warning, true);
    assert.match(result.text, /trace.*99|99.*trace|trace.*mismatch/i);
  });
  await t.test('showback requires learner team and every quality guardrail', () => {
    const data = withSensitivity(lesson20());
    const result = evaluateLab('unit-economics', unitValues(data, { team: '', qualityGuardrails: ['freshness'] }), data, {});
    assert.equal(result.warning, true);
    assert.match(result.text, /team/i);
    assert.match(result.text, /qualityGuardrail|guardrail/i);
    assert.match(result.text, /tenantScope|taskQuality|failureBehavior|reviewBurden/);
  });
  await t.test('roadmap entries require scenario links, options, action, trigger, and guardrail', () => {
    const data = withSensitivity(lesson20());
    delete data.investmentRoadmap[0].trigger;
    const result = evaluateLab('unit-economics', unitValues(data), data, {});
    assert.equal(result.warning, true);
    assert.match(result.text, /roadmap.*trigger|trigger.*roadmap|acceptance-drop.*trigger/i);
  });
  await t.test('missing sensitivity shape fails closed with an exact data requirement', () => {
    const data = lesson20();
    delete data.sensitivity;
    const result = evaluateLab('unit-economics', unitValues(data, { showAll: true }), data, {});
    assert.equal(result.warning, true);
    assert.match(result.text, /sensitivity.*missing|missing.*sensitivity/i);
    assert.match(result.text, /retrievalSize|retries|extensions/);
  });
});
