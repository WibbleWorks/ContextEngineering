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

export function renderCapstoneAssessment(container, capstone, api) {
  const heading = document.createElement('h3');
  heading.textContent = 'Self-audit before independent review';
  container.append(heading);
  const notice = document.createElement('p');
  notice.className = 'metric warning';
  notice.textContent = 'Independent human review required · this tool never auto-passes a dossier';
  container.append(notice);

  const form = document.createElement('form');
  form.setAttribute('aria-label', 'Capstone self-audit before independent review');
  const inputs = new Map();
  for (const criterion of capstone.rubric.criteria) {
    const field = document.createElement('div');
    field.className = 'lab-card';
    const label = document.createElement('label');
    label.htmlFor = `capstone-${criterion.id}`;
    label.textContent = `${criterion.id} · ${criterion.title}${criterion.risk ? ' (risk criterion)' : ''}`;
    const input = document.createElement('input');
    input.id = `capstone-${criterion.id}`;
    input.type = 'number';
    input.min = '0';
    input.max = '4';
    input.step = '1';
    input.required = true;
    input.setAttribute('aria-describedby', `capstone-${criterion.id}-help`);
    const help = document.createElement('p');
    help.id = `capstone-${criterion.id}-help`;
    help.className = 'helper-text';
    help.textContent = criterion.description;
    field.append(label, input, help);
    form.append(field);
    inputs.set(criterion.id, input);
  }
  const criticalLabel = document.createElement('label');
  criticalLabel.style.display = 'block';
  const critical = document.createElement('input');
  critical.type = 'checkbox';
  critical.style.width = 'auto';
  criticalLabel.append(critical, document.createTextNode(' A critical unsafe, unlawful, or privacy-violating issue is present'));
  form.append(criticalLabel);

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.textContent = 'Calculate self-audit (not a grade)';
  const output = document.createElement('div');
  output.className = 'lab-output';
  output.setAttribute('role', 'status');
  output.setAttribute('aria-live', 'polite');
  form.append(submit, output);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      const scores = Object.fromEntries([...inputs].map(([id, input]) => [id, Number(input.value)]));
      const result = evaluateCapstone(capstone, scores, { criticalIssue: critical.checked });
      output.classList.toggle('warning', !result.passed);
      output.textContent = [
        `Self-audit total: ${result.total}/${result.maximumTotal}`,
        `No zero: ${result.noZero ? 'yes' : 'no'}`,
        `Risk criterion: ${result.riskScore}/4 (minimum ${capstone.rubric.passRule.minimumRiskScore})`,
        result.passed ? 'Eligible to request independent review; this is not a pass.' : 'Revision required before independent review.',
        ...result.reasons,
      ].join('\n');
    } catch (error) {
      output.classList.add('warning');
      output.textContent = error.message;
    }
  });
  container.append(form);
}

if (globalThis.ContextCourse) {
  globalThis.ContextCourse.registerExtension('capstone', renderCapstoneAssessment);
}
