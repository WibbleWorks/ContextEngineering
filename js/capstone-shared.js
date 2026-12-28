const DOSSIER_IDS = Object.freeze(['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12']);
const RESULT_FIELDS = new Set([
  'reviewer', 'reviewedAt', 'total', 'riskScore', 'passed', 'localAttestation',
  'attestationStatus', 'independentVerification', 'noZero', 'criticalIssue', 'scores',
  'caseId', 'dossierArtifacts', 'defenceArtifact', 'defenceDurationMinutes',
  'reviewerFeedback', 'revisionLog',
]);

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validText(value, label, { minimum = 20, maximum = 20000 } = {}) {
  if (typeof value !== 'string' || value.trim().length < minimum || value.length > maximum) {
    throw new Error(`${label} must contain meaningful text between ${minimum} and ${maximum} characters.`);
  }
  return value;
}

function validDate(value, label) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 40 || !Number.isFinite(Date.parse(value))) {
    throw new Error(`${label} must be a valid date.`);
  }
  const calendar = /^(\d{4})-(\d{2})-(\d{2})(?=$|T|\s)/.exec(value);
  if (calendar) {
    const year = Number(calendar[1]);
    const month = Number(calendar[2]);
    const day = Number(calendar[3]);
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (month < 1 || month > 12 || day < 1 || day > (days[month - 1] ?? 0)) {
      throw new Error(`${label} must be a real calendar date.`);
    }
  }
  return value;
}

export function evaluateCapstone(capstone, scores, { criticalIssue = false } = {}) {
  if (typeof criticalIssue !== 'boolean') throw new Error('criticalIssue must be a real boolean.');
  if (!isObject(scores)) throw new Error('Capstone criterion scores must be an object.');
  const criteria = capstone.rubric.criteria;
  const expected = new Set(criteria.map((criterion) => criterion.id));
  const provided = new Set(Object.keys(scores));
  for (const id of expected) {
    if (!provided.has(id)) throw new Error(`Missing capstone criterion: ${id}`);
  }
  for (const id of provided) {
    if (!expected.has(id)) throw new Error(`Unknown capstone criterion: ${id}`);
  }
  let total = 0;
  let noZero = true;
  for (const criterion of criteria) {
    const score = scores[criterion.id];
    if (!Number.isInteger(score)) throw new Error(`Capstone score for ${criterion.id} must be an integer.`);
    if (score < 0 || score > 4) throw new Error(`Capstone score for ${criterion.id} must be in the 0–4 range.`);
    total += score;
    if (score === 0) noZero = false;
  }
  const passRule = capstone.rubric.passRule;
  const riskScore = scores[passRule.riskCriterion];
  const riskMinimumMet = riskScore >= passRule.minimumRiskScore;
  const totalMet = total >= passRule.minimumTotal && total <= passRule.maximumTotal;
  const criticalRevisionRequired = criticalIssue;
  const passed = totalMet && noZero && riskMinimumMet && !criticalRevisionRequired;
  const reasons = [];
  if (!totalMet) reasons.push(`Total ${total} does not meet ${passRule.minimumTotal}/${passRule.maximumTotal}.`);
  if (!noZero) reasons.push('At least one criterion is missing or scored zero.');
  if (!riskMinimumMet) reasons.push(`${passRule.riskCriterion} is below ${passRule.minimumRiskScore}/4.`);
  if (criticalRevisionRequired) reasons.push('A critical safety, legal, or privacy issue requires revision.');
  return {
    total,
    maximumTotal: passRule.maximumTotal,
    noZero,
    riskScore,
    riskMinimumMet,
    criticalRevisionRequired,
    revisionRequired: !passed,
    passed,
    reasons,
  };
}

export function normaliseCapstoneResult(result, capstone = null, selectedCase = null) {
  if (!isObject(result)) throw new Error('Capstone result evidence must be an object.');
  for (const key of Object.keys(result)) {
    if (!RESULT_FIELDS.has(key)) throw new Error(`Unsafe or unknown capstone result field: ${key}`);
  }
  if (!isObject(selectedCase) || typeof selectedCase.id !== 'string' || !selectedCase.id) {
    throw new Error('A valid selected case is required for capstone completion.');
  }
  if (result.caseId !== selectedCase.id) throw new Error('Capstone caseId must match the valid selected case.');
  if (result.localAttestation !== true || result.attestationStatus !== 'unverified-local' || result.independentVerification !== 'external-required') {
    throw new Error('Capstone local attestation must be explicitly unverified; independent verification remains external.');
  }
  if (typeof result.criticalIssue !== 'boolean') throw new Error('criticalIssue must be a real boolean.');
  if (typeof result.passed !== 'boolean' || typeof result.noZero !== 'boolean') throw new Error('Invalid capstone pass evidence.');

  const authoritativeDossierIds = capstone?.dossierRequirements?.map((requirement) => requirement.id) ?? DOSSIER_IDS;
  if (authoritativeDossierIds.length !== DOSSIER_IDS.length || DOSSIER_IDS.some((id, index) => authoritativeDossierIds[index] !== id)) {
    throw new Error('Authoritative capstone dossier requirements must contain D1–D12 in order.');
  }
  if (!isObject(result.dossierArtifacts)) throw new Error('D1–D12 dossier artifacts or references are required.');
  const dossierArtifacts = {};
  for (const key of Object.keys(result.dossierArtifacts)) {
    if (!DOSSIER_IDS.includes(key)) throw new Error(`Unknown capstone dossier artifact: ${key}`);
  }
  for (const id of DOSSIER_IDS) {
    dossierArtifacts[id] = validText(result.dossierArtifacts[id], `Capstone ${id} dossier artifact/reference`);
  }

  const defenceDurationMinutes = result.defenceDurationMinutes;
  if (typeof defenceDurationMinutes !== 'number' || !Number.isFinite(defenceDurationMinutes) || defenceDurationMinutes < 10 || defenceDurationMinutes > 600) {
    throw new Error('Capstone defence must document at least 10 minutes or an equivalent duration.');
  }
  const evaluation = evaluateCapstone(capstone ?? {
    rubric: {
      criteria: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'].map((id) => ({ id })),
      passRule: { minimumTotal: 18, maximumTotal: 24, minimumRiskScore: 2, riskCriterion: 'C5' },
    },
  }, result.scores, { criticalIssue: result.criticalIssue });
  if (!Number.isInteger(result.total) || !Number.isInteger(result.riskScore)
    || result.total !== evaluation.total || result.riskScore !== evaluation.riskScore
    || result.noZero !== evaluation.noZero || result.passed !== evaluation.passed) {
    throw new Error('Capstone aggregate evidence does not match its scores and pass rule.');
  }

  return {
    reviewer: validText(result.reviewer, 'Capstone reviewer metadata', { minimum: 1, maximum: 80 }),
    reviewedAt: validDate(result.reviewedAt, 'Capstone reviewedAt'),
    total: result.total,
    riskScore: result.riskScore,
    passed: result.passed,
    localAttestation: true,
    attestationStatus: 'unverified-local',
    independentVerification: 'external-required',
    noZero: result.noZero,
    criticalIssue: result.criticalIssue,
    scores: { ...result.scores },
    caseId: selectedCase.id,
    dossierArtifacts,
    defenceArtifact: validText(result.defenceArtifact, 'Capstone defence artifact/recording reference'),
    defenceDurationMinutes,
    reviewerFeedback: validText(result.reviewerFeedback, 'Capstone reviewer feedback'),
    revisionLog: validText(result.revisionLog, 'Capstone revision log'),
  };
}

export function capstoneResultPasses(result, capstone = null, selectedCase = null) {
  try {
    return normaliseCapstoneResult(result, capstone, selectedCase).passed;
  } catch {
    return false;
  }
}
