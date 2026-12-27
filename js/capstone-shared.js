export function evaluateCapstone(capstone, scores, { criticalIssue = false } = {}) {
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
  const criticalRevisionRequired = criticalIssue === true;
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

export function capstoneResultPasses(result, capstone = null) {
  if (!result || result.passed !== true || result.independentAttestation !== true || result.noZero !== true || result.criticalIssue !== false) return false;
  const rule = capstone?.rubric?.passRule ?? { minimumTotal: 18, maximumTotal: 24, minimumRiskScore: 2, riskCriterion: 'C5' };
  if (!Number.isInteger(result.total) || !Number.isInteger(result.riskScore) || result.riskScore > 4) return false;
  if (result.total < rule.minimumTotal || result.total > rule.maximumTotal || result.riskScore < rule.minimumRiskScore) return false;
  if (!result.scores || typeof result.scores !== 'object' || Array.isArray(result.scores)) return false;
  const expectedIds = capstone?.rubric?.criteria?.map((criterion) => criterion.id) ?? ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
  const entries = Object.entries(result.scores);
  if (entries.length !== expectedIds.length || entries.some(([id]) => !expectedIds.includes(id)) || expectedIds.some((id) => !Object.prototype.hasOwnProperty.call(result.scores, id))) return false;
  const values = entries.map(([, score]) => score);
  if (values.some((score) => !Number.isInteger(score) || score < 0 || score > 4)) return false;
  const total = values.reduce((sum, score) => sum + score, 0);
  const noZero = values.every((score) => score !== 0);
  const riskCriterion = rule.riskCriterion ?? 'C5';
  if (total !== result.total || noZero !== result.noZero || result.scores[riskCriterion] !== result.riskScore) return false;
  if (!capstone) return true;
  try {
    const evaluation = evaluateCapstone(capstone, result.scores, { criticalIssue: result.criticalIssue });
    return evaluation.passed && evaluation.total === result.total && evaluation.riskScore === result.riskScore && evaluation.noZero === result.noZero;
  } catch {
    return false;
  }
}
