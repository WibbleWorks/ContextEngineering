import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');

function readLesson(id) {
  const directory = id.startsWith('CE-PHD') ? 'phd' : id.slice(3, 6);
  return JSON.parse(readFileSync(resolve(root, 'lessons', directory, `${id}.json`), 'utf8'));
}

function labData(id) {
  return readLesson(id).lab.data;
}

test('CE-101-01 guided cards include required operational state', () => {
  const cards = labData('CE-101-01').cards;
  assert.ok(Array.isArray(cards));
  const state = cards.find((card) => card.kind === 'state');
  assert.ok(state, 'an operational state card is required');
  assert.equal(state.required, true);
  assert.match(state.label, /shipment|location|status/i);
});

test('CE-101-02 supplies twelve classifiable cards with ambiguity and non-context examples', () => {
  const items = labData('CE-101-02').items;
  assert.ok(Array.isArray(items));
  assert.equal(items.length, 12);
  assert.equal(new Set(items.map((item) => item.id)).size, 12);
  const ambiguous = items.find((item) => /tool result/i.test(item.category ?? ''));
  assert.ok(ambiguous, 'an ambiguous tool result card is required');
  assert.match(ambiguous.label, /unknown|ambiguous|no timestamp/i);
  const nonContext = items.filter((item) => item.context === false);
  assert.ok(nonContext.length >= 2, 'multiple non-context examples are required');
  assert.ok(nonContext.some((item) => /weights|implementation|training/i.test(`${item.category} ${item.label}`)));
});

test('CE-101-05 supplies four complete source-quality cards', () => {
  const sources = labData('CE-101-05').sources;
  assert.ok(Array.isArray(sources));
  assert.equal(sources.length, 4);
  assert.equal(new Set(sources.map((source) => source.id)).size, 4);
  for (const source of sources) {
    for (const field of ['relevance', 'authority', 'freshness', 'provenance']) {
      assert.ok(typeof source[field] === 'string' && source[field].length > 0, `${source.id} needs ${field}`);
    }
  }
});

test('CE-201-09 variation data includes a table, list, and two effective-dated versions', () => {
  const data = labData('CE-201-09');
  assert.ok(Array.isArray(data.table?.rows) && data.table.rows.length > 0, 'a populated table is required');
  assert.ok(Array.isArray(data.list?.items) && data.list.items.length > 0, 'a populated list is required');
  assert.ok(Array.isArray(data.effectiveVersions));
  assert.equal(data.effectiveVersions.length, 2);
  assert.equal(new Set(data.effectiveVersions.map((version) => version.version)).size, 2);
  assert.equal(new Set(data.effectiveVersions.map((version) => version.effectiveDate)).size, 2);
  for (const version of data.effectiveVersions) {
    assert.ok(Number.isFinite(Date.parse(version.effectiveDate)), version.id);
    assert.ok(version.sourceAuthority, `${version.version} needs source authority`);
    assert.ok(version.permission, `${version.version} needs permission metadata`);
  }
});

test('CE-201-10 guided work supplies eight rankable items with duplicate, conflict, and permission cases', () => {
  const data = labData('CE-201-10');
  assert.ok(Array.isArray(data.items));
  assert.equal(data.items.length, 8);
  assert.equal(new Set(data.items.map((item) => item.id)).size, 8);
  assert.ok(data.items.some((item) => item.id === data.requiredCandidate));
  assert.ok(data.items.some((item) => item.duplicateOf), 'a duplicate candidate is required');
  assert.ok(data.items.some((item) => item.conflictWith), 'a genuine conflict candidate is required');
  assert.ok(data.items.some((item) => item.permission.includes('other')), 'a restricted-permission candidate is required');
  for (const item of data.items) {
    assert.equal(typeof item.similarity, 'number', item.id);
    assert.ok(item.authority && item.effectiveDate && item.permission, item.id);
  }
});

test('CE-301-17 supplies ten raw examples for learner labelling without embedded answer labels', () => {
  const data = labData('CE-301-17');
  assert.ok(Array.isArray(data.examples));
  assert.equal(data.examples.length, 10);
  assert.equal(new Set(data.examples.map((example) => example.id)).size, 10);
  assert.ok(data.requiredSlices.includes('under-represented'));
  for (const example of data.examples) {
    assert.ok(example.request && example.response && example.observedOutcome && example.systemAction, example.id);
    assert.ok(Array.isArray(example.retrievedEvidence), example.id);
    for (const answerField of ['retrieved', 'supported', 'taskSuccess', 'escalated', 'expectedBehavior', 'answerKey', 'label']) {
      assert.equal(Object.hasOwn(example, answerField), false, `${example.id} pre-labels ${answerField}`);
    }
  }
  assert.deepEqual(data.humanReview, {}, 'human review must not supply the learner labels');
});

test('CE-401-19 separates a timestamped healthy baseline from a genuine stale/timeout variation', () => {
  const data = labData('CE-401-19');
  assert.ok(Array.isArray(data.events) && data.events.length > 0);
  assert.ok(Array.isArray(data.variation?.events) && data.variation.events.length > 0);
  for (const event of [...data.events, ...data.variation.events]) {
    assert.ok(Number.isFinite(Date.parse(event.timestamp)), `${event.stage} needs a valid timestamp`);
  }
  assert.equal(data.events.some((event) => ['stale', 'timeout'].includes(event.status)), false, 'baseline must not already contain the variation defects');
  assert.ok(data.variation.events.some((event) => event.status === 'stale'));
  assert.ok(data.variation.events.some((event) => event.status === 'timeout'));
  assert.notEqual(data.traceId, data.variation.traceId);
  assert.match(data.safeLog.contentHash, /^sha256:[0-9a-f]{64}$/);
  assert.equal(data.safeLog.fictional, true);
});

test('CE-PHD-25 supplies fictional abstracts and methods for evidence critique', () => {
  const data = labData('CE-PHD-25');
  assert.match(data.evidenceStatus ?? '', /fictional/i);
  assert.ok(Array.isArray(data.studies) && data.studies.length >= 2);
  for (const study of data.studies) {
    assert.ok(typeof study.abstract === 'string' && study.abstract.length > 40, `${study.id} needs an abstract`);
    assert.ok(typeof study.methods === 'string' && study.methods.length > 40, `${study.id} needs methods`);
    assert.match(`${study.abstract} ${study.methods}`, /fictional/i);
  }
});

test('CE-PHD-26 supplies poisoning and proxy-metric payloads with outcomes and numeric thresholds', () => {
  const data = labData('CE-PHD-26');
  assert.ok(Array.isArray(data.payloads));
  assert.ok(data.payloads.some((payload) => /poison/i.test(payload.type)));
  assert.ok(data.payloads.some((payload) => /proxy/i.test(payload.type)));
  for (const payload of data.payloads) {
    assert.ok(payload.payload.length > 20, payload.id);
    assert.match(payload.observedOutcome, /\d/, payload.id);
    assert.equal(typeof payload.threshold?.value, 'number', payload.id);
    assert.ok(payload.threshold.metric && payload.threshold.action, payload.id);
  }
});

test('CE-PHD-27 records genuine arrival timestamps for every signal', () => {
  const data = labData('CE-PHD-27');
  const decisionTime = Date.parse(data.decisionTime);
  const location = data.signals.find((signal) => signal.id === 'telematics');
  assert.ok(location);
  assert.equal(location.late, true);
  assert.ok(Date.parse(location.arrivalTime) > decisionTime, 'location arrival must be later than the decision');
  for (const signal of data.signals) {
    assert.ok(Number.isFinite(Date.parse(signal.eventTime)), `${signal.id} event time`);
    assert.ok(Number.isFinite(Date.parse(signal.arrivalTime)), `${signal.id} arrival time`);
  }
  assert.ok(Date.parse(data.signals.find((signal) => signal.id === 'image').arrivalTime) < decisionTime);
  assert.ok(Date.parse(data.signals.find((signal) => signal.id === 'preference').arrivalTime) < decisionTime);
});

test('CE-PHD-28 round-trip data includes effective date and source authority checks', () => {
  const data = labData('CE-PHD-28');
  assert.ok(Number.isFinite(Date.parse(data.package.effectiveDate)));
  assert.ok(data.package.sourceAuthority.length > 5);
  assert.ok(data.roundTripTests.some((name) => /effective-date/i.test(name)));
  assert.ok(data.roundTripTests.some((name) => /source-authority/i.test(name)));
});
