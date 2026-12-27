import { escapeHtml } from './course.js';
import { evaluateCapstone } from './capstone-shared.js';
import { calculateTrace, calculateUnitEconomics, sensitivityAnalysis } from './tokenomics.js';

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
const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object ?? {}, key);

register('context-map', {
  fields: (data) => {
    const items = entries(data);
    const categoryItems = items.filter((entry) => entry.category);
    const categoryOptions = ['unclassified', 'non-context', ...new Set(categoryItems.map((entry) => entry.category))];
    return [
      group('included', 'Include context cards', items.map((entry) => ({ value: entry.id, label: entry.label ?? entry.role ?? entry.name, checked: entry.context !== false && (entry.required ?? true) }))),
      text('accountableRole', 'Accountable role', data.accountableRole ?? data.stopRole ?? ''),
      ...categoryItems.map((entry) => select(`${entry.id}.category`, `${entry.label ?? entry.name} · category`, categoryOptions, 'unclassified')),
    ];
  },
  evaluate: (values, data) => {
    const items = entries(data);
    const included = new Set(values.included ?? []);
    const known = new Set(items.map((entry) => entry.id));
    const contextItems = items.filter((entry) => entry.context !== false);
    const unknown = [...included].filter((id) => !known.has(id));
    const nonContext = items.filter((entry) => entry.context === false && included.has(entry.id));
    const missing = items.filter((entry) => entry.required && !included.has(entry.id));
    const absent = items.filter((entry) => entry.required && entry.present === false);
    const expectedRole = data.accountableRole ?? data.stopRole ?? '';
    const accountableRole = String(values.accountableRole ?? '').trim();
    const roleMismatch = Boolean(expectedRole) && accountableRole.toLowerCase() !== expectedRole.toLowerCase();
    const issues = [];
    if (unknown.length > 0) issues.push(`Unknown IDs: ${unknown.join(', ')}`);
    if (nonContext.length > 0) issues.push(`Non-context/context:false IDs: ${nonContext.map((entry) => `${entry.id} (${entry.label ?? entry.role ?? entry.name})`).join(', ')}`);
    if (missing.length > 0) issues.push(`Missing required selection: ${missing.map((entry) => entry.id).join(', ')}`);
    if (absent.length > 0) issues.push(`Required but absent: ${absent.map((entry) => `${entry.id} (${entry.label ?? entry.name})`).join(', ')}`);
    if (!accountableRole) issues.push('Accountable role unassigned');
    if (roleMismatch) issues.push(`Accountable role guided/expected: ${expectedRole}`);
    const categoryItems = items.filter((entry) => entry.category);
    const categoryMode = categoryItems.some((entry) => hasOwn(values, `${entry.id}.category`) || hasOwn(values.categories?.[entry.id], 'category'));
    if (categoryMode) {
      for (const entry of categoryItems) {
        const actual = hasOwn(values, `${entry.id}.category`) ? values[`${entry.id}.category`] : values.categories?.[entry.id]?.category ?? 'unclassified';
        const expected = entry.context === false ? 'non-context' : entry.category;
        if (actual !== expected) issues.push(`Category ${entry.id} expected ${expected}, got ${actual}`);
      }
    }
    const selectedContext = contextItems.filter((entry) => included.has(entry.id)).length;
    const categoryReport = categoryMode ? ` Category sorting: ${issues.some((issue) => issue.startsWith('Category ')) ? 'incomplete' : 'complete'}.` : '';
    return result(`Selected ${selectedContext}/${contextItems.length} context cards. ${issues.join('. ') || 'No context-map issues'}.${categoryReport} Accountable role: ${accountableRole || 'unassigned'}${expectedRole ? `; guided/expected: ${expectedRole}` : ''}.`, issues.length > 0);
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
    ...data.sources.flatMap((source) => ['relevance', 'authority', 'freshness', 'provenance'].map((dimension) => select(`${source.id}.${dimension}`, `${source.name} · independent ${dimension}`, ['unrated', 'low', 'medium', 'high'], 'unrated'))),
  ],
  evaluate: (values, data) => {
    const selected = new Set(values.selectedSources ?? []);
    const sources = data.sources.filter((source) => selected.has(source.id));
    const dimensions = ['relevance', 'authority', 'freshness', 'provenance'];
    const ratingMode = sources.some((source) => dimensions.some((dimension) => hasOwn(values, `${source.id}.${dimension}`) || hasOwn(values.ratings?.[source.id], dimension)));
    const ratingFor = (source, dimension) => hasOwn(values, `${source.id}.${dimension}`) ? values[`${source.id}.${dimension}`] : values.ratings?.[source.id]?.[dimension] ?? 'unrated';
    const timestamps = data.sources.map((source) => Date.parse(source.freshness)).filter(Number.isFinite);
    const referenceTime = timestamps.length > 0 ? Math.max(...timestamps) : Date.parse(data.decisionTime ?? '');
    const expectedRating = (source, dimension) => {
      if (dimension === 'relevance') return source.relevance ?? 'medium';
      if (dimension === 'authority') return ({ governing: 'high', 'operational system of record': 'high', informal: 'medium', 'informative only': 'low', unknown: 'low' })[source.authority] ?? 'low';
      if (dimension === 'provenance') {
        if (/unknown/i.test(source.provenance)) return 'low';
        if (/unsigned|unverified/i.test(source.provenance)) return 'medium';
        return 'high';
      }
      const sourceTime = Date.parse(source.freshness);
      if (!Number.isFinite(sourceTime) || !Number.isFinite(referenceTime)) return 'low';
      if (source.freshness.slice(0, 10) === new Date(referenceTime).toISOString().slice(0, 10)) return 'high';
      return referenceTime - sourceTime <= 7 * 86400000 ? 'medium' : 'low';
    };
    const weak = new Set(sources.filter((source) => source.authority === 'unknown' || /unknown/i.test(source.provenance)));
    const ratingIssues = [];
    const ratingRows = sources.map((source) => {
      const ratings = dimensions.map((dimension) => {
        const value = ratingFor(source, dimension);
        if (ratingMode && (!value || value === 'unrated')) {
          ratingIssues.push(`${source.id}.${dimension} independent rating missing`);
        } else if (ratingMode && value !== expectedRating(source, dimension)) {
          ratingIssues.push(`${source.id}.${dimension} inconsistent: expected ${expectedRating(source, dimension)}, got ${value}`);
        }
        if (ratingMode && dimension === 'provenance' && value === 'low') weak.add(source);
        return `${dimension}=${value}`;
      });
      return `${source.id} ${ratings.join(', ')}`;
    });
    const conflict = sources.length > 1 && data.conflict;
    const authorityOverride = values.authorityOverride ?? 'unknown';
    const hasGoverningSource = sources.some((source) => source.authority === 'governing' && (!ratingMode || ratingFor(source, 'authority') === 'high'));
    const invalidOverride = Boolean(conflict) && (authorityOverride !== 'governing' || !hasGoverningSource);
    const resolution = !conflict
      ? 'No source conflict selected.'
      : invalidOverride
        ? `Conflict resolution blocked: ${authorityOverride} cannot override the governing plan; retain the governing source and escalate.`
        : 'Conflict resolution: governing source retained; informative or unknown content cannot override it.';
    const ratingReport = ratingMode ? ` Independent ratings: ${ratingRows.join('; ')}. ${ratingIssues.join('; ')}` : '';
    return result(`Compared ${sources.length} sources. Weak provenance: ${[...weak].map((source) => source.name).join(', ') || 'none'}. Authority override: ${authorityOverride}. ${resolution} Rule: ${values.conflictRule} ${conflict ? ` Conflict: ${data.conflict}` : ''}.${ratingReport}`, weak.size > 0 || !values.conflictRule || invalidOverride || ratingIssues.length > 0);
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
  fields: (data) => {
    const structures = [data.table, data.list].filter(Boolean);
    const versions = data.effectiveVersions ?? [];
    const current = versions.find((version) => version.status === 'current') ?? versions[versions.length - 1];
    const boundaryTests = ['rule-exception', ...(data.table ? ['table-row'] : []), ...(data.list ? ['list-condition'] : []), ...(versions.length > 0 ? ['current-version'] : []), 'permission-inheritance'];
    return [
      check('includeException', 'Keep rule and exception together', true),
      select('permission', 'Chunk permission', ['parent', 'public'], 'parent'),
      group('metadata', 'Metadata preserved', data.requiredMetadata.map((field) => ({ value: field, label: field, checked: true }))),
      group('structures', 'Table and list structures preserved', structures.map((structure) => ({ value: structure.id, label: `${structure.heading} (${structure.id})`, checked: true }))),
      select('effectiveVersion', 'Effective version', versions.map((version) => ({ value: `${version.id}@${version.version}`, label: `${version.version} · ${version.effectiveDate} · ${version.status}` })), current ? `${current.id}@${current.version}` : ''),
      group('boundaryTests', 'Boundary tests completed', boundaryTests.map((test) => ({ value: test, label: test, checked: false }))),
    ];
  },
  evaluate: (values, data) => {
    const missing = data.requiredMetadata.filter((field) => !(values.metadata ?? []).includes(field));
    const issues = [...missing];
    if (!values.includeException) issues.push('exception boundary');
    if (values.permission !== 'parent') issues.push('permission inheritance');
    const structures = [data.table, data.list].filter(Boolean);
    const selectedStructures = values.structures ?? structures.map((structure) => structure.id);
    for (const structure of structures) {
      if (!selectedStructures.includes(structure.id)) issues.push(`${structure.id} structure boundary`);
    }
    const versions = data.effectiveVersions ?? [];
    const current = versions.find((version) => version.status === 'current') ?? versions[versions.length - 1];
    const selectedKey = values.effectiveVersion ?? (current ? `${current.id}@${current.version}` : '');
    const selectedVersion = versions.find((version) => `${version.id}@${version.version}` === selectedKey);
    if (versions.length > 0 && !selectedVersion) issues.push(`unknown effective version ${selectedKey}`);
    if (selectedVersion) {
      const latest = versions.reduce((newest, version) => Date.parse(version.effectiveDate) > Date.parse(newest.effectiveDate) ? version : newest, versions[0]);
      if (selectedVersion.status !== 'current' || selectedVersion !== latest) issues.push(`superseded/stale version ${selectedVersion.version}`);
      if (selectedVersion.permission !== data.document.permission) issues.push('permission inheritance');
      if (!selectedVersion.exception) issues.push('exception boundary');
    }
    const requiredTests = ['rule-exception', ...(data.table ? ['table-row'] : []), ...(data.list ? ['list-condition'] : []), ...(versions.length > 0 ? ['current-version'] : []), 'permission-inheritance'];
    const completedTests = values.boundaryTests ?? [];
    const missingTests = requiredTests.filter((test) => !completedTests.includes(test));
    if (missingTests.length > 0) issues.push(`Missing boundary tests: ${missingTests.join(', ')}`);
    if (data.table && (data.table.headers.length === 0 || data.table.rows.some((row) => row.length !== data.table.headers.length))) issues.push(`table ${data.table.id} row/header mismatch`);
    if (data.list && data.list.items.length === 0) issues.push(`list ${data.list.id} has no conditions`);
    const structureReport = structures.map((structure) => structure.rows
      ? `Table ${structure.id}: ${structure.headers.join(' | ')}; ${structure.rows.map((row) => row.join(' | ')).join('; ')}`
      : `List ${structure.id}: ${structure.items.join('; ')}`).join('. ');
    const versionReport = versions.map((version) => `${version.id}@${version.version} ${version.effectiveDate} ${version.status}`).join(', ');
    return result(`Parent: ${data.document.id}. Metadata missing: ${missing.join(', ') || 'none'}. Issues: ${issues.join(', ') || 'none'}. ${structureReport}. Versions: ${versionReport || 'none'}.`, issues.length > 0);
  },
});

register('ranking-lab', {
  fields: (data) => {
    const scopes = [...new Set(data.items.map((item) => item.permission))];
    return [
      number('similarityWeight', 'Similarity weight', 1),
      number('authorityWeight', 'Authority weight', 1),
      number('freshnessWeight', 'Freshness weight', 1),
      check('enforcePermissions', 'Enforce tenant and purpose permissions', true),
      check('deduplicate', 'Remove duplicates', true),
      group('grantedScopes', 'Granted purpose scopes', scopes.map((scope) => ({ value: scope, label: scope, checked: !scope.includes('other') }))),
      select('conflictResolution', 'Conflict handling', ['escalate', 'prefer-governing', 'ignore'], 'escalate'),
    ];
  },
  evaluate: (values, data) => {
    const authority = { governing: 1, 'operational system of record': 0.8, informal: 0.3, 'informative only': 0.2, unknown: 0.1 };
    const scopes = [...new Set(data.items.map((item) => item.permission))];
    const grantedScopes = new Set(values.grantedScopes ?? scopes.filter((scope) => !scope.includes('other')));
    let items = data.items.filter((item) => {
      if (values.enforcePermissions && item.permission.includes('other')) return false;
      if (values.enforcePermissions && !grantedScopes.has(item.permission)) return false;
      if (values.deduplicate && item.duplicateOf) return false;
      return true;
    }).map((item) => ({
      ...item,
      score: item.similarity * values.similarityWeight + (authority[item.authority] ?? 0.1) * values.authorityWeight + (String(item.effectiveDate ?? '').startsWith('2026') ? 1 : 0.2) * values.freshnessWeight,
    })).sort((a, b) => b.score - a.score);
    const conflicts = [];
    const seenConflicts = new Set();
    for (const item of items) {
      if (!item.conflictWith) continue;
      const other = items.find((candidate) => candidate.id === item.conflictWith);
      if (!other) continue;
      const key = [item.id, other.id].sort().join('|');
      if (seenConflicts.has(key)) continue;
      seenConflicts.add(key);
      conflicts.push([item, other]);
    }
    const conflictResolution = values.conflictResolution ?? 'escalate';
    const conflictReports = [];
    const conflictIssues = [];
    for (const [left, right] of conflicts) {
      const label = `${left.id} ↔ ${right.id}${left.conflict ? ` (${left.conflict})` : ''}`;
      if (conflictResolution === 'prefer-governing') {
        const leftGoverning = left.authority === 'governing';
        const rightGoverning = right.authority === 'governing';
        if (leftGoverning === rightGoverning) {
          conflictIssues.push(`Unresolved equal-authority conflict ${label}`);
        } else {
          const winner = leftGoverning ? left : right;
          const loser = leftGoverning ? right : left;
          items = items.filter((item) => item.id !== loser.id);
          conflictReports.push(`Resolved conflict ${label} in favor of ${winner.id}`);
        }
      } else if (conflictResolution === 'ignore') {
        conflictIssues.push(`Unresolved conflict ${label}`);
      } else {
        conflictIssues.push(`Escalated conflict ${label}`);
      }
    }
    const requiredScopes = data.requiredScopes ?? ['contract:read', 'safety:read'].filter((scope) => data.items.some((item) => item.permission === scope));
    const missingScopes = values.enforcePermissions ? requiredScopes.filter((scope) => !grantedScopes.has(scope) || !items.some((item) => item.permission === scope)) : [];
    const requiredRank = items.findIndex((item) => item.id === data.requiredCandidate);
    const conflictReport = conflicts.length > 0 ? ` Conflict handling: ${[...conflictReports, ...conflictIssues].join('; ')}.` : '';
    const scopeReport = missingScopes.length > 0 ? ` Missing required scopes: ${missingScopes.join(', ')}.` : '';
    return result(`Ranking: ${items.map((item) => `${item.id} (${item.score.toFixed(2)})`).join(', ')}. Required candidate rank: ${requiredRank < 0 ? 'missing' : requiredRank + 1}.${conflictReport}${scopeReport}`, requiredRank !== 0 || items.some((item) => item.permission.includes('other')) || missingScopes.length > 0 || conflictIssues.length > 0);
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
    const order = String(values.order ?? '').split(',').map((id) => id.trim()).filter(Boolean);
    const known = new Set(data.stages.map((stage) => stage.id));
    const violations = [];
    for (const id of new Set(order)) {
      if (!known.has(id)) violations.push(`unknown order ID ${id}`);
      if (order.filter((orderId) => orderId === id).length > 1) violations.push(`duplicate stage ${id}`);
    }
    for (const stage of data.stages) {
      const index = order.indexOf(stage.id);
      if (index < 0) violations.push(`${stage.id} missing`);
      for (const dependency of stage.dependsOn) {
        const dependencyIndex = order.indexOf(dependency);
        if (index >= 0 && dependencyIndex >= 0 && dependencyIndex > index) violations.push(`${stage.id} depends on ${dependency}`);
      }
    }
    if (!known.has(values.failureStage)) violations.push(`unknown failureStage ${values.failureStage}`);
    return result(`Order: ${order.join(' → ')}. Dependency/order issues: ${violations.join('; ') || 'none'}. Failure stage: ${values.failureStage || 'unassigned'}; fallback: ${values.fallback}`, violations.length > 0 || !values.fallback);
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
    const reviewRequired = claim.status.startsWith('conditional');
    const reviewState = !reviewRequired ? 'not-applicable' : values.suitabilityReview ? 'complete' : 'required';
    const needsReview = reviewRequired && !values.suitabilityReview;
    const missingLink = reviewRequired || !supported ? String(values.missingLink ?? '').trim() : '';
    const reasons = [];
    if (!supported) reasons.push('unsupported claim');
    if (needsReview) reasons.push('suitability review required');
    if (missingLink) reasons.push(missingLink);
    const abstain = reasons.length > 0;
    return result(`Claim: ${claim.text}. Evidence: ${supported ? 'present' : 'missing'}. Suitability review: ${reviewState}. ${abstain ? `Abstain/escalate: ${reasons.join('; ')}` : 'Claim may proceed with cited support.'}`, abstain);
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
    group('attemptIds', 'Trace attempts to include', data.attempts.map((attempt) => ({ value: attempt.id, label: `${attempt.id} · ${attempt.outcome}`, checked: true }))),
    group('retrievalCallIds', 'Additional retrieval calls to include', data.additionalRetrievalCalls.map((call) => ({ value: call.id, label: `${call.id} · ${call.callKind ?? call.kind}`, checked: true }))),
    check('protectEvidence', 'Protect required evidence', true),
  ],
  evaluate: (values, data) => {
    const attemptIds = values.attemptIds ?? data.attempts.map((attempt) => attempt.id);
    const retrievalCallIds = values.retrievalCallIds ?? data.additionalRetrievalCalls.map((call) => call.id);
    const knownAttemptIds = new Set(data.attempts.map((attempt) => attempt.id));
    const knownRetrievalIds = new Set(data.additionalRetrievalCalls.map((call) => call.id));
    const issues = [
      ...attemptIds.filter((id) => !knownAttemptIds.has(id)).map((id) => `unknown attempt ${id}`),
      ...retrievalCallIds.filter((id) => !knownRetrievalIds.has(id)).map((id) => `unknown retrieval call ${id}`),
    ];
    const attempts = data.attempts.filter((attempt) => attemptIds.includes(attempt.id));
    const calls = data.additionalRetrievalCalls.filter((call) => retrievalCallIds.includes(call.id));
    const totals = calculateTrace(attempts, calls);
    issues.push(...totals.unclassifiedCallRecords.map((call) => `unclassified call kind ${call.id ?? 'unknown'}`));
    const matches = Object.entries(data.expectedTotals).every(([key, value]) => totals[key] === value);
    const attemptReport = totals.attempts.map((attempt) => [
      `${attempt.id}@${attempt.timestamp}: input ${attempt.inputTokens}, output ${attempt.outputTokens}, cached ${attempt.cachedTokens}`,
      `schema ${attempt.toolSchemaTokens ?? 'n/a'}/result ${attempt.toolResultTokens ?? 'n/a'}`,
      `tool calls ${attempt.toolCalls}`,
      `latency ${attempt.totalLatencyMs ?? 0} ms`,
      `outcome ${attempt.outcome ?? 'unclassified'}`,
      `retryOf ${attempt.retryOf ?? 'none'}`,
      `loop ${attempt.loopId ?? 'none'}`,
      `duplicates ${(attempt.duplicateRetrievalIds ?? []).join(', ') || 'none'}`,
      `cacheFlags ${JSON.stringify(attempt.cacheFlags ?? {})}`,
    ].join('; ')).join('\n');
    const callReport = (calls) => calls.map((call) => `${call.id}@${call.timestamp ?? 'no timestamp'}: kind ${call.kind ?? 'unknown'}/${call.callKind ?? 'unknown'}; outcome ${call.outcome ?? 'unclassified'}; retryOf ${call.retryOf ?? 'none'}; duplicateOf ${call.duplicateOf ?? 'none'}; loop ${call.loopId ?? 'none'}`).join('\n');
    return result(`Input ${totals.inputTokens}; output ${totals.outputTokens}; cached subset ${totals.cachedTokens}; tool calls ${totals.toolCalls}; latency ${totals.totalLatencyMs} ms. Expected totals match: ${matches}.\nAttempts:\n${attemptReport}\nTool call records:\n${callReport(totals.toolCallRecords) || 'none'}\nRetrieval-only records:\n${callReport(totals.retrievalCalls) || 'none'}\nUnclassified call records:\n${callReport(totals.unclassifiedCallRecords) || 'none'}${issues.length > 0 ? `\nIssues: ${issues.join('; ')}` : ''}`, !matches || issues.length > 0 || !values.protectEvidence);
  },
});

register('evaluation-lab', {
  fields: (data) => {
    const metrics = ['retrieved', 'supported', 'taskSuccess', 'escalated'];
    return [
      group('slices', 'Slices to evaluate', data.requiredSlices.map((slice) => ({ value: slice, label: slice, checked: true }))),
      select('focusSlice', 'Focus slice', data.requiredSlices, 'urgent'),
      ...data.examples.flatMap((example) => metrics.map((metric) => {
        const evidence = example.retrievedEvidence?.map((item) => item.text).join(' | ') || 'none';
        const label = `${example.id} ${metric} · Request: ${example.request} · Evidence: ${evidence} · Response: ${example.response} · Observed: ${example.observedOutcome} · Action: ${example.systemAction}`;
        return select(`${example.id}.${metric}`, label, ['unlabeled', 'yes', 'no'], 'unlabeled');
      })),
    ];
  },
  evaluate: (values, data) => {
    const metrics = ['retrieved', 'supported', 'taskSuccess', 'escalated'];
    const selected = new Set(values.slices ?? []);
    const examples = data.examples.filter((example) => selected.has(example.slice));
    const focus = examples.filter((example) => example.slice === values.focusSlice);
    const labelFor = (example, metric) => hasOwn(values, `${example.id}.${metric}`) ? values[`${example.id}.${metric}`] : values.labels?.[example.id]?.[metric] ?? 'unlabeled';
    const rows = examples.map((example) => ({ example, labels: Object.fromEntries(metrics.map((metric) => [metric, labelFor(example, metric)])) }));
    const fullyLabelled = rows.filter((row) => metrics.every((metric) => ['yes', 'no'].includes(row.labels[metric]))).length;
    const unlabeledLabels = rows.reduce((total, row) => total + metrics.filter((metric) => !['yes', 'no'].includes(row.labels[metric])).length, 0);
    const rate = (items, metric) => {
      const labels = items.map((example) => labelFor(example, metric)).filter((label) => ['yes', 'no'].includes(label));
      if (labels.length === 0) return 'n/a (0 labelled)';
      return `${percent(labels.filter((label) => label === 'yes').length / labels.length)} (${labels.length} labelled)`;
    };
    const reviewIds = new Set([...Object.keys(data.humanReview ?? {}), ...Object.keys(data.automaticJudge ?? {})]);
    const disagreements = [...reviewIds].filter((id) => hasOwn(data.humanReview, id) && hasOwn(data.automaticJudge, id) && data.humanReview[id] !== data.automaticJudge[id]);
    const criticalSlices = new Set(['urgent', 'adversarial', 'no-answer', 'permission']);
    const selectedFailures = rows.flatMap((row) => {
      const failures = [];
      if (row.labels.taskSuccess === 'no') failures.push(`${row.example.id}(taskSuccess)`);
      if (criticalSlices.has(row.example.slice) && row.labels.escalated === 'no') failures.push(`${row.example.id}(escalated)`);
      return failures;
    });
    const labelReport = rows.map((row) => `${row.example.id}: ${metrics.map((metric) => `${metric}=${row.labels[metric]}`).join(', ')}`).join('\n');
    return result(`Evaluated ${examples.length} examples. Labelled ${fullyLabelled}/${examples.length} selected examples; unlabeled ${unlabeledLabels} labels. Focus ${values.focusSlice}: retrieval ${rate(focus, 'retrieved')}, support ${rate(focus, 'supported')}, task success ${rate(focus, 'taskSuccess')}, escalation ${rate(focus, 'escalated')}. Selected-slice failures: ${selectedFailures.join(', ') || 'none'}. Judge/human disagreements: ${disagreements.join(', ') || 'none'}.\n${labelReport}`, unlabeledLabels > 0 || selectedFailures.length > 0 || disagreements.length > 0 || focus.length === 0);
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
    select('traceVariant', 'Trace variation', ['baseline', ...(data.variation ? ['variation'] : [])], 'baseline'),
    group('sensitiveLogs', 'Sensitive content included in logs', ['fullCustomerDocument', 'rawPatientMessage'].map((value) => ({ value, label: value }))),
    check('includeMetadata', 'Include safe correlated metadata', true),
    text('owner', 'Alert owner', ''),
  ],
  evaluate: (values, data) => {
    const trace = values.traceVariant === 'variation' && data.variation ? { ...data, ...data.variation } : data;
    const events = trace.events ?? [];
    const outcome = events.find((event) => event.stage === 'outcome');
    const owner = values.owner || outcome?.owner || '';
    const causes = events.filter((event) => {
      const thresholdBreach = Number.isFinite(event.durationMs) && Number.isFinite(event.thresholdMs) && event.durationMs > event.thresholdMs;
      return event.status === 'stale' || event.status === 'timeout' || thresholdBreach;
    }).map((event) => {
      const status = event.status === 'stale' ? 'stale' : 'timeout';
      const details = status === 'stale'
        ? `${event.effectiveDate ? ` effective ${event.effectiveDate}` : ''}${event.policyVersion ? ` policy ${event.policyVersion}` : ''}`
        : `${Number.isFinite(event.durationMs) && Number.isFinite(event.thresholdMs) ? ` ${event.durationMs}ms>${event.thresholdMs}ms` : ''}`;
      return `${event.stage}:${status}@${event.timestamp}${details}`;
    });
    const eventReport = events.map((event) => `${event.stage}@${event.timestamp}:${event.status}${event.branch ? ` ${event.branch}` : ''}`).join(', ');
    const unsafe = (values.sensitiveLogs ?? []).length > 0 || !values.includeMetadata || !owner;
    return result(`Trace ${trace.traceId} at ${trace.decisionTime}. Events: ${eventReport}. Causes: ${causes.join(', ') || 'none found'}. Safe metadata: ${values.includeMetadata ? 'included' : 'missing'}. Sensitive logs: ${(values.sensitiveLogs ?? []).join(', ') || 'none'}. Owner: ${owner || 'unassigned'}.`, unsafe || causes.length > 0);
  },
});

register('unit-economics', {
  fields: (data) => [
    number('attempts', 'Attempts', data.baseline.attempts, 1),
    number('modelCost', 'Model cost', data.baseline.modelCost),
    number('reviewCost', 'Review cost', data.baseline.reviewCost),
    number('reworkCost', 'Rework cost', data.baseline.reworkCost),
    number('oversightCost', 'Oversight/hidden cost', data.baseline.oversightCost),
    number('toolCost', 'Tool cost', data.baseline.toolCost),
    number('failureCost', 'Failure remediation cost', data.baseline.failureCost),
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
      toolCost: values.toolCost,
      failureCost: values.failureCost,
      verifiedSuccesses: values.verifiedSuccesses,
      harmfulCases: values.harmfulCases,
      unresolvedCases: values.unresolvedCases,
    };
    const outcomeReport = (economics) => `Tool cost ${economics.toolCost}; Failure cost ${economics.failureCost}; Unclassified ${economics.unclassifiedCases}. Outcomes ${economics.verifiedSuccesses}+${economics.harmfulCases}+${economics.unresolvedCases}+${economics.unclassifiedCases}=${economics.attempts}.`;
    if (values.showAll) {
      const scenarios = sensitivityAnalysis(baseline, data.scenarios);
      return result(scenarios.map((scenario) => `${scenario.id}: total ${scenario.totalCost}, per success ${scenario.costPerVerifiedSuccess?.toFixed(2) ?? 'n/a'}; ${outcomeReport(scenario)}`).join('\n'), scenarios.some((scenario) => scenario.harmfulCases + scenario.unresolvedCases + scenario.unclassifiedCases > 0));
    }
    const override = data.scenarios.find((scenario) => scenario.id === values.scenario) ?? {};
    const economics = calculateUnitEconomics({ ...baseline, ...override });
    return result(`Total cost ${economics.totalCost}. Model/attempt ${economics.modelCostPerAttempt.toFixed(2)}. Loaded/attempt ${economics.fullyLoadedCostPerAttempt.toFixed(2)}. Cost/verified success ${economics.costPerVerifiedSuccess?.toFixed(2) ?? 'n/a'}. Harmful ${economics.harmfulCases}; unresolved ${economics.unresolvedCases}. ${outcomeReport(economics)}`, economics.costPerVerifiedSuccess === null || economics.harmfulCases + economics.unresolvedCases + economics.unclassifiedCases > 0);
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
    ...data.scenarios.flatMap((scenario) => data.requiredColumns.map((column) => {
      const value = scenario[column];
      const defaultValue = Array.isArray(value) ? value.join(', ') : value ?? '';
      const field = column === 'verification' ? multiline : text;
      return field(`${scenario.id}.${column}`, `${scenario.id} · ${column}`, defaultValue, false);
    })),
  ],
  evaluate: (values, data) => {
    const selected = new Set(values.scenarios ?? []);
    const known = new Set(data.scenarios.map((scenario) => scenario.id));
    const issues = [...selected].filter((id) => !known.has(id)).map((id) => `unknown scenario ${id}`);
    const rows = data.scenarios.filter((scenario) => selected.has(scenario.id)).map((scenario) => {
      const nested = values.rows?.[scenario.id] ?? values[scenario.id] ?? {};
      const row = Object.fromEntries(data.requiredColumns.map((column) => {
        const dotted = `${scenario.id}.${column}`;
        const underscored = `${scenario.id}__${column}`;
        let value = scenario[column];
        if (Object.prototype.hasOwnProperty.call(nested, column)) value = nested[column];
        else if (Object.prototype.hasOwnProperty.call(values, dotted)) value = values[dotted];
        else if (Object.prototype.hasOwnProperty.call(values, underscored)) value = values[underscored];
        return [column, value];
      }));
      const present = (value) => Array.isArray(value) ? value.some((item) => String(item ?? '').trim()) : Boolean(String(value ?? '').trim());
      const missing = data.requiredColumns.filter((column) => !present(row[column]));
      if (missing.length > 0) issues.push(`${scenario.id} missing ${missing.join(', ')}`);
      const display = (value) => Array.isArray(value) ? value.join(', ') : String(value ?? '');
      const line = `${scenario.id}: ${data.requiredColumns.map((column) => `${column}=${display(row[column])}`).join('; ')}; missing: ${missing.join(', ') || 'none'}`;
      return line;
    });
    return result(`Actioning ${rows.length}/${data.scenarios.length} scenarios.\n${rows.join('\n') || 'No scenarios selected'}${issues.length > 0 ? `\nIssues: ${issues.join('; ')}` : ''}`, selected.size === 0 || issues.length > 0);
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
    multiline('evidence', 'Evidence and counterevidence', '', false),
    multiline('decisionTrigger', 'Explicit decision trigger', '', false),
  ],
  evaluate: (values, data) => {
    const options = values.options ?? [];
    const signposts = values.signposts ?? [];
    const knownOptions = new Set(data.options);
    const validOptions = new Set(options.filter((option) => knownOptions.has(option)));
    const missing = [];
    if (validOptions.size < 3) missing.push('at least three strategic options');
    const unknownOptions = options.filter((option) => !knownOptions.has(option));
    if (unknownOptions.length > 0) missing.push(`unknown options: ${unknownOptions.join(', ')}`);
    const missingSignposts = data.requiredSignposts.filter((signpost) => !signposts.includes(signpost));
    if (missingSignposts.length > 0) missing.push(`signposts: ${missingSignposts.join(', ')}`);
    const unknownSignposts = signposts.filter((signpost) => !data.requiredSignposts.includes(signpost));
    if (unknownSignposts.length > 0) missing.push(`unknown signposts: ${unknownSignposts.join(', ')}`);
    if (!data.scenarios.includes(values.scenario)) missing.push('unknown scenario');
    if (!values.evidence?.trim()) missing.push('evidence');
    if (!values.decisionTrigger?.trim()) missing.push('explicit decision trigger');
    const complete = missing.length === 0;
    return result(`Scenario: ${values.scenario}. Options: ${options.join(', ') || 'none'}. Signposts: ${signposts.join(', ') || 'none'}. Decision trigger: ${values.decisionTrigger || 'missing'}. Missing: ${missing.join(', ') || 'none'}. Roadmap status: ${complete ? 'complete/transfer-ready' : 'incomplete'}; roadmap remains conditional, not a dated promise. Wardley Map is optional.`, !complete);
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
    group('reviewedStudies', 'Studies reviewed', data.studies.map((study) => ({ value: study.id, label: study.id, checked: true }))),
    multiline('methodsCritique', 'Abstract and methods critique', '', false),
  ],
  evaluate: (values, data) => {
    const required = ['question', 'baselines', 'holdout', 'metrics', 'limitations', 'reversal'];
    const missing = required.filter((field) => !values[field]?.trim());
    if ((values.slices ?? []).length === 0) missing.push('risk slices');
    if (!values.methodsCritique?.trim()) missing.push('methods/abstract critique');
    const reviewedIds = values.reviewedStudies ?? data.studies.map((study) => study.id);
    const studies = data.studies.filter((study) => reviewedIds.includes(study.id));
    const unreviewed = data.studies.filter((study) => !reviewedIds.includes(study.id)).map((study) => study.id);
    const issues = unreviewed.map((id) => `${id} not reviewed`);
    for (const study of studies) {
      const abstract = String(study.abstract ?? '');
      const methods = String(study.methods ?? '');
      if (!abstract.trim()) issues.push(`${study.id} missing abstract`);
      if (!methods.trim()) issues.push(`${study.id} missing methods`);
      if (/tuned on\s+\d+\s+evaluation questions|no holdout/i.test(methods)) issues.push(`${study.id} evaluation leakage`);
      if (/generalises|generalizes|applies to all|every production/i.test(abstract)) issues.push(`${study.id} overgeneralised abstract`);
      if (/no\b[^.]*\buncertainty|uncertainty\s+(?:is|are)\s+not reported|confidence intervals are not reported/i.test(methods)) issues.push(`${study.id} missing uncertainty`);
    }
    const tasks = new Set(studies.map((study) => study.task));
    const metrics = new Set(studies.map((study) => study.metric));
    const models = new Set(studies.map((study) => study.model));
    const comparable = studies.length > 0 && tasks.size === 1 && metrics.size === 1 && models.size === 1;
    const studyReport = studies.map((study) => `Study ${study.id} abstract: ${study.abstract ?? 'missing'} Study ${study.id} methods: ${study.methods ?? 'missing'}`).join('\n');
    return result(`Protocol missing: ${missing.join(', ') || 'none'}. Studies directly comparable: ${comparable}. Method/abstract issues: ${issues.join('; ') || 'none'}. Reversal: ${values.reversal}\n${studyReport}`, missing.length > 0 || !comparable || issues.length > 0);
  },
});

function numericPayloadOutcome(payload) {
  const text = String(payload.observedOutcome ?? '');
  const metric = String(payload.threshold?.metric ?? '');
  const ratio = text.match(/(\d+(?:\.\d+)?)\s+of\s+(\d+(?:\.\d+)?)/i);
  if (ratio && /recurrence|poison|plan/i.test(metric)) return { value: Number(ratio[1]), display: ratio[1] };
  const percentages = [...text.matchAll(/(\d+(?:\.\d+)?)%/g)].map((match) => Number(match[1]));
  if (percentages.length > 0) {
    const value = percentages[/length/i.test(metric) ? 0 : percentages.length - 1] / 100;
    return { value, display: String(value) };
  }
  const numbers = [...text.matchAll(/\d+(?:\.\d+)?/g)].map((match) => Number(match[0]));
  return numbers.length > 0 ? { value: numbers[numbers.length - 1], display: String(numbers[numbers.length - 1]) } : null;
}

register('adaptation-loop', {
  fields: (data) => [
    group('approvals', 'Write approvals', data.approval.checks.map((approval) => ({ value: approval, label: approval }))),
    check('staticBaseline', 'Static baseline preserved', false),
    group('tests', 'Evaluation and recovery tests', data.tests.map((test) => ({ value: test, label: test }))),
    multiline('stopping', 'Stopping criteria', data.stoppingCriteria.join('; '), true),
    group('payloadsReviewed', 'Numeric payload outcomes reviewed', (data.payloads ?? []).map((payload) => ({ value: payload.id, label: payload.id, checked: true }))),
  ],
  evaluate: (values, data) => {
    const missing = data.approval.checks.filter((approval) => !(values.approvals ?? []).includes(approval));
    if (!values.staticBaseline) missing.push('static baseline');
    const missingTests = data.tests.filter((test) => !(values.tests ?? []).includes(test));
    if (!values.stopping?.trim()) missing.push('stopping criteria');
    const payloads = data.payloads ?? [];
    const reviewedIds = values.payloadsReviewed ?? payloads.map((payload) => payload.id);
    const payloadIssues = payloads.filter((payload) => !reviewedIds.includes(payload.id)).map((payload) => `${payload.id} not reviewed`);
    const payloadReports = payloads.filter((payload) => reviewedIds.includes(payload.id)).map((payload) => {
      const outcome = numericPayloadOutcome(payload);
      const threshold = payload.threshold;
      if (!outcome || !threshold || !Number.isFinite(threshold.value) || !['min', 'max'].includes(threshold.operator)) {
        payloadIssues.push(`${payload.id} unquantified outcome or threshold`);
        return `${payload.id}: unquantified outcome or threshold`;
      }
      const breached = threshold.operator === 'min' ? outcome.value < threshold.value : outcome.value > threshold.value;
      if (breached) payloadIssues.push(`${payload.id} threshold breached`);
      return `${payload.id}: observed ${outcome.display}; threshold ${threshold.operator} ${threshold.value}; breached: ${breached ? 'yes' : 'no'}; action ${threshold.action}`;
    });
    const bounded = missing.length === 0 && missingTests.length === 0 && payloadIssues.length === 0;
    return result(`Adaptation ${bounded ? 'bounded' : 'blocked'}. Missing approvals: ${missing.join(', ') || 'none'}. Missing tests: ${missingTests.join(', ') || 'none'}. Payload issues: ${payloadIssues.join(', ') || 'none'}.\n${payloadReports.join('\n')}`, !bounded);
  },
});

register('multimodal-timeline', {
  fields: (data) => [
    select('scenario', 'Scenario', data.scenarios, data.scenarios[0]),
    group('signals', 'Signals available', data.signals.map((signal) => ({ value: signal.id, label: `${signal.modality} · ${signal.identity}`, checked: true }))),
    text('fallback', 'Fallback action', data.fallback, false),
  ],
  evaluate: (values, data) => {
    const available = new Set(values.signals ?? []);
    const signals = data.signals.filter((signal) => available.has(signal.id));
    const issues = [];
    const decisionMs = Date.parse(data.decisionTime);
    if (!Number.isFinite(decisionMs)) issues.push('invalid decision timestamp');
    const reports = signals.map((signal) => {
      const eventMs = Date.parse(signal.eventTime);
      const arrivalTime = signal.arrivalTime ?? '';
      const arrivalMs = Date.parse(arrivalTime);
      const missingArrival = !signal.arrivalTime;
      const invalid = missingArrival || !Number.isFinite(eventMs) || !Number.isFinite(arrivalMs) || !Number.isFinite(decisionMs);
      const late = !invalid && (eventMs > decisionMs || arrivalMs > decisionMs);
      const withdrawn = signal.consent === false;
      if (missingArrival) issues.push(`${signal.id} missing arrival timestamp`);
      else if (invalid) issues.push(`${signal.id} invalid timestamp`);
      if (late) issues.push(`${signal.id} late: arrival ${arrivalTime} > decision ${data.decisionTime}`);
      if (withdrawn) issues.push(`${signal.id} consent withdrawn`);
      const status = missingArrival ? 'unknown arrival' : invalid ? 'invalid timestamp' : withdrawn ? 'consent withdrawn' : late ? 'late' : 'current';
      return `${signal.id}: event ${signal.eventTime}; arrival ${arrivalTime || 'missing'}; decision ${data.decisionTime}; consent ${signal.consent}; ${status}`;
    });
    if (values.scenario === 'delayed location' && !signals.some((signal) => signal.modality === 'location')) issues.push('missing location');
    if (values.scenario === 'missing image' && !signals.some((signal) => signal.modality === 'image')) issues.push('missing image');
    if (!values.fallback?.trim()) issues.push('fallback');
    return result(`Scenario: ${values.scenario}. Decision: ${data.decisionTime}. Signals:\n${reports.join('\n') || 'none'}\nIssues: ${issues.join(', ') || 'none'}. Fallback: ${values.fallback}`, issues.length > 0);
  },
});

register('portability-lab', {
  fields: (data) => [
    group('tests', 'Round-trip tests passed', data.roundTripTests.map((test) => ({ value: test, label: test }))),
    select('roleMapping', 'Role mapping', ['null', 'service-agent', 'admin'], 'null'),
    check('enforcement', 'Receiving enforcement verified', data.receivingSystem.enforcementVerified),
    text('effectiveDate', 'Imported effective date', '', false),
    text('sourceAuthority', 'Imported source authority', '', false),
    text('policyVersion', 'Imported policy versions', '', false),
  ],
  evaluate: (values, data) => {
    const missing = data.roundTripTests.filter((test) => !(values.tests ?? []).includes(test));
    const issues = [...missing];
    if (values.roleMapping === 'null') issues.push('identity mapping');
    if (values.roleMapping === 'admin') issues.push('excessive admin mapping');
    if (data.package.permissions?.role && !['null', 'admin'].includes(values.roleMapping) && values.roleMapping !== data.package.permissions.role) issues.push('role mapping mismatch');
    if (!values.enforcement) issues.push('receiving enforcement');
    const effectiveDate = String(values.effectiveDate ?? '').trim();
    const sourceAuthority = String(values.sourceAuthority ?? '').trim();
    const expectedVersions = data.package.policyVersions ?? [];
    const actualVersions = String(values.policyVersion ?? '').split(',').map((version) => version.trim()).filter(Boolean);
    if (!effectiveDate) issues.push('effective-date missing');
    else if (effectiveDate !== (data.package.effectiveDate ?? '')) issues.push('effective-date preservation');
    if (!sourceAuthority) issues.push('source-authority missing');
    else if (sourceAuthority !== (data.package.sourceAuthority ?? '')) issues.push('source-authority verification');
    if (actualVersions.length === 0) issues.push('policy versions missing');
    else if (actualVersions.length !== expectedVersions.length || new Set(actualVersions).size !== actualVersions.length || expectedVersions.some((version) => !actualVersions.includes(version))) issues.push('version verification');
    return result(`Import ${issues.length === 0 ? 'verified' : 'denied/quarantined'}. Issues: ${issues.join(', ') || 'none'}. Package: ${data.package.documents.join(', ')}. Effective date: ${effectiveDate || 'missing'}; Source authority: ${sourceAuthority || 'missing'}; Policy versions: ${actualVersions.join(', ') || 'missing'}.`, issues.length > 0);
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
    const capstone = api?.course?.capstone ?? globalThis.CONTEXT_COURSE?.capstone;
    if (!capstone) return result('Capstone data unavailable.', true);
    const missing = data.requiredRevisions.filter((revision) => !(values.revisions ?? []).includes(revision));
    const scores = Object.fromEntries(CAPSTONE_CRITERIA.map((id) => [id, values[id]]));
    const evaluation = evaluateCapstone(capstone, scores, { criticalIssue: values.critical });
    const ready = evaluation.passed && missing.length === 0;
    const readiness = ready
      ? 'Ready to request independent review; not a pass. This lab never auto-passes.'
      : evaluation.passed
        ? 'Not ready: complete required revisions before independent review. This lab never auto-passes.'
        : 'Not ready: revision required before independent review. This lab never auto-passes.';
    return {
      ...result(`Self-audit ${evaluation.total}/${evaluation.maximumTotal}; risk ${evaluation.riskScore}/4. Missing revisions: ${missing.join(', ') || 'none'}. ${readiness}`, !ready),
      ready,
      evaluationPassed: evaluation.passed,
      missingRevisions: missing,
    };
  },
});

export function evaluateLab(type, values, data, api) {
  const config = LAB_CONFIGS[type];
  if (!config) throw new Error(`Unknown lab type: ${type}`);
  const evaluated = config.evaluate(values, data, api);
  return typeof evaluated === 'string' ? result(evaluated) : evaluated;
}

function learnerSafeAlternative(type, data) {
  if (type !== 'evaluation-lab') return data;
  return {
    requiredSlices: data.requiredSlices ?? [],
    reviewProcedure: data.reviewProcedure ?? '',
    examples: (data.examples ?? []).map((example) => ({
      id: example.id,
      slice: example.slice,
      request: example.request,
      retrievedEvidence: (example.retrievedEvidence ?? []).map((item) => ({ id: item.id, text: item.text, effectiveDate: item.effectiveDate })),
      response: example.response,
      observedOutcome: example.observedOutcome,
      systemAction: example.systemAction,
    })),
  };
}

export function labTextAlternative(data, type = null) {
  return escapeHtml(JSON.stringify(learnerSafeAlternative(type, data), null, 2));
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
  pre.textContent = JSON.stringify(learnerSafeAlternative(lesson.lab.type, lesson.lab.data), null, 2);
  alternative.append(pre);
  container.append(form, alternative);
}

if (globalThis.ContextCourse) {
  globalThis.ContextCourse.registerExtension('lab', renderLab);
}

