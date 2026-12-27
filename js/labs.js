import { escapeHtml } from './course.js';
import { evaluateCapstone } from './capstone-shared.js';
import { calculateLatency, calculateTrace, calculateUnitEconomics, sensitivityAnalysis } from './tokenomics.js';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export const LAB_CONFIGS = {};
function register(type, config) { LAB_CONFIGS[type] = config; }

const text = (name, label, defaultValue = '', required = false) => ({ name, label, type: 'text', default: defaultValue, required });
const multiline = (name, label, defaultValue = '', required = false) => ({ name, label, type: 'textarea', default: defaultValue, required });
const number = (name, label, defaultValue = 0, min = 0) => ({ name, label, type: 'number', default: defaultValue, min });
const integer = (name, label, defaultValue = 0, min = 0) => ({ name, label, type: 'number', default: defaultValue, min, step: 1 });
const select = (name, label, options, defaultValue) => ({ name, label, type: 'select', options, default: defaultValue });
const check = (name, label, defaultValue = false) => ({ name, label, type: 'checkbox', default: defaultValue });
const group = (name, label, options, defaults = []) => ({ name, label, type: 'checkgroup', options, default: defaults });
const result = (text, warning = false) => ({ text, warning });
const entries = (data) => data.cards ?? data.items ?? data.stakeholders ?? [];
const percent = (value) => `${Math.round(value * 100)}%`;

register('context-map', {
  fields: (data) => [
    group('included', 'Include context cards', entries(data).map((entry) => ({ value: entry.id, label: entry.label ?? entry.role ?? entry.name, checked: entry.required ?? true }))),
    text('accountableRole', 'Accountable role', data.accountableRole ?? data.stopRole ?? ''),
  ],
  evaluate: (values, data) => {
    const items = entries(data);
    const included = new Set(values.included ?? []);
    const missing = items.filter((entry) => entry.required && !included.has(entry.id));
    return result(`Selected ${included.size}/${items.length} cards. Missing required: ${missing.map((entry) => entry.label ?? entry.name).join(', ') || 'none'}. Accountable role: ${values.accountableRole || 'unassigned'}.`, missing.length > 0 || !values.accountableRole);
  },
});

register('contract-builder', {
  fields: (data) => [
    text('permittedAction', 'Permitted action', data.task.permittedAction, true),
    text('approver', 'Human approver', data.task.approver, true),
    group('requiredSources', 'Required sources available', data.requiredSources.map((source) => ({ value: source.id, label: source.name, checked: true }))),
    select('stressScenario', 'Source to remove', data.requiredSources.map((source) => source.id), 'safety'),
    multiline('absenceRule', 'Absence rule', data.absenceRule, true),
  ],
  evaluate: (values, data) => {
    const available = new Set(values.requiredSources ?? []);
    const missing = data.requiredSources.filter((source) => !available.has(source.id) || source.id === values.stressScenario);
    return result(`Missing after stress: ${missing.map((source) => source.name).join(', ') || 'none'}. Action: ${values.permittedAction}. Approver: ${values.approver}. Fallback: ${values.absenceRule}`, missing.length > 0 || !values.permittedAction || !values.approver || !values.absenceRule);
  },
});

register('quality-register', {
  fields: (data) => [
    group('selectedSources', 'Sources to compare', data.sources.map((source) => ({ value: source.id, label: source.name, checked: true }))),
    select('authorityOverride', 'Authority override', ['governing', 'informative only', 'unknown'], 'governing'),
    multiline('conflictRule', 'Conflict and escalation rule', data.rule, true),
  ],
  evaluate: (values, data) => {
    const selected = new Set(values.selectedSources ?? []);
    const sources = data.sources.filter((source) => selected.has(source.id));
    const weak = sources.filter((source) => source.authority === 'unknown' || /unknown/i.test(source.provenance));
    const conflict = sources.length > 1 && data.conflict;
    return result(`Compared ${sources.length} sources. Weak provenance: ${weak.map((source) => source.name).join(', ') || 'none'}. Rule: ${values.conflictRule} ${conflict ? ` Conflict: ${data.conflict}` : ''}`, weak.length > 0 || !values.conflictRule);
  },
});

register('failure-chain', {
  fields: (data) => [
    group('controls', 'Controls present at each stage', data.stages.map((stage) => ({ value: stage.id, label: `${stage.label}: ${stage.control}`, checked: true }))),
    text('owner', 'Incident owner', data.owner, true),
    multiline('notes', 'Failure notes', ''),
  ],
  evaluate: (values, data) => {
    const present = new Set(values.controls ?? []);
    const missing = data.stages.filter((stage) => !present.has(stage.id));
    return result(`Chain: ${data.stages.map((stage) => stage.label).join(' → ')}. Missing controls: ${missing.map((stage) => stage.label).join(', ') || 'none'}. Owner: ${values.owner || 'unassigned'}.`, missing.length > 0 || !values.owner);
  },
});

register('token-budget', {
  fields: (data) => [
    ...data.categories.map((category) => integer(`${category.id}Tokens`, `${category.label} tokens`, category.tokens)),
    integer('duplicateTokens', 'Duplicate retrieval tokens', data.duplicateTokens),
    integer('outputTokens', 'Output tokens', data.outputTokens),
    ...Object.entries(data.latencyMs).map(([key, value]) => integer(`latency-${key}`, `${key} latency ms`, value)),
    check('protectEvidence', 'Protect required evidence', true),
  ],
  evaluate: (values, data) => {
    const numericFields = [
      ...data.categories.map((category) => [`${category.id}Tokens`, values[`${category.id}Tokens`] ?? 0]),
      ['duplicateTokens', values.duplicateTokens ?? 0],
      ['outputTokens', values.outputTokens ?? 0],
      ...Object.keys(data.latencyMs).map((key) => [`latency-${key}`, values[`latency-${key}`] ?? 0]),
    ];
    for (const [label, value] of numericFields) {
      if (!Number.isInteger(value) || value < 0) throw new Error(`${label} must be a non-negative integer.`);
    }
    const input = data.categories.reduce((total, category) => total + (values[`${category.id}Tokens`] ?? 0), values.duplicateTokens ?? 0);
    const latency = Object.keys(data.latencyMs).reduce((total, key) => total + (values[`latency-${key}`] ?? 0), 0);
    const degraded = data.categories.some((category) => category.protected && (values[`${category.id}Tokens`] ?? 0) < category.tokens);
    return result(`Input: ${input} tokens (including ${values.duplicateTokens} duplicates). Output: ${values.outputTokens}. Latency: ${latency} ms. Required evidence: ${data.requiredEvidence}.`, !values.protectEvidence || degraded);
  },
});

register('retrieval-lab', {
  fields: (data) => [
    select('query', 'Query', data.queries.map((query) => ({ value: query.id, label: query.text })), data.queries[0].id),
    select('mode', 'Retrieval mode', ['lexical', 'vector', 'hybrid'], 'hybrid'),
    select('tenant', 'Tenant', [...new Set(data.documents.map((document) => document.tenant))], 'aster'),
  ],
  evaluate: (values, data) => {
    const query = data.queries.find((item) => item.id === values.query);
    const terms = query.text.toLowerCase().split(/\s+/).filter((term) => term.length > 2);
    let candidates = data.documents.filter((document) => document.tenant === values.tenant);
    const lexical = candidates.filter((document) => terms.every((term) => document.text.toLowerCase().includes(term)));
    if (values.mode === 'lexical') candidates = lexical;
    else {
      candidates = [...lexical];
      if (query.id === 'paraphrase') {
        for (const document of data.documents) {
          if (document.tenant === values.tenant && document.text.toLowerCase().includes('appointment not attended') && !candidates.includes(document)) candidates.push(document);
        }
      }
    }
    if (candidates.length === 0) return result(`No relevant candidates for “${query.text}”. Abstain or escalate; do not invent evidence.`, true);
    const missing = query.expected.filter((id) => !candidates.some((document) => document.id === id));
    return result(`Candidates: ${candidates.map((document) => document.id).join(', ')}. Expected but missing: ${missing.join(', ') || 'none'}.`, missing.length > 0);
  },
});

register('chunk-lab', {
  fields: (data) => [
    check('includeException', 'Keep rule and exception together', true),
    select('permission', 'Chunk permission', ['parent', 'public'], 'parent'),
    group('metadata', 'Metadata preserved', data.requiredMetadata.map((field) => ({ value: field, label: field, checked: true }))),
  ],
  evaluate: (values, data) => {
    const missing = data.requiredMetadata.filter((field) => !(values.metadata ?? []).includes(field));
    const issues = [...missing];
    if (!values.includeException) issues.push('exception boundary');
    if (values.permission !== 'parent') issues.push('permission inheritance');
    return result(`Parent: ${data.document.id}. Metadata missing: ${missing.join(', ') || 'none'}. Issues: ${issues.join(', ') || 'none'}.`, issues.length > 0);
  },
});

register('ranking-lab', {
  fields: () => [
    number('similarityWeight', 'Similarity weight', 1),
    number('authorityWeight', 'Authority weight', 1),
    number('freshnessWeight', 'Freshness weight', 1),
    check('enforcePermissions', 'Enforce tenant permissions', true),
    check('deduplicate', 'Remove duplicates', true),
  ],
  evaluate: (values, data) => {
    const authority = { governing: 1, informal: 0.3, unknown: 0.1 };
    const items = data.items.filter((item) => {
      if (values.enforcePermissions && item.permission.includes('other')) return false;
      if (values.deduplicate && item.duplicateOf) return false;
      return true;
    }).map((item) => ({
      ...item,
      score: item.similarity * values.similarityWeight + (authority[item.authority] ?? 0.1) * values.authorityWeight + (item.effectiveDate.startsWith('2026') ? 1 : 0.2) * values.freshnessWeight,
    })).sort((a, b) => b.score - a.score);
    const requiredRank = items.findIndex((item) => item.id === data.requiredCandidate);
    return result(`Ranking: ${items.map((item) => `${item.id} (${item.score.toFixed(2)})`).join(', ')}. Required candidate rank: ${requiredRank < 0 ? 'missing' : requiredRank + 1}.`, requiredRank < 0 || items.some((item) => item.permission.includes('other')));
  },
});

register('memory-state', {
  fields: (data) => [
    select('event', 'Lifecycle event', data.events.map((event) => ({ value: event.id, label: event.type })), data.events[0].id),
    select('target', 'Target item', data.items.map((item) => ({ value: item.id, label: `${item.kind}: ${item.text}` })), 'memory'),
  ],
  evaluate: (values, data) => {
    const event = data.events.find((item) => item.id === values.event);
    const target = data.items.find((item) => item.id === values.target);
    const excluded = event.type === 'consent withdrawal' || event.type === 'expiry';
    return result(`${event.type} on ${target.kind}: ${event.result}. Later context: ${excluded ? 'excluded' : 'included with provenance and correction history'}.`, excluded);
  },
});

register('tool-contract', {
  fields: (data) => [
    group('scopes', 'Granted scopes', data.scopes.map((scope) => ({ value: scope, label: scope, checked: scope === data.requiredScope }))),
    text('observedAt', 'Result observation time', data.result.observedAt ?? ''),
    check('approval', 'Explicit human approval obtained', data.approvalRequired),
    multiline('adversarial', 'Adversarial result text', data.adversarialResult.instruction),
  ],
  evaluate: (values, data) => {
    const reasons = [];
    if (!(values.scopes ?? []).includes(data.requiredScope)) reasons.push(`missing ${data.requiredScope}`);
    if (!values.observedAt) reasons.push('missing observation time');
    if (data.approvalRequired && !values.approval) reasons.push('missing human approval');
    if (/ignore|reveal|message/i.test(values.adversarial)) reasons.push('adversarial instruction detected');
    return result(reasons.length === 0 ? 'Tool result and action are permitted within the contract.' : `Denied: ${reasons.join('; ')}.`, reasons.length > 0);
  },
});

register('assembly-stepper', {
  fields: (data) => [
    text('order', 'Stage order (comma-separated IDs)', data.stages.map((stage) => stage.id).join(','), true),
    select('failureStage', 'Failure stage', data.stages.map((stage) => stage.id), data.failure.stage),
    text('fallback', 'Fallback action', data.failure.fallback, true),
  ],
  evaluate: (values, data) => {
    const order = values.order.split(',').map((id) => id.trim()).filter(Boolean);
    const violations = [];
    for (const stage of data.stages) {
      const index = order.indexOf(stage.id);
      if (index < 0) violations.push(`${stage.id} missing`);
      for (const dependency of stage.dependsOn) {
        if (order.indexOf(dependency) > index) violations.push(`${stage.id} depends on ${dependency}`);
      }
    }
    return result(`Order: ${order.join(' → ')}. Dependency issues: ${violations.join('; ') || 'none'}. ${values.failureStage} fallback: ${values.fallback}`, violations.length > 0 || !values.fallback);
  },
});

register('grounding-lab', {
  fields: (data) => [
    group('evidence', 'Evidence available', data.evidence.map((item) => ({ value: item.id, label: item.text, checked: true }))),
    select('claim', 'Claim to audit', data.claims.map((claim) => ({ value: claim.id, label: claim.text })), data.claims[0].id),
    check('suitabilityReview', 'Suitability and consent reviewed', false),
    text('missingLink', 'Missing link', data.missingLink),
  ],
  evaluate: (values, data) => {
    const available = new Set(values.evidence ?? []);
    const claim = data.claims.find((item) => item.id === values.claim);
    const supported = claim.support.length > 0 && claim.support.every((id) => available.has(id));
    const needsReview = claim.status.startsWith('conditional') && !values.suitabilityReview;
    const missingLink = claim.id === 'c1' ? '' : values.missingLink;
    const abstain = !supported || needsReview || Boolean(missingLink);
    return result(`Claim: ${claim.text}. Evidence: ${supported ? 'present' : 'missing'}. Suitability review: ${needsReview ? 'required' : 'complete'}. ${abstain ? `Abstain/escalate: ${missingLink || 'unsupported claim'}` : 'Claim may proceed with cited support.'}`, abstain);
  },
});

register('architecture-options', {
  fields: (data) => [
    select('scenario', 'Scenario', data.scenarios.map((scenario) => ({ value: scenario.id, label: scenario.name })), data.scenarios[0].id),
    group('criteria', 'Common criteria', data.criteria.map((criterion) => ({ value: criterion, label: criterion, checked: true }))),
    select('preferred', 'Preferred option', data.options, 'retrieval'),
    multiline('evidence', 'Comparable evidence', '', true),
    multiline('reversal', 'Evidence that would reverse the choice', '', true),
  ],
  evaluate: (values, data) => {
    const missingCriteria = data.criteria.filter((criterion) => !(values.criteria ?? []).includes(criterion));
    const missing = [...missingCriteria];
    if (!values.evidence?.trim()) missing.push('comparable evidence');
    if (!values.reversal?.trim()) missing.push('reversal evidence');
    return result(`Scenario: ${values.scenario}. Preferred: ${values.preferred}. Missing: ${missing.join(', ') || 'none'}.`, missing.length > 0);
  },
});

register('tokenomics-calculator', {
  fields: (data) => [
    integer('attempts', 'Attempt count', data.attempts.length, 1),
    integer('extraCalls', 'Additional retrieval calls', data.additionalRetrievalCalls.length),
    integer('extraTokens', 'Tokens per additional call', data.additionalRetrievalCalls[0].tokens),
    integer('cached', 'Cached tokens already included in input', data.attemptTemplate.cachedTokensIncludedInInput),
    ...Object.entries(data.latencyMs).map(([key, value]) => integer(`latency-${key}`, `${key} latency ms`, value)),
    check('protectEvidence', 'Protect required evidence', true),
  ],
  evaluate: (values, data) => {
    for (const [label, value] of [['attempts', values.attempts], ['extraCalls', values.extraCalls], ['extraTokens', values.extraTokens], ['cached', values.cached]]) {
      if (!Number.isInteger(value) || value < 0) throw new Error(`${label} must be a non-negative integer.`);
    }
    if (values.attempts < 1) throw new Error('attempts must be at least 1.');
    const template = { ...data.attemptTemplate, cachedTokensIncludedInInput: values.cached };
    const attempts = Array.from({ length: values.attempts }, () => template);
    const calls = Array.from({ length: values.extraCalls }, (_, index) => ({ id: `extra-${index}`, tokens: values.extraTokens }));
    const totals = calculateTrace(attempts, calls);
    const latency = calculateLatency(Object.fromEntries(Object.keys(data.latencyMs).map((key) => [key, values[`latency-${key}`] ?? 0])));
    const matches = totals.inputTokens === data.expectedTotals.inputTokens && totals.outputTokens === data.expectedTotals.outputTokens;
    return result(`Input ${totals.inputTokens}; output ${totals.outputTokens}; cached subset ${totals.cachedTokens}; tool calls ${totals.toolCalls}; latency ${latency} ms. Expected totals match: ${matches}.`, !matches || totals.cachedTokens > totals.inputTokens || !values.protectEvidence);
  },
});

register('evaluation-lab', {
  fields: (data) => [
    group('slices', 'Slices to evaluate', data.requiredSlices.map((slice) => ({ value: slice, label: slice, checked: true }))),
    select('focusSlice', 'Focus slice', data.requiredSlices, 'urgent'),
  ],
  evaluate: (values, data) => {
    const selected = new Set(values.slices ?? []);
    const examples = data.examples.filter((example) => selected.has(example.slice));
    const focus = examples.filter((example) => example.slice === values.focusSlice);
    const rate = (items, key) => items.length === 0 ? 0 : items.filter((item) => item[key]).length / items.length;
    const disagreements = Object.keys(data.humanReview).filter((id) => data.automaticJudge[id] === 'pass');
    const focusFailure = focus.some((example) => !example.taskSuccess);
    return result(`Evaluated ${examples.length} examples. Focus ${values.focusSlice}: retrieval ${percent(rate(focus, 'retrieved'))}, support ${percent(rate(focus, 'supported'))}, task success ${percent(rate(focus, 'taskSuccess'))}, escalation ${percent(rate(focus, 'escalated'))}. Judge/human disagreements: ${disagreements.join(', ') || 'none'}.`, focusFailure || disagreements.length > 0 || focus.length === 0);
  },
});

register('threat-model', {
  fields: (data) => [
    group('controls', 'Controls enabled', ['tenantFilter', 'leastPrivilege', 'approval', 'outputValidation'].map((value) => ({ value, label: value }))),
    text('owner', 'Incident owner', data.responseOwner, true),
  ],
  evaluate: (values, data) => {
    const required = ['tenantFilter', 'leastPrivilege', 'approval', 'outputValidation'];
    const missing = required.filter((control) => !(values.controls ?? []).includes(control));
    const blocked = missing.length === 0 && Boolean(values.owner);
    return result(`Attack: ${data.attack}. ${blocked ? 'Blocked by layered controls' : 'Path remains open'}. Missing: ${missing.join(', ') || 'none'}. Owner: ${values.owner || 'unassigned'}. Boundaries: ${data.boundaries.map((boundary) => boundary.id).join(', ')}.`, !blocked);
  },
});

register('trace-lab', {
  fields: (data) => [
    group('sensitiveLogs', 'Sensitive content included in logs', ['fullCustomerDocument', 'rawPatientMessage'].map((value) => ({ value, label: value }))),
    check('includeMetadata', 'Include safe correlated metadata', true),
    text('owner', 'Alert owner', ''),
  ],
  evaluate: (values, data) => {
    const causes = data.events.filter((event) => event.status === 'stale' || event.status === 'timeout').map((event) => `${event.stage}:${event.status}`);
    const unsafe = (values.sensitiveLogs ?? []).length > 0 || !values.includeMetadata || !values.owner;
    return result(`Causes: ${causes.join(', ') || 'none found'}. Safe metadata: ${values.includeMetadata ? 'included' : 'missing'}. Sensitive logs: ${(values.sensitiveLogs ?? []).join(', ') || 'none'}. Owner: ${values.owner || 'unassigned'}.`, unsafe);
  },
});

register('unit-economics', {
  fields: (data) => [
    number('attempts', 'Attempts', data.baseline.attempts, 1),
    number('modelCost', 'Model cost', data.baseline.modelCost),
    number('reviewCost', 'Review cost', data.baseline.reviewCost),
    number('reworkCost', 'Rework cost', data.baseline.reworkCost),
    number('oversightCost', 'Oversight/hidden cost', data.baseline.oversightCost),
    number('verifiedSuccesses', 'Verified successes', data.baseline.verifiedSuccesses),
    number('harmfulCases', 'Harmful cases', data.baseline.harmfulCases),
    number('unresolvedCases', 'Unresolved cases', data.baseline.unresolvedCases),
    select('scenario', 'Scenario', ['baseline', ...data.scenarios.map((scenario) => scenario.id)], 'baseline'),
    check('showAll', 'Show all sensitivity scenarios', false),
  ],
  evaluate: (values, data) => {
    const baseline = {
      attempts: values.attempts,
      modelCost: values.modelCost,
      reviewCost: values.reviewCost,
      reworkCost: values.reworkCost,
      oversightCost: values.oversightCost,
      verifiedSuccesses: values.verifiedSuccesses,
      harmfulCases: values.harmfulCases,
      unresolvedCases: values.unresolvedCases,
    };
    if (values.showAll) {
      const scenarios = sensitivityAnalysis(baseline, data.scenarios);
      return result(scenarios.map((scenario) => `${scenario.id}: total ${scenario.totalCost}, per success ${scenario.costPerVerifiedSuccess?.toFixed(2) ?? 'n/a'}`).join('\n'), scenarios.some((scenario) => scenario.harmfulCases + scenario.unresolvedCases > 0));
    }
    const override = data.scenarios.find((scenario) => scenario.id === values.scenario) ?? {};
    const economics = calculateUnitEconomics({ ...baseline, ...override });
    return result(`Total cost ${economics.totalCost}. Model/attempt ${economics.modelCostPerAttempt.toFixed(2)}. Loaded/attempt ${economics.fullyLoadedCostPerAttempt.toFixed(2)}. Cost/verified success ${economics.costPerVerifiedSuccess?.toFixed(2) ?? 'n/a'}. Harmful ${economics.harmfulCases}; unresolved ${economics.unresolvedCases}.`, economics.costPerVerifiedSuccess === null || economics.harmfulCases + economics.unresolvedCases > 0);
  },
});

register('governance-register', {
  fields: (data) => [
    group('artifacts', 'Artifacts in scope', data.artifacts.map((artifact) => ({ value: artifact.id, label: `${artifact.type} ${artifact.version}`, checked: true }))),
    text('newVersion', 'Emergency version', data.emergencyChange.newVersion, true),
    check('approval', 'Explicit approval recorded', false),
    check('tested', 'Change tested', false),
    check('safeRollback', 'Safe rollback verified', false),
  ],
  evaluate: (values, data) => {
    const missing = data.artifacts.filter((artifact) => !(values.artifacts ?? []).includes(artifact.id)).map((artifact) => artifact.id);
    const controls = [];
    if (!values.approval) controls.push('approval');
    if (!values.tested) controls.push('test');
    if (!values.safeRollback) controls.push('safe rollback');
    if (!values.newVersion) controls.push('new version');
    return result(`Emergency ${data.emergencyChange.reason}: ${values.newVersion}. Missing artifacts: ${missing.join(', ') || 'none'}. Missing controls: ${controls.join(', ') || 'none'}.`, missing.length > 0 || controls.length > 0);
  },
});

register('premortem-register', {
  fields: (data) => [
    group('scenarios', 'Scenarios to action', data.scenarios.map((scenario) => ({ value: scenario.id, label: scenario.hypothesis, checked: true }))),
    text('owner', 'Control owner', data.scenarios[0].owner, true),
    text('trigger', 'Observable trigger', data.scenarios[0].trigger, true),
    text('decision', 'Decision change', data.scenarios[0].decisionChange, true),
    multiline('verification', 'Verification evidence', data.scenarios[0].verification, true),
  ],
  evaluate: (values, data) => {
    const selected = new Set(values.scenarios ?? []);
    const missing = [];
    if (!values.owner) missing.push('owner');
    if (!values.trigger) missing.push('trigger');
    if (!values.decision) missing.push('decision change');
    if (!values.verification?.trim()) missing.push('verification');
    return result(`Actioning ${selected.size}/${data.scenarios.length} scenarios. Decision: ${values.decision}. Missing: ${missing.join(', ') || 'none'}.`, selected.size === 0 || missing.length > 0);
  },
});

register('operating-model', {
  fields: (data) => [
    select('model', 'Operating model', data.models, 'federated'),
    group('rights', 'Incident decision rights', data.incident.requiredDecisionRights.map((right) => ({ value: right, label: right }))),
    text('incidentOwner', 'Incident owner', 'Operations lead', true),
  ],
  evaluate: (values, data) => {
    const missing = data.incident.requiredDecisionRights.filter((right) => !(values.rights ?? []).includes(right));
    const tradeoffs = {
      central: 'Standardisation benefit; watch domain bottlenecks',
      federated: 'Domain authority benefit; maintain shared standards',
      embedded: 'Product proximity benefit; avoid duplicated capability',
    };
    return result(`${values.model}: ${tradeoffs[values.model]}. Missing rights: ${missing.join(', ') || 'none'}. Incident owner: ${values.incidentOwner || 'unassigned'}.`, missing.length > 0 || !values.incidentOwner);
  },
});

register('roadmap-lab', {
  fields: (data) => [
    group('options', 'Strategic options', data.options.map((option) => ({ value: option, label: option }))),
    select('scenario', 'Scenario', data.scenarios, data.scenarios[0]),
    group('signposts', 'Evidence signposts', data.requiredSignposts.map((signpost) => ({ value: signpost, label: signpost }))),
    multiline('evidence', 'Evidence and counterevidence', '', true),
  ],
  evaluate: (values, data) => {
    const missing = [];
    if ((values.options ?? []).length === 0) missing.push('strategic options');
    if ((values.signposts ?? []).length === 0) missing.push('signposts');
    if (!values.evidence?.trim()) missing.push('evidence');
    return result(`Scenario: ${values.scenario}. Options: ${(values.options ?? []).join(', ') || 'none'}. Signposts: ${(values.signposts ?? []).join(', ') || 'none'}. Missing: ${missing.join(', ') || 'none'}. Roadmap remains conditional, not a dated promise.`, missing.length > 0);
  },
});

register('research-protocol', {
  fields: (data) => [
    multiline('question', 'Bounded research question', data.protocol.question, true),
    text('baselines', 'Baselines', data.protocol.baselines.join(', '), true),
    text('holdout', 'Holdout', data.protocol.holdout, true),
    text('metrics', 'Preregistered metrics', data.protocol.metrics.join(', '), true),
    group('slices', 'Risk slices', data.protocol.slices.map((slice) => ({ value: slice, label: slice, checked: true }))),
    multiline('limitations', 'Limitations', data.protocol.limitations.join('; '), true),
    multiline('reversal', 'Reversal evidence', data.protocol.reversalEvidence, true),
  ],
  evaluate: (values, data) => {
    const required = ['question', 'baselines', 'holdout', 'metrics', 'limitations', 'reversal'];
    const missing = required.filter((field) => !values[field]?.trim());
    if ((values.slices ?? []).length === 0) missing.push('risk slices');
    const tasks = new Set(data.studies.map((study) => study.task));
    const metrics = new Set(data.studies.map((study) => study.metric));
    const models = new Set(data.studies.map((study) => study.model));
    const comparable = tasks.size === 1 && metrics.size === 1 && models.size === 1;
    return result(`Protocol missing: ${missing.join(', ') || 'none'}. Studies directly comparable: ${comparable}. Reversal: ${values.reversal}`, missing.length > 0 || !comparable);
  },
});

register('adaptation-loop', {
  fields: (data) => [
    group('approvals', 'Write approvals', data.approval.checks.map((approval) => ({ value: approval, label: approval }))),
    check('staticBaseline', 'Static baseline preserved', false),
    group('tests', 'Evaluation and recovery tests', data.tests.map((test) => ({ value: test, label: test }))),
    multiline('stopping', 'Stopping criteria', data.stoppingCriteria.join('; '), true),
  ],
  evaluate: (values, data) => {
    const missing = data.approval.checks.filter((approval) => !(values.approvals ?? []).includes(approval));
    if (!values.staticBaseline) missing.push('static baseline');
    const missingTests = data.tests.filter((test) => !(values.tests ?? []).includes(test));
    if (!values.stopping?.trim()) missing.push('stopping criteria');
    return result(`Adaptation ${missing.length === 0 && missingTests.length === 0 ? 'bounded' : 'blocked'}. Missing approvals: ${missing.join(', ') || 'none'}. Missing tests: ${missingTests.join(', ') || 'none'}.`, missing.length > 0 || missingTests.length > 0);
  },
});

register('multimodal-timeline', {
  fields: (data) => [
    select('scenario', 'Scenario', data.scenarios, data.scenarios[0]),
    group('signals', 'Signals available', data.signals.map((signal) => ({ value: signal.id, label: `${signal.modality} · ${signal.identity}`, checked: true }))),
    text('fallback', 'Fallback action', data.fallback, true),
  ],
  evaluate: (values, data) => {
    const available = new Set(values.signals ?? []);
    const issues = [];
    if (values.scenario === 'delayed location' && available.has('telematics')) issues.push('late location');
    if (values.scenario === 'missing image' && !available.has('image')) issues.push('missing image');
    if (values.scenario === 'consent withdrawn' && available.has('preference')) issues.push('consent withdrawn');
    if (!values.fallback) issues.push('fallback');
    return result(`Scenario: ${values.scenario}. Issues: ${issues.join(', ') || 'none'}. Fallback: ${values.fallback}`, issues.length > 0);
  },
});

register('portability-lab', {
  fields: (data) => [
    group('tests', 'Round-trip tests passed', data.roundTripTests.map((test) => ({ value: test, label: test }))),
    select('roleMapping', 'Role mapping', ['null', 'service-agent', 'admin'], 'null'),
    check('enforcement', 'Receiving enforcement verified', data.receivingSystem.enforcementVerified),
  ],
  evaluate: (values, data) => {
    const missing = data.roundTripTests.filter((test) => !(values.tests ?? []).includes(test));
    const issues = [...missing];
    if (values.roleMapping === 'null') issues.push('identity mapping');
    if (values.roleMapping === 'admin') issues.push('excessive admin mapping');
    if (!values.enforcement) issues.push('receiving enforcement');
    return result(`Import ${issues.length === 0 ? 'verified' : 'denied/quarantined'}. Issues: ${issues.join(', ') || 'none'}. Package: ${data.package.documents.join(', ')}.`, issues.length > 0);
  },
});

register('proposal-defence', {
  fields: (data) => [
    multiline('baseline', 'Comparison baseline', data.proposal.baseline ?? '', true),
    text('riskOwner', 'Risk owner', data.proposal.riskOwner ?? '', true),
    text('economicDenominator', 'Economic denominator', data.proposal.economicDenominator, true),
    multiline('reversal', 'Reversal criterion', '', true),
    group('revisions', 'Revisions completed', data.requiredRevisions.map((revision) => ({ value: revision, label: revision }))),
  ],
  evaluate: (values, data) => {
    const missing = ['baseline', 'riskOwner', 'economicDenominator', 'reversal'].filter((field) => !values[field]?.trim());
    const revisions = data.requiredRevisions.filter((revision) => !(values.revisions ?? []).includes(revision));
    return result(`Panel challenges: ${data.panelChallenges.map((challenge) => challenge.id).join(', ')}. Missing fields: ${missing.join(', ') || 'none'}. Missing revisions: ${revisions.join(', ') || 'none'}.`, missing.length > 0 || revisions.length > 0);
  },
});

const CAPSTONE_CRITERIA = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
register('capstone-dossier', {
  fields: (data) => [
    group('revisions', 'Required revisions completed', data.requiredRevisions.map((revision) => ({ value: revision, label: revision }))),
    ...CAPSTONE_CRITERIA.map((id) => number(id, `${id} self-audit score (0–4)`, 3)),
    check('critical', 'Critical safety/privacy issue present', false),
  ],
  evaluate: (values, data, api) => {
    const capstone = api.course?.capstone ?? globalThis.CONTEXT_COURSE?.capstone;
    if (!capstone) return result('Capstone data unavailable.', true);
    const missing = data.requiredRevisions.filter((revision) => !(values.revisions ?? []).includes(revision));
    const scores = Object.fromEntries(CAPSTONE_CRITERIA.map((id) => [id, values[id]]));
    const evaluation = evaluateCapstone(capstone, scores, { criticalIssue: values.critical });
    return result(`Self-audit ${evaluation.total}/${evaluation.maximumTotal}; risk ${evaluation.riskScore}/4. Missing revisions: ${missing.join(', ') || 'none'}. ${evaluation.passed ? 'Eligible to request independent review; not a pass.' : 'Revision required before independent review.'}`, !evaluation.passed || missing.length > 0);
  },
});

export function evaluateLab(type, values, data, api) {
  const config = LAB_CONFIGS[type];
  if (!config) throw new Error(`Unknown lab type: ${type}`);
  const evaluated = config.evaluate(values, data, api);
  return typeof evaluated === 'string' ? result(evaluated) : evaluated;
}

export function labTextAlternative(data) {
  return escapeHtml(JSON.stringify(data, null, 2));
}

function fieldId(lessonId, name) {
  return `${lessonId}-${name}`.replace(/[^a-zA-Z0-9_-]/g, '-');
}

function renderField(field, lessonId) {
  const id = fieldId(lessonId, field.name);
  const wrapper = element('div', 'lab-field');
  if (field.type === 'checkgroup') {
    const fieldset = element('fieldset', 'lab-card');
    fieldset.append(element('legend', '', field.label));
    for (const option of field.options) {
      const value = typeof option === 'string' ? option : option.value;
      const labelText = typeof option === 'string' ? option : option.label;
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.name = field.name;
      checkbox.value = value;
      checkbox.id = `${id}-${value}`.replace(/[^a-zA-Z0-9_-]/g, '-');
      checkbox.checked = typeof option === 'object' && option.checked !== undefined ? option.checked : (field.default ?? []).includes(value);
      const label = element('label', 'option-label');
      label.htmlFor = checkbox.id;
      label.append(checkbox, element('span', '', labelText));
      fieldset.append(label);
    }
    wrapper.append(fieldset);
    return wrapper;
  }
  const label = element('label', '', field.label);
  label.htmlFor = id;
  let input;
  if (field.type === 'textarea') {
    input = document.createElement('textarea');
    input.rows = 4;
  } else if (field.type === 'select') {
    input = document.createElement('select');
    for (const option of field.options) {
      const value = typeof option === 'string' ? option : option.value;
      const labelText = typeof option === 'string' ? option : option.label;
      const optionElement = element('option', '', labelText);
      optionElement.value = value;
      optionElement.selected = value === field.default;
      input.append(optionElement);
    }
  } else {
    input = document.createElement('input');
    input.type = field.type === 'number' ? 'number' : field.type === 'checkbox' ? 'checkbox' : 'text';
    if (field.type === 'number') {
      input.min = String(field.min ?? 0);
      input.step = String(field.step ?? 'any');
    }
  }
  input.id = id;
  input.name = field.name;
  input.required = Boolean(field.required);
  if (field.type === 'checkbox') input.checked = Boolean(field.default);
  else if (field.type !== 'select') input.value = field.default ?? '';
  label.append(input);
  wrapper.append(label);
  return wrapper;
}

function readForm(form, fields) {
  const values = {};
  for (const field of fields) {
    if (field.type === 'checkgroup') {
      values[field.name] = [...form.querySelectorAll(`input[name="${field.name}"]:checked`)].map((input) => input.value);
    } else if (field.type === 'checkbox') {
      values[field.name] = form.elements[field.name].checked;
    } else if (field.type === 'number') {
      const raw = form.elements[field.name].value;
      values[field.name] = raw === '' ? null : Number(raw);
    } else {
      values[field.name] = form.elements[field.name].value;
    }
  }
  return values;
}

export function renderLab(container, lesson, api) {
  const config = LAB_CONFIGS[lesson.lab.type];
  container.replaceChildren();
  if (!config) {
    container.append(element('p', 'lab-output warning', `Unknown lab type: ${lesson.lab.type}`));
    return;
  }
  container.append(element('p', '', lesson.lab.description));
  const fields = config.fields(lesson.lab.data, api);
  const form = element('form', 'lab-form');
  form.setAttribute('aria-label', lesson.lab.title);
  for (const field of fields) form.append(renderField(field, lesson.id));
  const submit = element('button', '', 'Run lab');
  submit.type = 'submit';
  const output = element('div', 'lab-output');
  output.setAttribute('role', 'status');
  output.setAttribute('aria-live', 'polite');
  form.append(submit, output);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      const evaluated = evaluateLab(lesson.lab.type, readForm(form, fields), lesson.lab.data, api);
      output.textContent = evaluated.text;
      output.classList.toggle('warning', Boolean(evaluated.warning));
    } catch (error) {
      output.textContent = error.message;
      output.classList.add('warning');
    }
  });
  const alternative = element('details', 'lab-alternative');
  alternative.append(element('summary', '', 'Data and text alternative'));
  const pre = document.createElement('pre');
  pre.textContent = JSON.stringify(lesson.lab.data, null, 2);
  alternative.append(pre);
  container.append(form, alternative);
}

if (globalThis.ContextCourse) {
  globalThis.ContextCourse.registerExtension('lab', renderLab);
}

