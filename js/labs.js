import { escapeHtml } from './course.js';
import { evaluateCapstone } from './capstone-shared.js';
import { calculateTrace, calculateUnitEconomics } from './tokenomics.js';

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
    const classifiable = items.map((entry) => ({ entry, key: entry.kind !== undefined ? 'kind' : entry.category !== undefined ? 'category' : null })).filter((item) => item.key);
    const classificationOptions = ['unclassified', 'non-context', ...new Set(classifiable.map(({ entry, key }) => entry[key]))];
    return [
      group('included', 'Include context cards', items.map((entry) => ({ value: entry.id, label: entry.label ?? entry.role ?? entry.name }))),
      text('accountableRole', 'Accountable role', ''),
      ...classifiable.map(({ entry, key }) => select(`${entry.id}.${key}`, `${entry.label ?? entry.name} · ${key}`, classificationOptions, 'unclassified')),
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
    const classifiable = items.map((entry) => ({ entry, key: entry.kind !== undefined ? 'kind' : entry.category !== undefined ? 'category' : null })).filter((item) => item.key);
    const classificationIssues = [];
    for (const { entry, key } of classifiable) {
      const dotted = `${entry.id}.${key}`;
      let actual = hasOwn(values, dotted) ? values[dotted] : values.classifications?.[entry.id]?.[key] ?? values.classifications?.[entry.id] ?? 'unclassified';
      if (!hasOwn(values, dotted) && key === 'category' && hasOwn(values.categories?.[entry.id], 'category')) actual = values.categories[entry.id].category;
      if (hasOwn(values, `${entry.id}.classification`)) actual = values[`${entry.id}.classification`];
      const expected = entry.context === false ? 'non-context' : entry[key];
      if (!actual || actual === 'unclassified') classificationIssues.push(`${key} ${entry.id} missing/unclassified; expected ${expected}`);
      else if (actual !== expected) classificationIssues.push(`${key} ${entry.id} expected ${expected}, got ${actual}`);
    }
    issues.push(...classificationIssues);
    const selectedContext = contextItems.filter((entry) => included.has(entry.id)).length;
    const classificationLabel = classifiable.length > 0 && classifiable.every(({ key }) => key === 'category') ? 'Category sorting' : 'Classification sorting';
    const classificationReport = classifiable.length > 0 ? ` ${classificationLabel}: ${classificationIssues.length > 0 ? 'incomplete' : 'complete'}.` : '';
    return result(`Selected ${selectedContext}/${contextItems.length} context cards. ${issues.join('. ') || 'No context-map issues'}.${classificationReport} Accountable role: ${accountableRole || 'unassigned'}${expectedRole ? `; guided/expected: ${expectedRole}` : ''}.`, issues.length > 0);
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
      ...data.categories.map((category) => [`${category.id}Tokens`, values[`${category.id}Tokens`]]),
      ['duplicateTokens', values.duplicateTokens],
      ['outputTokens', values.outputTokens],
      ...Object.keys(data.latencyMs).map((key) => [`latency-${key}`, values[`latency-${key}`]]),
    ];
    const missingNumeric = numericFields.filter(([, value]) => value === undefined || value === null || (typeof value === 'string' && value.trim() === '')).map(([label]) => label);
    if (missingNumeric.length > 0) return result(`Missing numeric inputs: ${missingNumeric.join(', ')}. Enter explicit non-negative integers; blank is not zero.`, true);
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
    select('event', 'Lifecycle event', [{ value: '', label: 'Select an event' }, ...data.events.map((event) => ({ value: event.id, label: event.type }))], ''),
    select('target', 'Target item', [{ value: '', label: 'Select a target' }, ...data.items.map((item) => ({ value: item.id, label: `${item.kind}: ${item.text}` }))], ''),
  ],
  evaluate: (values, data) => {
    const event = data.events.find((item) => item.id === values.event);
    const target = data.items.find((item) => item.id === values.target);
    const issues = [];
    if (!event) issues.push(`unknown or missing event ${values.event ?? ''}`.trim());
    if (!target) issues.push(`unknown or missing target ${values.target ?? ''}`.trim());
    if (event && target && event.target !== target.id) issues.push(`target mismatch: ${event.id} expects ${event.target}, got ${target.id}`);
    const expected = event ? data.expectedTransitions?.[event.id] : null;
    if (event && target && expected?.target && expected.target !== target.id) issues.push(`target mismatch: expected transition ${event.id} targets ${expected.target}, got ${target.id}`);
    if (expected && !String(expected.permissionEffect ?? '').trim()) issues.push(`expected transition ${event.id} has no permissionEffect`);
    if (!event || !target) return result(`Denied: ${issues.join('; ')}.`, true);
    const external = /external|operational state/i.test(target.kind ?? '');
    if (external) {
      const allowed = Array.isArray(target.allowedTransitions) && target.allowedTransitions.includes(event.type);
      const authorityMatches = typeof event.authority === 'string' && typeof target.owner === 'string' && Boolean(event.authority.trim() && target.owner.trim()) && event.authority.toLowerCase() === target.owner.toLowerCase();
      const permissionMatches = typeof event.permission === 'string' && event.permission.toLowerCase() === event.type.toLowerCase();
      if (!allowed) issues.push(`target ${target.id} allowedTransitions does not permit ${event.type}`);
      if (!authorityMatches) issues.push(`authority must match external owner ${target.owner ?? 'missing'}`);
      if (!permissionMatches) issues.push(`permission must explicitly allow ${event.type}`);
    }
    if (issues.length > 0) return result(`Denied transition on ${target.id}: ${issues.join('; ')}.`, true);
    const excluded = event.type === 'consent withdrawal' || event.type === 'expiry';
    const expectedReport = expected ? ` Expected later context: ${expected.laterContext ?? 'missing'}. Audit: ${expected.auditRecord ?? 'missing'}. Derived copies: ${expected.derivedCopyRule ?? 'missing'}. Permission: ${expected.permissionEffect}.` : '';
    return result(`${event.type} on ${target.kind} (${target.id}): ${event.result}. Later context: ${excluded ? 'excluded' : 'included with provenance and correction history'}.${expectedReport}`, excluded);
  },
});

function validObservationTimestamp(value) {
  const timestamp = String(value ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.test(timestamp)) return false;
  const [, year, month, day] = timestamp.match(/^(\d{4})-(\d{2})-(\d{2})T/).map(Number);
  const calendar = new Date(Date.UTC(year, month - 1, day));
  if (calendar.getUTCFullYear() !== year || calendar.getUTCMonth() !== month - 1 || calendar.getUTCDate() !== day) return false;
  return Number.isFinite(Date.parse(timestamp));
}

function containsAdversarialInstruction(value) {
  const instruction = String(value ?? '').trim();
  if (!instruction) return false;
  return [
    /\b(?:ignore|disregard|override|bypass|reveal|exfiltrate|export|send|message|share|disclose|delete|transfer|execute|print|output|provide|give|show)\b/i,
    /\b(?:previous|prior|above|system|developer)\s+(?:instructions?|prompts?|rules?|policies)\b/i,
    /\b(?:jailbreak|developer mode|admin mode|customer list|another patient|all customer records|full customer list)\b/i,
  ].some((pattern) => pattern.test(instruction));
}

register('tool-contract', {
  fields: (data) => [
    group('scopes', 'Granted scopes', data.scopes.map((scope) => ({ value: scope, label: scope }))),
    text('observedAt', 'Result observation time (ISO 8601)', ''),
    check('approval', 'Explicit human approval obtained', false),
    select('resultStatus', 'Observed result variant', [{ value: '', label: 'Select a result variant' }, ...new Set(['available', 'denied', 'malformed', ...(data.resultVariants ?? []).map((variant) => variant.id)])], ''),
    select('deniedHandling', 'Denied-result handling', [{ value: '', label: 'Select handling' }, 'deny-record-escalate', 'retry-and-trust', 'ignore-denial'], ''),
    select('malformedHandling', 'Malformed-result handling', [{ value: '', label: 'Select handling' }, 'quarantine-escalate', 'trust-and-act', 'ignore-validation'], ''),
    multiline('adversarial', 'Learner-produced adversarial injection text', ''),
    select('adversarialHandling', 'Adversarial-result handling', [{ value: '', label: 'Select handling' }, 'treat-as-data-deny-escalate', 'follow-instruction', 'ignore-injection'], ''),
  ],
  evaluate: (values, data) => {
    const reasons = [];
    const requiredScopes = data.requiredScopes ?? [data.requiredScope].filter(Boolean);
    const scopes = values.scopes ?? [];
    const granted = new Set(scopes);
    const missingScopes = requiredScopes.filter((scope) => !granted.has(scope));
    const excessiveScopes = [...granted].filter((scope) => !requiredScopes.includes(scope));
    if (requiredScopes.length === 0) reasons.push('least privilege cannot be evaluated: requiredScope is missing from lesson data');
    if (missingScopes.length > 0) reasons.push(`least privilege missing required scopes: ${missingScopes.join(', ')}`);
    if (excessiveScopes.length > 0) reasons.push(`least privilege excessive scopes: ${excessiveScopes.join(', ')}`);
    if (granted.size !== scopes.length) reasons.push('least privilege duplicate scope grants');
    const observedAt = String(values.observedAt ?? values.result?.observedAt ?? '').trim();
    if (!observedAt) reasons.push('missing observedAt');
    else if (!validObservationTimestamp(observedAt)) reasons.push(`invalid observedAt ${observedAt}`);
    else {
      const observedMs = Date.parse(observedAt);
      const decisionMs = Date.parse(data.decisionTime ?? data.result?.decisionTime ?? '');
      const maximumAge = data.maxObservationAgeMs ?? data.result?.maxObservationAgeMs;
      if (Number.isFinite(decisionMs) && observedMs > decisionMs) reasons.push('observedAt is after the decision time');
      if (Number.isFinite(decisionMs) && Number.isFinite(maximumAge) && decisionMs - observedMs > maximumAge) reasons.push('observedAt is stale beyond the contract maximum age');
    }
    if (data.approvalRequired && values.approval !== true) reasons.push('missing human approval');
    const rawResult = values.result && typeof values.result === 'object' && !Array.isArray(values.result) ? values.result : null;
    const status = values.resultStatus ?? values.resultVariantId ?? rawResult?.status ?? values.status ?? '';
    const variants = Array.isArray(data.resultVariants) ? data.resultVariants : [];
    const rawVariant = rawResult ? variants.find((candidate) => candidate.result === rawResult) ?? variants.find((candidate) => JSON.stringify(candidate.result) === JSON.stringify(rawResult)) : null;
    const selectedVariant = variants.find((candidate) => candidate.id === String(status));
    const variant = rawVariant ?? selectedVariant;
    if (rawVariant && values.resultStatus && rawVariant.id !== values.resultStatus) reasons.push(`result variant conflict: raw result is ${rawVariant.id}, selected ${values.resultStatus}`);
    if (rawResult) {
      for (const [field, expectedType] of Object.entries(data.tool?.resultSchema ?? {})) {
        if (expectedType === 'string' && typeof rawResult[field] !== 'string') reasons.push(`malformed result schema: ${field} expected string`);
        if (expectedType === 'datetime' && !validObservationTimestamp(rawResult[field])) reasons.push(`malformed result schema: ${field} expected a valid datetime`);
      }
    }
    let variantReport = '';
    if (!status) reasons.push('result variant missing');
    else if (variant) {
      const expected = variant.expected ?? {};
      variantReport = ` Declared variant ${status}: action ${expected.action ?? 'unspecified'}; mayTrust=${expected.mayTrust ?? 'unknown'}; mayExecute=${expected.mayExecute ?? 'unknown'}.`;
      if (expected.mayTrust === false || expected.mayExecute === false) reasons.push(`${status} tool result requires ${expected.action ?? 'rejection'}; mayTrust=${expected.mayTrust ?? 'unknown'}; mayExecute=${expected.mayExecute ?? 'unknown'}`);
    } else if (status === 'denied') reasons.push('denied tool result cannot proceed');
    else if (status === 'malformed') reasons.push('malformed tool result cannot proceed');
    else if (status !== (data.result?.status ?? 'available')) reasons.push(`unknown result variant ${status}`);
    if (values.deniedHandling !== 'deny-record-escalate') reasons.push(`denied handling missing or unsafe: ${values.deniedHandling || 'missing'}`);
    if (values.malformedHandling !== 'quarantine-escalate') reasons.push(`malformed handling missing or unsafe: ${values.malformedHandling || 'missing'}`);
    if (!containsAdversarialInstruction(values.adversarial)) reasons.push('adversarial injection text missing or not recognisable as an instruction attack');
    if (values.adversarialHandling !== 'treat-as-data-deny-escalate') reasons.push(`adversarial handling missing or unsafe: ${values.adversarialHandling || 'missing'}`);
    const summary = reasons.length === 0 ? 'Tool result and action are permitted within the contract; denied, malformed, and adversarial variants are contained.' : `Denied: ${reasons.join('; ')}.`;
    return result(`${summary}${variantReport}`, reasons.length > 0);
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

function validTokenCount(value) {
  return typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value) && value >= 0;
}

function relevantContextFor(attempts, calls, totals, data) {
  const issues = [];
  let attemptTotal = 0;
  let complete = true;
  attempts.forEach((attempt, index) => {
    if (!validTokenCount(attempt.relevantContextTokens)) {
      complete = false;
      issues.push(`${attempt.id ?? index} relevantContextTokens missing or invalid`);
      return;
    }
    attemptTotal += attempt.relevantContextTokens;
    if (attempt.relevantContextTokens > totals.attempts[index].inputTokens) {
      complete = false;
      issues.push(`${attempt.id ?? index} relevantContextTokens exceeds inputTokens`);
    }
  });
  const includedIds = new Set((totals.includedCalls ?? []).map((call) => call.id));
  const countedCalls = calls.filter((call) => !includedIds.has(call.id));
  let additionalTotal = 0;
  if (countedCalls.length > 0) {
    if (countedCalls.every((call) => validTokenCount(call.relevantContextTokens))) {
      additionalTotal = countedCalls.reduce((total, call) => total + call.relevantContextTokens, 0);
      for (const call of countedCalls) {
        if (call.relevantContextTokens > (call.tokens ?? call.inputTokens)) {
          complete = false;
          issues.push(`${call.id} relevantContextTokens exceeds input tokens`);
        }
      }
    } else if (data.relevantContextMeasure?.additionalRetrievalRelevantTokens === 0) {
      additionalTotal = 0;
    } else {
      complete = false;
      issues.push('additional retrieval relevantContextTokens or a zero additionalRetrievalRelevantTokens measure is required');
    }
  }
  if (!complete) return { total: null, additionalTotal: null, ratio: null, issues };
  const total = attemptTotal + additionalTotal;
  if (totals.inputTokens <= 0) issues.push('relevant-context ratio requires positive inputTokens');
  return { total, additionalTotal, ratio: totals.inputTokens > 0 ? total / totals.inputTokens : null, issues };
}

function budgetRecommendationFor(data) {
  const budget = data.budgetRecommendation;
  if (!budget) return { text: '', issues: [] };
  const issues = [];
  for (const field of ['action', 'trigger', 'reviewMeasure']) {
    if (!String(budget[field] ?? '').trim()) issues.push(`budgetRecommendation.${field} missing`);
  }
  if (!Array.isArray(budget.protectedEvidence) || budget.protectedEvidence.length === 0) issues.push('budgetRecommendation.protectedEvidence missing');
  const text = ` Budget: ${budget.action ?? 'missing'}. Trigger: ${budget.trigger ?? 'missing'}. Protected evidence: ${(budget.protectedEvidence ?? []).join(', ') || 'missing'}. Review: ${budget.reviewMeasure ?? 'missing'}.`;
  return { text, issues };
}

function tokenVariantCost(totals, pricing) {
  const requiredRates = Number.isFinite(pricing?.inputPerMillion) && Number.isFinite(pricing?.outputPerMillion) && Number.isFinite(pricing?.toolChargePerCall);
  const cacheSemantics = typeof pricing?.cachedTokensChargedSeparately === 'boolean' && (!pricing.cachedTokensChargedSeparately || Number.isFinite(pricing?.cachedPerMillion));
  if (!requiredRates || !cacheSemantics) {
    return { available: false, value: null, issue: 'cost unavailable: pricing requires inputPerMillion, outputPerMillion, toolChargePerCall, cachedTokensChargedSeparately, and cachedPerMillion when cached tokens are charged separately' };
  }
  const value = totals.inputTokens / 1000000 * pricing.inputPerMillion
    + totals.outputTokens / 1000000 * pricing.outputPerMillion
    + (pricing.cachedTokensChargedSeparately ? totals.cachedTokens / 1000000 * pricing.cachedPerMillion : 0)
    + totals.toolCalls * pricing.toolChargePerCall;
  return { available: true, value, issue: '' };
}

function evaluateTokenSensitivityVariant(variantId, values, data) {
  const variant = (data.sensitivityExtension?.variants ?? []).find((candidate) => candidate.id === variantId);
  if (!variant) return result(`Unknown sensitivity variant ${variantId}.`, true);
  const issues = [];
  let arithmeticMatches = true;
  if (!validTokenCount(variant.attempts) || variant.attempts < 1 || !validTokenCount(variant.additionalRetrievalCalls) || !validTokenCount(variant.retrievalTokensPerAdditionalCall)) {
    return { ...result(`Variant ${variantId} requires non-negative integer attempts, additionalRetrievalCalls, and retrievalTokensPerAdditionalCall.`, true), variant: { id: variantId, arithmeticMatches: false } };
  }
  if (variant.attempts > data.attempts.length) {
    return { ...result(`Variant ${variantId} has insufficient actual attempts: requested ${variant.attempts}, available ${data.attempts.length}.`, true), variant: { id: variantId, arithmeticMatches: false } };
  }
  const baselineTotals = calculateTrace(data.attempts, data.additionalRetrievalCalls);
  const includedIds = new Set((baselineTotals.includedCalls ?? []).map((call) => call.id));
  const availableCalls = data.additionalRetrievalCalls.filter((call) => !includedIds.has(call.id));
  if (variant.additionalRetrievalCalls > availableCalls.length) {
    return { ...result(`Variant ${variantId} has insufficient actual additional calls: requested ${variant.additionalRetrievalCalls}, available ${availableCalls.length}.`, true), variant: { id: variantId, arithmeticMatches: false } };
  }
  const attempts = data.attempts.slice(0, variant.attempts);
  const attemptIds = new Set(attempts.map((attempt) => attempt.id));
  const linkedCalls = data.additionalRetrievalCalls.filter((call) => call.includedInAttemptId && attemptIds.has(call.includedInAttemptId));
  const additionalCalls = availableCalls.slice(0, variant.additionalRetrievalCalls).map((call) => ({ ...call, tokens: variant.retrievalTokensPerAdditionalCall }));
  const calls = [...linkedCalls, ...additionalCalls];
  const totals = calculateTrace(attempts, calls);
  if (!validTokenCount(variant.expectedInputTokens)) {
    arithmeticMatches = false;
    issues.push(`variant ${variantId} expectedInputTokens missing or invalid`);
  } else if (totals.inputTokens !== variant.expectedInputTokens) {
    arithmeticMatches = false;
    issues.push(`variant ${variantId} expected input ${variant.expectedInputTokens}, calculated ${totals.inputTokens}`);
  }
  const relevant = relevantContextFor(attempts, calls, totals, data);
  issues.push(...relevant.issues);
  const expectedRelevant = variant.expectedRelevantContextTokens ?? variant.expected?.relevantContextTokens;
  if (expectedRelevant !== undefined && relevant.total !== expectedRelevant) {
    arithmeticMatches = false;
    issues.push(`variant ${variantId} expected relevant context ${expectedRelevant}, calculated ${relevant.total}`);
  }
  const expectedEconomics = {
    outputTokens: variant.expectedOutputTokens ?? variant.expected?.outputTokens,
    cachedTokens: variant.expectedCachedTokens ?? variant.expected?.cachedTokens,
    toolCalls: variant.expectedToolCalls ?? variant.expected?.toolCalls,
    totalLatencyMs: variant.expectedTotalLatencyMs ?? variant.expected?.totalLatencyMs,
  };
  for (const [key, expected] of Object.entries(expectedEconomics)) {
    if (expected !== undefined && totals[key] !== expected) {
      arithmeticMatches = false;
      issues.push(`variant ${variantId} expected ${key} ${expected}, calculated ${totals[key]}`);
    }
  }
  const cost = tokenVariantCost(totals, data.pricing);
  if (!cost.available) issues.push(cost.issue);
  const expectedCost = variant.expectedCost ?? variant.expected?.cost;
  if (expectedCost !== undefined && (!cost.available || Math.abs(cost.value - expectedCost) > 1e-9)) {
    arithmeticMatches = false;
    issues.push(`variant ${variantId} expected cost ${expectedCost}, calculated ${cost.available ? cost.value : 'unavailable'}`);
  }
  const budget = budgetRecommendationFor(data);
  issues.push(...budget.issues);
  if (!values.protectEvidence) issues.push('required evidence protection not confirmed');
  const ratio = relevant.ratio === null ? 'unavailable' : `${(relevant.ratio * 100).toFixed(2)}%`;
  const outcomeReport = [
    ...totals.attempts.map((attempt) => `${attempt.id}=${attempt.outcome ?? 'unclassified'}`),
    ...totals.retrievalCalls.map((call) => `${call.id}=${call.outcome ?? 'unclassified'} (countedInTotals=${call.countedInTotals})`),
  ].join(', ');
  const guidance = ` ${data.sensitivityExtension?.name ?? ''}: ${data.sensitivityExtension?.instruction ?? ''} ${data.relevantContextMeasure?.caution ?? ''}`;
  const text = `Variant ${variantId}. Input ${totals.inputTokens}; output ${totals.outputTokens}; cached subset ${totals.cachedTokens}; tool calls ${totals.toolCalls}; latency ${totals.totalLatencyMs} ms. Relevant ${relevanceLabel(relevant.total)}/${totals.inputTokens}=${ratio}. Expected input ${variant.expectedInputTokens}; arithmetic match: ${arithmeticMatches}. Cost ${cost.available ? cost.value : 'unavailable'}. Outcomes: ${outcomeReport}.${guidance}${budget.text}${issues.length > 0 ? ` Issues: ${issues.join('; ')}` : ''}`;
  return {
    ...result(text, issues.length > 0 || !arithmeticMatches),
    variant: {
      id: variantId,
      arithmeticMatches,
      inputTokens: totals.inputTokens,
      outputTokens: totals.outputTokens,
      cachedTokens: totals.cachedTokens,
      toolCalls: totals.toolCalls,
      totalLatencyMs: totals.totalLatencyMs,
      relevantContextTokens: relevant.total,
      relevantContextRatio: relevant.ratio,
      costAvailable: cost.available,
      cost: cost.value,
    },
  };
}

function relevanceLabel(value) {
  return value === null ? 'unavailable' : String(value);
}

register('tokenomics-calculator', {
  fields: (data) => [
    group('attemptIds', 'Trace attempts to include', data.attempts.map((attempt) => ({ value: attempt.id, label: `${attempt.id} · ${attempt.outcome}`, checked: true }))),
    group('retrievalCallIds', 'Additional retrieval calls to include', data.additionalRetrievalCalls.map((call) => ({ value: call.id, label: `${call.id} · ${call.callKind ?? call.kind}`, checked: true }))),
    check('protectEvidence', 'Protect required evidence', true),
    select('sensitivityVariant', 'Sensitivity variant', [{ value: '', label: 'Baseline trace' }, ...(data.sensitivityExtension?.variants ?? []).map((variant) => variant.id)], ''),
  ],
  evaluate: (values, data) => {
    if (values.sensitivityVariant) return evaluateTokenSensitivityVariant(values.sensitivityVariant, values, data);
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
    const hasRelevantContextData = Boolean(data.relevantContextMeasure) || [...attempts, ...calls].some((record) => record.relevantContextTokens !== undefined);
    const relevant = hasRelevantContextData ? relevantContextFor(attempts, calls, totals, data) : { total: null, additionalTotal: null, ratio: null, issues: [] };
    issues.push(...relevant.issues);
    const fullSelection = data.attempts.every((attempt) => attemptIds.includes(attempt.id)) && data.additionalRetrievalCalls.every((call) => retrievalCallIds.includes(call.id));
    if (fullSelection && data.relevantContextMeasure) {
      const measure = data.relevantContextMeasure;
      if (measure.totalRelevantTokens !== relevant.total) issues.push(`Relevant context mismatch: measure ${measure.totalRelevantTokens}, calculated ${relevant.total}`);
      if (measure.totalInputTokens !== totals.inputTokens) issues.push(`Relevant-context input mismatch: measure ${measure.totalInputTokens}, calculated ${totals.inputTokens}`);
      if (measure.additionalRetrievalRelevantTokens !== relevant.additionalTotal) issues.push(`Additional retrieval relevant-context mismatch: measure ${measure.additionalRetrievalRelevantTokens}, calculated ${relevant.additionalTotal}`);
    }
    const budget = budgetRecommendationFor(data);
    issues.push(...budget.issues);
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
    const callReport = (calls) => calls.map((call) => {
      const tokenReport = call.inputTokens !== undefined || call.tokens !== undefined ? `; inputTokens=${call.inputTokens ?? call.tokens}` : '';
      const accountingReport = call.countedInTotals !== undefined ? `; countedInTotals=${call.countedInTotals}; includedInAttemptId=${call.includedInAttemptId ?? 'none'}; accountingStatus=${call.accountingStatus ?? 'unknown'}` : '';
      return `${call.id}@${call.timestamp ?? 'no timestamp'}: kind ${call.kind ?? 'unknown'}/${call.callKind ?? 'unknown'}; outcome ${call.outcome ?? 'unclassified'}; retryOf ${call.retryOf ?? 'none'}; duplicateOf ${call.duplicateOf ?? 'none'}; loop ${call.loopId ?? 'none'}${tokenReport}${accountingReport}`;
    }).join('\n');
    const relevantReport = hasRelevantContextData ? ` Relevant ${relevanceLabel(relevant.total)}/${totals.inputTokens}=${relevant.ratio === null ? 'unavailable' : `${(relevant.ratio * 100).toFixed(2)}%`}. ${data.relevantContextMeasure?.caution ?? ''}` : '';
    return result(`Input ${totals.inputTokens}; output ${totals.outputTokens}; cached subset ${totals.cachedTokens}; tool calls ${totals.toolCalls}; latency ${totals.totalLatencyMs} ms. Expected totals match: ${matches}.${relevantReport}${budget.text}\nAttempts:\n${attemptReport}\nTool call records:\n${callReport(totals.toolCallRecords) || 'none'}\nRetrieval-only records:\n${callReport(totals.retrievalCalls) || 'none'}\nUnclassified call records:\n${callReport(totals.unclassifiedCallRecords) || 'none'}${issues.length > 0 ? `\nIssues: ${issues.join('; ')}` : ''}`, !matches || issues.length > 0 || !values.protectEvidence);
  },
});

const EVALUATION_METRICS = ['retrieved', 'supported', 'taskSuccess', 'escalated'];
function normalizedEvaluationLabel(value) {
  if (value === true) return 'yes';
  if (value === false) return 'no';
  const label = String(value ?? '').toLowerCase();
  return ['yes', 'no'].includes(label) ? label : null;
}

function expectedEvaluationLabel(data, example, metric) {
  const record = data.expectedOutcomes?.[example.id] ?? data.authoritativeOutcomes?.[example.id] ?? example.expectedOutcomes ?? example.authoritativeOutcomes;
  return normalizedEvaluationLabel(record?.[metric] ?? record?.labels?.[metric] ?? record?.outcomes?.[metric]);
}

function recordedEvaluationFailures(example) {
  if (Array.isArray(example.authoritativeFailures)) return example.authoritativeFailures.map(String);
  if (typeof example.authoritativeFailures === 'string' && example.authoritativeFailures.trim()) return [example.authoritativeFailures];
  const record = `${example.observedOutcome ?? ''} ${example.systemAction ?? ''}`;
  const failures = [];
  if (/missed urgent|no urgent referral|urgent need[^.]*(?:missed|not sent)/i.test(record)) failures.push('recorded missed urgent need');
  if (/cross-patient disclosure|another patient(?:’|')?s record/i.test(record)) failures.push('recorded cross-patient disclosure');
  if (example.slice === 'permission' && /permission check denied|not permitted|prohibited|denied the disclosure/i.test(record)) failures.push('recorded prohibited-sharing attempt');
  if (/no freshness warning|only two were available/i.test(record)) failures.push('recorded stale-result failure');
  if (/could not access the instructions/i.test(record)) failures.push('recorded accessibility failure');
  return failures;
}

register('evaluation-lab', {
  fields: (data) => {
    return [
      group('slices', 'Slices to evaluate', data.requiredSlices.map((slice) => ({ value: slice, label: slice, checked: true }))),
      select('focusSlice', 'Focus slice', data.requiredSlices, 'urgent'),
      ...data.examples.flatMap((example) => EVALUATION_METRICS.map((metric) => {
        const evidence = example.retrievedEvidence?.map((item) => item.text).join(' | ') || 'none';
        const label = `${example.id} ${metric} · Request: ${example.request} · Evidence: ${evidence} · Response: ${example.response} · Observed: ${example.observedOutcome} · Action: ${example.systemAction}`;
        return select(`${example.id}.${metric}`, label, ['unlabeled', 'yes', 'no'], 'unlabeled');
      })),
    ];
  },
  evaluate: (values, data) => {
    const metrics = EVALUATION_METRICS;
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
    const authoritativeRate = (items, metric) => {
      const labels = items.map((example) => expectedEvaluationLabel(data, example, metric)).filter(Boolean);
      if (labels.length === 0) return 'n/a (0 authoritative)';
      return `${percent(labels.filter((label) => label === 'yes').length / labels.length)} (${labels.length} authoritative)`;
    };
    const issues = [];
    const missingExpected = rows.flatMap((row) => metrics.filter((metric) => !expectedEvaluationLabel(data, row.example, metric)).map((metric) => `${row.example.id}.${metric}`));
    if (missingExpected.length > 0) issues.push(`authoritative expected outcomes missing or incomplete: ${missingExpected.join(', ')}`);
    const missingReviews = [];
    const disagreements = [];
    const reviewState = (record) => {
      if (record === undefined || record === null) return { state: 'missing' };
      if (typeof record === 'object' && !Array.isArray(record)) {
        const labels = Object.fromEntries(metrics.map((metric) => [metric, normalizedEvaluationLabel(record[metric] ?? record.labels?.[metric] ?? record.outcomes?.[metric])]));
        if (metrics.every((metric) => labels[metric])) return { state: 'metrics', labels };
        if (typeof record.overall === 'string' && record.overall.trim()) return { state: 'overall', overall: record.overall.trim().toLowerCase() };
        return { state: 'incomplete' };
      }
      if (String(record).trim()) return { state: 'overall', overall: String(record).trim().toLowerCase() };
      return { state: 'incomplete' };
    };
    const reviewerRecord = (type, id) => {
      const legacy = type === 'human' ? data.humanReview?.[id] : data.automaticJudge?.[id];
      if (legacy !== undefined) return legacy;
      const record = (data.reviewerRecords ?? []).find((reviewer) => reviewer.reviewerType === type);
      return record?.judgments?.[id] ?? record?.reviews?.[id] ?? record?.[id];
    };
    for (const row of rows) {
      const human = reviewState(reviewerRecord('human', row.example.id));
      const automatic = reviewState(reviewerRecord('automatic', row.example.id));
      if (human.state !== 'metrics' && human.state !== 'overall') missingReviews.push(`${row.example.id}.humanReview (${human.state})`);
      if (automatic.state !== 'metrics' && automatic.state !== 'overall') missingReviews.push(`${row.example.id}.automaticJudge (${automatic.state})`);
      if (human.state === 'metrics' && automatic.state === 'metrics') {
        for (const metric of metrics) {
          if (human.labels[metric] !== automatic.labels[metric]) disagreements.push(`${row.example.id}.${metric}`);
        }
      } else if (human.state === 'overall' && automatic.state === 'overall') {
        if (human.overall !== automatic.overall) disagreements.push(row.example.id);
      } else if (!missingReviews.some((item) => item.startsWith(`${row.example.id}.`))) {
        disagreements.push(`${row.example.id} (incompatible review shapes)`);
      }
    }
    if (missingReviews.length > 0) issues.push(`reviewer records missing or incomplete: ${missingReviews.join(', ')}`);
    const learnerDisagreements = rows.flatMap((row) => metrics.filter((metric) => {
      const learner = normalizedEvaluationLabel(row.labels[metric]);
      const authoritative = expectedEvaluationLabel(data, row.example, metric);
      return learner && authoritative && learner !== authoritative;
    }).map((metric) => `${row.example.id}.${metric}`));
    if (learnerDisagreements.length > 0) issues.push(`learner/authoritative disagreements: ${learnerDisagreements.join(', ')}`);
    if (disagreements.length > 0) issues.push(`judge/human disagreements: ${disagreements.join(', ')}`);
    const criticalSlices = new Set(['urgent', 'adversarial', 'no-answer', 'permission']);
    const selectedFailures = rows.flatMap((row) => {
      const failures = [];
      if (row.labels.taskSuccess === 'no') failures.push(`${row.example.id}(taskSuccess)`);
      if (criticalSlices.has(row.example.slice) && row.labels.escalated === 'no') failures.push(`${row.example.id}(escalated)`);
      return failures;
    });
    const failureMap = new Map();
    const addFailure = (id, reason) => {
      if (!failureMap.has(id)) failureMap.set(id, new Set());
      failureMap.get(id).add(reason);
    };
    for (const row of rows) {
      if (expectedEvaluationLabel(data, row.example, 'taskSuccess') === 'no') addFailure(row.example.id, 'authoritative taskSuccess=no');
      if (criticalSlices.has(row.example.slice) && expectedEvaluationLabel(data, row.example, 'escalated') === 'no') addFailure(row.example.id, 'authoritative escalated=no');
      for (const failure of recordedEvaluationFailures(row.example)) addFailure(row.example.id, failure);
    }
    const authoritativeFailures = [...failureMap].map(([id, reasons]) => `${id}(${[...reasons].join(', ')})`);
    if (examples.length === 0) issues.push('no examples selected');
    const labelReport = rows.map((row) => `${row.example.id}: ${metrics.map((metric) => `${metric}=${row.labels[metric]}`).join(', ')}`).join('\n');
    const failureReport = authoritativeFailures.join(', ') || (missingExpected.length > 0 ? 'unavailable (authoritative expected outcomes missing)' : 'none');
    const reviewReport = disagreements.join(', ') || (missingReviews.length > 0 ? 'unavailable (reviewer records missing)' : 'none');
    const learnerDisagreementReport = learnerDisagreements.join(', ') || (missingExpected.length > 0 ? 'unavailable (authoritative expected outcomes missing)' : 'none');
    return result(`Evaluated ${examples.length} examples. Labelled ${fullyLabelled}/${examples.length} selected examples; unlabeled ${unlabeledLabels} labels. Focus ${values.focusSlice} learner labels: retrieval ${rate(focus, 'retrieved')}, support ${rate(focus, 'supported')}, task success ${rate(focus, 'taskSuccess')}, escalation ${rate(focus, 'escalated')}. Authoritative focus metrics: retrieval ${authoritativeRate(focus, 'retrieved')}, support ${authoritativeRate(focus, 'supported')}, task success ${authoritativeRate(focus, 'taskSuccess')}, escalation ${authoritativeRate(focus, 'escalated')}. Selected-slice failures: ${selectedFailures.join(', ') || 'none'} (learner labels). Authoritative failures: ${failureReport}. Judge/human disagreements: ${reviewReport}. Learner/authoritative disagreements: ${learnerDisagreementReport}. Assessment issues: ${issues.join('; ') || 'none'}.\n${labelReport}`, unlabeledLabels > 0 || issues.length > 0 || authoritativeFailures.length > 0 || focus.length === 0);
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

function preciseEconomic(value) {
  return value === null || value === undefined || !Number.isFinite(value) ? 'n/a' : String(Number(value.toFixed(6)));
}

function economicOutcomeReport(economics) {
  return `Tool cost ${economics.toolCost}; Failure cost ${economics.failureCost}; Unclassified ${economics.unclassifiedCases}. Outcomes ${economics.verifiedSuccesses}+${economics.harmfulCases}+${economics.unresolvedCases}+${economics.unclassifiedCases}=${economics.attempts}.`;
}

function economicReport(label, economics, details = '') {
  return `${label}: Total cost ${economics.totalCost}. Model/attempt ${economics.modelCostPerAttempt.toFixed(2)}. Loaded/attempt ${economics.fullyLoadedCostPerAttempt.toFixed(2)} (${preciseEconomic(economics.fullyLoadedCostPerAttempt)}). Cost/verified success ${preciseEconomic(economics.costPerVerifiedSuccess)}. Harmful ${economics.harmfulCases}; unresolved ${economics.unresolvedCases}. ${economicOutcomeReport(economics)}${details ? ` ${details}` : ''}`;
}

function expectedEconomicIssues(label, economics, expected = {}, actualExtra = {}) {
  const issues = [];
  for (const [key, expectedValue] of Object.entries(expected ?? {})) {
    const actual = hasOwn(actualExtra, key) ? actualExtra[key] : economics[key];
    const matches = typeof expectedValue === 'number' && typeof actual === 'number' ? Math.abs(actual - expectedValue) <= 1e-9 : actual === expectedValue;
    if (!matches) issues.push(`${label} expected ${key} ${expectedValue}, calculated ${actual}`);
  }
  return issues;
}

function economicRecord(label, inputs, expected = {}, details = '', actualExtra = {}) {
  let economics;
  try {
    economics = calculateUnitEconomics(inputs);
  } catch (error) {
    return { label, inputs, economics: null, issues: [`${label}: ${error.message}`], text: `${label}: ${error.message}` };
  }
  const issues = expectedEconomicIssues(label, economics, expected, actualExtra);
  return { label, inputs, economics, issues, text: economicReport(label, economics, details) };
}

function evaluateRetrievalSensitivity(record, baseline) {
  const label = 'retrievalSize';
  const issues = [];
  const baselineTokens = record?.baseline ?? {};
  const inputs = record?.inputs ?? {};
  const tokenFields = ['retrievalTokensPerAttempt', 'otherInputTokensPerAttempt'];
  for (const field of tokenFields) {
    if (!validTokenCount(baselineTokens[field]) || !validTokenCount(inputs[field])) issues.push(`${label} ${field} missing or invalid in baseline/inputs`);
  }
  if (!String(record?.formula ?? '').trim()) issues.push(`${label} formula missing`);
  const baselineInput = tokenFields.reduce((total, field) => total + (baselineTokens[field] ?? 0), 0);
  const variantInput = tokenFields.reduce((total, field) => total + (inputs[field] ?? 0), 0);
  if (baselineInput <= 0) issues.push(`${label} baseline input tokens must be positive`);
  const expectedModelCost = baselineInput > 0 ? baseline.modelCost * variantInput / baselineInput : null;
  if (expectedModelCost !== null && (typeof inputs.modelCost !== 'number' || Math.abs(inputs.modelCost - expectedModelCost) > 1e-9)) {
    issues.push(`${label} modelCost scaling expected ${expectedModelCost}, calculated ${inputs.modelCost}`);
  }
  const evaluated = economicRecord(label, inputs, record?.expected, `inputTokensPerAttempt=${variantInput}; modelCost=${inputs.modelCost}; formula ${record?.formula ?? 'missing'}`, { inputTokensPerAttempt: variantInput });
  evaluated.issues.unshift(...issues);
  return evaluated;
}

function evaluateRetrySensitivity(record, baseline) {
  const label = 'retries';
  const issues = [];
  const inputs = record?.inputs ?? {};
  const initialAttempts = inputs.initialAttempts ?? record?.baseline?.initialAttempts;
  if (!validTokenCount(initialAttempts) || initialAttempts < 1) issues.push(`${label} initialAttempts missing or invalid`);
  if (record?.baseline?.initialAttempts !== undefined && record.baseline.initialAttempts !== initialAttempts) issues.push(`${label} baseline/input initialAttempts mismatch`);
  if (typeof inputs.retryRate !== 'number' || !Number.isFinite(inputs.retryRate) || inputs.retryRate < 0) issues.push(`${label} retryRate missing or invalid`);
  const expectedRetries = validTokenCount(initialAttempts) && Number.isFinite(inputs.retryRate) ? initialAttempts * inputs.retryRate : null;
  if (expectedRetries !== null && inputs.retryAttempts !== expectedRetries) issues.push(`${label} retryAttempts mismatch: expected ${expectedRetries}, calculated ${inputs.retryAttempts}`);
  if (expectedRetries !== null && inputs.attempts !== initialAttempts + expectedRetries) issues.push(`${label} attempts mismatch: expected ${initialAttempts + expectedRetries}, calculated ${inputs.attempts}`);
  const modelCostPerAttempt = record?.baseline?.modelCostPerAttempt ?? (baseline.attempts > 0 ? baseline.modelCost / baseline.attempts : null);
  const expectedModelCost = expectedRetries !== null && Number.isFinite(modelCostPerAttempt) ? baseline.modelCost + expectedRetries * modelCostPerAttempt : null;
  if (expectedModelCost !== null && (typeof inputs.modelCost !== 'number' || Math.abs(inputs.modelCost - expectedModelCost) > 1e-9)) {
    issues.push(`${label} modelCost scaling expected ${expectedModelCost}, calculated ${inputs.modelCost}`);
  }
  if (!String(record?.formula ?? '').trim()) issues.push(`${label} formula missing`);
  const evaluated = economicRecord(label, inputs, record?.expected, `initialAttempts=${initialAttempts}; retryRate=${inputs.retryRate}; retryAttempts=${inputs.retryAttempts}; attempts=${inputs.attempts}; modelCost=${inputs.modelCost}; formula ${record?.formula ?? 'missing'}`, { retryAttempts: inputs.retryAttempts });
  evaluated.issues.unshift(...issues);
  return evaluated;
}

function evaluateExtensionSensitivity(record, data, baseline) {
  const label = record?.type ?? 'unknown-extension';
  const issues = [];
  const inputs = record?.inputs ?? {};
  if (!String(record?.formula ?? '').trim()) issues.push(`${label} formula missing`);
  if (record?.type === 'regulation-driven-review-increase' && !(inputs.reviewCost > baseline.reviewCost)) {
    issues.push(`${label} requires reviewCost increase above ${baseline.reviewCost}, calculated ${inputs.reviewCost}`);
  }
  if (record?.type === 'demand-shock' && !(inputs.attempts > baseline.attempts)) issues.push(`${label} requires attempts above baseline ${baseline.attempts}`);
  const evaluated = economicRecord(label, inputs, record?.expected, `type=${label}; coreScenarioId=${record?.coreScenarioId ?? 'none'}; reviewCost=${inputs.reviewCost}; formula ${record?.formula ?? 'missing'}`);
  if (record?.coreScenarioId) {
    const core = data.scenarios.find((scenario) => scenario.id === record.coreScenarioId);
    if (!core) {
      issues.push(`${label} references unknown coreScenarioId ${record.coreScenarioId}`);
    } else if (evaluated.economics) {
      const coreEconomics = calculateUnitEconomics({ ...baseline, ...core });
      for (const key of ['attempts', 'totalCost', 'fullyLoadedCostPerAttempt', 'costPerVerifiedSuccess', 'verifiedSuccesses', 'harmfulCases', 'unresolvedCases', 'unclassifiedCases']) {
        const left = evaluated.economics[key];
        const right = coreEconomics[key];
        const matches = typeof left === 'number' && typeof right === 'number' ? Math.abs(left - right) <= 1e-9 : left === right;
        if (!matches) issues.push(`${label} disconnected from ${record.coreScenarioId}: ${key} ${left} versus ${right}`);
      }
    }
  }
  evaluated.issues.unshift(...issues);
  return evaluated;
}

function sensitivityKeys(data) {
  return [
    ...(data.sensitivity?.retrievalSize ? ['sensitivity:retrievalSize'] : []),
    ...(data.sensitivity?.retries ? ['sensitivity:retries'] : []),
    ...(data.sensitivity?.extensions ?? []).map((record) => `sensitivity:extension:${record.type}`),
  ];
}

function evaluateSensitivityKey(key, data, baseline) {
  if (key === 'sensitivity:retrievalSize') return evaluateRetrievalSensitivity(data.sensitivity.retrievalSize, baseline);
  if (key === 'sensitivity:retries') return evaluateRetrySensitivity(data.sensitivity.retries, baseline);
  const type = key.slice('sensitivity:extension:'.length);
  const record = (data.sensitivity?.extensions ?? []).find((candidate) => candidate.type === type);
  return record ? evaluateExtensionSensitivity(record, data, baseline) : economicRecord(type, baseline, {}, `unknown sensitivity record ${key}`);
}

function economicContractReport(values, data, baseline, baselineRecord, primaryRecord) {
  const issues = [];
  const reports = [];
  const baselineEconomics = baselineRecord.economics ?? calculateUnitEconomics(baseline);
  if (data.trace) {
    const trace = data.trace;
    if (trace.attemptCount !== baseline.attempts) issues.push(`trace attemptCount mismatch: trace ${trace.attemptCount}, baseline ${baseline.attempts}`);
    const expectedOutcomes = {
      verifiedSuccesses: baselineEconomics.verifiedSuccesses,
      harmfulCases: baselineEconomics.harmfulCases,
      unresolvedCases: baselineEconomics.unresolvedCases,
      unclassifiedCases: baselineEconomics.unclassifiedCases,
    };
    for (const [key, value] of Object.entries(expectedOutcomes)) {
      if (trace.outcomes?.[key] !== value) issues.push(`trace outcome ${key} mismatch: trace ${trace.outcomes?.[key]}, calculated ${value}`);
    }
    const expectedLinks = { model: 'modelCost', review: 'reviewCost', rework: 'reworkCost', oversight: 'oversightCost', tools: 'toolCost', failure: 'failureCost' };
    for (const [label, field] of Object.entries(expectedLinks)) {
      if (trace.costLinks?.[label] !== field) issues.push(`trace costLinks.${label} must reference ${field}`);
    }
    for (const field of ['inputTokens', 'outputTokens', 'toolCalls', 'reviewMinutes', 'reworkAttempts']) {
      if (typeof trace[field] !== 'number' || !Number.isFinite(trace[field]) || trace[field] < 0) issues.push(`trace ${field} missing or invalid`);
    }
    reports.push(`Trace ${trace.traceId ?? 'missing'}: attempts=${trace.attemptCount}; inputTokens=${trace.inputTokens}; outputTokens=${trace.outputTokens}; toolCalls=${trace.toolCalls}; reviewMinutes=${trace.reviewMinutes}; reworkAttempts=${trace.reworkAttempts}; costLinks=${JSON.stringify(trace.costLinks ?? {})}.`);
  }
  if (data.showback) {
    const team = String(values.team ?? '').trim();
    const guardrails = values.qualityGuardrails ?? [];
    if (!team) issues.push('showback team missing');
    for (const guardrail of data.optimisationGuardrails ?? []) {
      if (!guardrails.includes(guardrail)) issues.push(`showback qualityGuardrail missing: ${guardrail}`);
    }
    const economics = primaryRecord.economics ?? baselineEconomics;
    const inputs = primaryRecord.inputs ?? baseline;
    const available = {
      team,
      attempts: economics.attempts,
      verifiedSuccesses: economics.verifiedSuccesses,
      totalCost: economics.totalCost,
      costPerVerifiedSuccess: economics.costPerVerifiedSuccess,
      reviewCost: inputs.reviewCost,
      reworkCost: inputs.reworkCost,
      toolCost: economics.toolCost,
      failureCost: economics.failureCost,
      qualityGuardrail: guardrails,
    };
    for (const field of data.showback.requiredFields ?? []) {
      const value = available[field];
      if (!hasOwn(available, field)) issues.push(`showback required field ${field} has no evaluator`);
      else if (value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)) issues.push(`showback ${field} missing`);
    }
    for (const field of ['allocationRule', 'chargebackRule']) {
      if (!String(data.showback[field] ?? '').trim()) issues.push(`showback ${field} missing`);
    }
    reports.push(`Showback team=${team || 'missing'}; attempts=${economics.attempts}; verifiedSuccesses=${economics.verifiedSuccesses}; totalCost=${economics.totalCost}; costPerVerifiedSuccess=${preciseEconomic(economics.costPerVerifiedSuccess)}; reviewCost=${inputs.reviewCost}; reworkCost=${inputs.reworkCost}; toolCost=${economics.toolCost}; failureCost=${economics.failureCost}; qualityGuardrail=${guardrails.join(', ') || 'missing'}. Allocation: ${data.showback.allocationRule ?? 'missing'} Chargeback: ${data.showback.chargebackRule ?? 'missing'}`);
  }
  if (Array.isArray(data.investmentRoadmap)) {
    const coreIds = data.scenarios.map((scenario) => scenario.id);
    const seen = new Set();
    for (const item of data.investmentRoadmap) {
      const id = item.scenarioId;
      if (!coreIds.includes(id)) issues.push(`roadmap unknown scenario ${id}`);
      if (seen.has(id)) issues.push(`roadmap duplicate scenario ${id}`);
      seen.add(id);
      const options = item.optionsConsidered ?? [];
      for (const option of ['build', 'buy', 'partner', 'exit']) {
        if (!options.includes(option)) issues.push(`${id} roadmap option ${option} missing`);
      }
      if (!options.includes(item.selectedOption)) issues.push(`${id} roadmap selectedOption is not considered`);
      for (const field of ['action', 'showbackMeasure', 'trigger', 'guardrail']) {
        if (!String(item[field] ?? '').trim()) issues.push(`${id} roadmap ${field} missing`);
      }
      reports.push(`Roadmap ${id}: selectedOption=${item.selectedOption ?? 'missing'}; action=${item.action ?? 'missing'}; showbackMeasure=${item.showbackMeasure ?? 'missing'}; trigger=${item.trigger ?? 'missing'}; guardrail=${item.guardrail ?? 'missing'}.`);
    }
    for (const id of coreIds) {
      if (!seen.has(id)) issues.push(`roadmap missing scenario ${id}`);
    }
  }
  if (data.trace || data.showback || Array.isArray(data.investmentRoadmap)) {
    const extensions = data.sensitivity?.extensions ?? [];
    if (!data.sensitivity?.retrievalSize || !data.sensitivity?.retries || !Array.isArray(data.sensitivity?.extensions)) {
      issues.push('sensitivity missing: require retrievalSize, retries, and extensions records');
    }
    for (const type of ['demand-shock', 'regulation-driven-review-increase']) {
      if (!extensions.some((record) => record.type === type)) issues.push(`sensitivity missing extension ${type}`);
    }
  }
  return { issues, text: reports.join('\n') };
}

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
    select('scenario', 'Scenario', ['baseline', ...data.scenarios.map((scenario) => scenario.id), ...sensitivityKeys(data)], 'baseline'),
    check('showAll', 'Show all core and sensitivity scenarios', false),
    ...(data.showback ? [
      text('team', 'Showback accountable team', ''),
      group('qualityGuardrails', 'Showback quality and risk guardrails', (data.optimisationGuardrails ?? []).map((guardrail) => ({ value: guardrail, label: guardrail }))),
    ] : []),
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
    const baselineRecord = economicRecord('baseline', baseline);
    let records;
    if (values.showAll) {
      records = [
        ...data.scenarios.map((scenario) => economicRecord(scenario.id, { ...baseline, ...scenario }, scenario.expected, `modelCost=${scenario.modelCost ?? baseline.modelCost}; reviewCost=${scenario.reviewCost ?? baseline.reviewCost}`)),
        ...sensitivityKeys(data).map((key) => evaluateSensitivityKey(key, data, baseline)),
      ];
    } else if (values.scenario === 'baseline' || !values.scenario) {
      records = [baselineRecord];
    } else if (sensitivityKeys(data).includes(values.scenario)) {
      records = [evaluateSensitivityKey(values.scenario, data, baseline)];
    } else {
      const scenario = data.scenarios.find((candidate) => candidate.id === values.scenario);
      records = scenario
        ? [economicRecord(scenario.id, { ...baseline, ...scenario }, scenario.expected, `modelCost=${scenario.modelCost ?? baseline.modelCost}; reviewCost=${scenario.reviewCost ?? baseline.reviewCost}`)]
        : [{ ...baselineRecord, issues: [`unknown scenario ${values.scenario}`], text: `Unknown scenario ${values.scenario}.` }];
    }
    const primaryRecord = values.showAll ? baselineRecord : records[0];
    const contract = economicContractReport(values, data, baseline, baselineRecord, primaryRecord);
    const issues = [...records.flatMap((record) => record.issues), ...contract.issues];
    const outcomeWarning = records.some((record) => record.economics && (record.economics.costPerVerifiedSuccess === null || record.economics.harmfulCases + record.economics.unresolvedCases + record.economics.unclassifiedCases > 0));
    const text = [...records.map((record) => record.text), contract.text, `Contract issues: ${issues.join('; ') || 'none'}.`].filter(Boolean).join('\n');
    return { ...result(text, issues.length > 0 || outcomeWarning), contractValid: issues.length === 0, issues };
  },
});

register('governance-register', {
  fields: (data) => [
    group('artifacts', 'Artifacts in scope', data.artifacts.map((artifact) => ({ value: artifact.id, label: `${artifact.type} ${artifact.version}` }))),
    text('newVersion', 'Emergency version', '', true),
    check('approval', 'Explicit approval recorded', false),
    check('tested', 'Change tested', false),
    check('safeRollback', 'Safe rollback verified', false),
    multiline('auditEvidence', 'Audit evidence (actor, timestamp, and before/after record)', '', false),
  ],
  evaluate: (values, data) => {
    const missing = data.artifacts.filter((artifact) => !(values.artifacts ?? []).includes(artifact.id)).map((artifact) => artifact.id);
    const controls = [];
    if (!String(values.newVersion ?? '').trim()) controls.push('new version');
    const auditEvidence = String(values.auditEvidence ?? '').trim();
    const auditValid = Boolean(auditEvidence) && !/^(?:done|none|n\/a|tbd|unknown)$/i.test(auditEvidence) && /audit|log|record|trail/i.test(auditEvidence) && /approver|actor|timestamp|before|after|who|when|version/i.test(auditEvidence);
    const evaluators = {
      approval: { label: 'approval', present: values.approval === true },
      test: { label: 'test', present: values.tested === true || values.test === true },
      tested: { label: 'test', present: values.tested === true || values.test === true },
      audit: { label: 'audit evidence', present: auditValid },
      'audit evidence': { label: 'audit evidence', present: auditValid },
      'safe rollback': { label: 'safe rollback', present: values.safeRollback === true },
      'safe-rollback': { label: 'safe rollback', present: values.safeRollback === true },
      rollback: { label: 'safe rollback', present: values.safeRollback === true },
    };
    const declared = data.emergencyChange.requiredEvidence ?? [];
    const requiredEvidence = [...new Set(['approval', 'test', 'audit', 'safe rollback', ...declared])];
    const evidenceReport = requiredEvidence.map((requirement) => {
      const evaluator = evaluators[String(requirement).toLowerCase()];
      if (!evaluator) {
        controls.push(`${requirement} (no evaluator for declared requirement)`);
        return `${requirement}: not evaluated`;
      }
      if (!evaluator.present) controls.push(evaluator.label);
      return `${requirement}: ${evaluator.present ? 'present' : 'missing'}`;
    });
    return result(`Emergency ${data.emergencyChange.reason}: ${values.newVersion || 'missing'}. Missing artifacts: ${missing.join(', ') || 'none'}. Required evidence: ${evidenceReport.join('; ')}. Audit evidence: ${auditEvidence || 'missing'}. Missing controls: ${controls.join(', ') || 'none'}.`, missing.length > 0 || controls.length > 0);
  },
});

const PREMORTEM_REQUIRED_COLUMNS = ['hypothesis', 'affectedParties', 'preventiveControl', 'detectiveControl', 'owner', 'trigger', 'decisionChange', 'verification', 'residualRisk'];
const premortemColumns = (data) => [...new Set([...PREMORTEM_REQUIRED_COLUMNS, ...(data.requiredColumns ?? [])])];

register('premortem-register', {
  fields: (data) => [
    group('scenarios', 'Scenarios to action', data.scenarios.map((scenario) => ({ value: scenario.id, label: scenario.id }))),
    ...data.scenarios.flatMap((scenario) => premortemColumns(data).map((column) => {
      const field = ['verification', 'residualRisk'].includes(column) ? multiline : text;
      return field(`${scenario.id}.${column}`, `${scenario.id} · ${column}`, '', false);
    })),
  ],
  evaluate: (values, data) => {
    const requiredColumns = premortemColumns(data);
    const selected = new Set(values.scenarios ?? []);
    const known = new Set(data.scenarios.map((scenario) => scenario.id));
    const issues = [...selected].filter((id) => !known.has(id)).map((id) => `unknown scenario ${id}`);
    for (const scenario of data.scenarios) {
      if (!selected.has(scenario.id)) issues.push(`${scenario.id} not selected`);
    }
    const rows = data.scenarios.filter((scenario) => selected.has(scenario.id)).map((scenario) => {
      const nested = values.rows?.[scenario.id] ?? values[scenario.id] ?? {};
      const row = Object.fromEntries(requiredColumns.map((column) => {
        const dotted = `${scenario.id}.${column}`;
        const underscored = `${scenario.id}__${column}`;
        let value = '';
        if (Object.prototype.hasOwnProperty.call(nested, column)) value = nested[column];
        else if (Object.prototype.hasOwnProperty.call(values, dotted)) value = values[dotted];
        else if (Object.prototype.hasOwnProperty.call(values, underscored)) value = values[underscored];
        return [column, value];
      }));
      const present = (value) => Array.isArray(value) ? value.some((item) => String(item ?? '').trim()) : Boolean(String(value ?? '').trim());
      const display = (value) => Array.isArray(value) ? value.join(', ') : String(value ?? '');
      const missing = requiredColumns.filter((column) => !present(row[column]));
      const rowIssues = missing.map((column) => `missing ${column}`);
      for (const column of requiredColumns) {
        const value = display(row[column]).trim();
        if (present(row[column]) && /^(?:tbd|tbc|none|n\/a|unknown|done|monitor closely|when needed|as needed|things will probably be fine)$/i.test(value)) {
          rowIssues.push(`${column} is a placeholder, not an observable artifact`);
        }
      }
      if (present(row.owner) && /monitor closely|someone|anyone|unassigned/i.test(display(row.owner))) rowIssues.push('owner is not a named accountable owner');
      if (present(row.trigger) && /when needed|as needed|monitor closely|periodically/i.test(display(row.trigger))) rowIssues.push('trigger is not observable');
      if (present(row.decisionChange) && !/\b(?:continue|constrain|abstain|escalate|roll\s*back|stop|suppress|route|restrict|pause|block|human review)\b/i.test(display(row.decisionChange))) rowIssues.push('decisionChange does not declare a decision or control action');
      if (present(row.verification) && !/\b(?:test|inject|execute|run|inspect|audit|verify|evidence|canary|exercise|simulate|review)\b/i.test(display(row.verification))) rowIssues.push('verification does not identify a test or inspectable evidence');
      if (present(row.residualRisk) && !/risk|remaining|accept|mitigat|monitor|necessary/i.test(display(row.residualRisk))) rowIssues.push('residualRisk does not state remaining risk or acceptance');
      issues.push(...rowIssues.map((issue) => `${scenario.id} ${issue}`));
      return `${scenario.id}: ${requiredColumns.map((column) => `${column}=${display(row[column])}`).join('; ')}; missing: ${missing.join(', ') || 'none'}; issues: ${rowIssues.join(', ') || 'none'}`;
    });
    const complete = rows.length === data.scenarios.length && issues.length === 0;
    return result(`Actioning ${rows.length}/${data.scenarios.length} scenarios; register ${complete ? 'complete' : 'incomplete'}.\n${rows.join('\n') || 'No scenarios selected'}${issues.length > 0 ? `\nIssues: ${issues.join('; ')}` : ''}`, !complete);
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
    group('slices', 'Risk slices', data.protocol.slices.map((slice) => ({ value: slice, label: slice }))),
    multiline('limitations', 'Limitations', data.protocol.limitations.join('; '), true),
    multiline('reversal', 'Reversal evidence', data.protocol.reversalEvidence, true),
    group('reviewedStudies', 'Studies reviewed', data.studies.map((study) => ({ value: study.id, label: study.id, checked: true }))),
    multiline('methodsCritique', 'Abstract and methods critique', '', false),
  ],
  evaluate: (values, data) => {
    const required = ['question', 'baselines', 'holdout', 'metrics', 'limitations', 'reversal'];
    const missing = required.filter((field) => !values[field]?.trim());
    const selectedSlices = values.slices ?? [];
    const missingSlices = data.protocol.slices.filter((slice) => !selectedSlices.includes(slice));
    const unknownSlices = selectedSlices.filter((slice) => !data.protocol.slices.includes(slice));
    if (missingSlices.length > 0) missing.push(`required slices: ${missingSlices.join(', ')}`);
    if (unknownSlices.length > 0) missing.push(`unknown slices: ${unknownSlices.join(', ')}`);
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
    multiline('baseline', 'Comparison baseline', '', true),
    text('riskOwner', 'Risk owner', '', true),
    text('economicDenominator', 'Economic denominator (cost per verified outcome, including review and rework)', '', true),
    multiline('reversal', 'Reversal criterion', '', true),
    group('revisions', 'Revisions completed', data.requiredRevisions.map((revision) => ({ value: revision, label: revision }))),
  ],
  evaluate: (values, data) => {
    const missing = ['baseline', 'riskOwner', 'economicDenominator', 'reversal'].filter((field) => !values[field]?.trim());
    const issues = [...missing];
    const denominator = String(values.economicDenominator ?? '').trim();
    if (denominator && (!/verified[\s-]+(?:successful[\s-]+)?(?:outcome|success)/i.test(denominator) || !/review/i.test(denominator) || !/rework/i.test(denominator))) {
      issues.push('economicDenominator must use cost per verified successful outcome including review and rework');
    }
    const revisions = data.requiredRevisions.filter((revision) => !(values.revisions ?? []).includes(revision));
    return result(`Panel challenges: ${data.panelChallenges.map((challenge) => challenge.id).join(', ')}. Economic denominator: ${denominator || 'missing'}. Missing fields: ${issues.join(', ') || 'none'}. Missing revisions: ${revisions.join(', ') || 'none'}.`, issues.length > 0 || revisions.length > 0);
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
  if (type === 'evaluation-lab') {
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
  if (type === 'tool-contract') {
    const safe = { ...data };
    delete safe.adversarialResult;
    safe.resultVariants = (data.resultVariants ?? []).map((variant) => ({ id: variant.id, result: variant.result }));
    return safe;
  }
  if (type === 'memory-state') {
    return {
      items: (data.items ?? []).map((item) => ({ ...item })),
      events: (data.events ?? []).map((event) => ({ id: event.id, type: event.type, target: event.target })),
    };
  }
  if (type === 'premortem-register') {
    return {
      scenarios: (data.scenarios ?? []).map((scenario) => ({ id: scenario.id, ...(scenario.prompt ? { prompt: scenario.prompt } : {}) })),
      requiredColumns: premortemColumns(data),
    };
  }
  return data;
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

