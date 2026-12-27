import { evaluateCapstone } from './capstone-shared.js';

export { evaluateCapstone } from './capstone-shared.js';

export function renderCapstoneAssessment(container, capstone, api) {
  const heading = document.createElement('h3');
  heading.textContent = 'Self-audit before independent review';
  container.append(heading);
  const notice = document.createElement('p');
  notice.className = 'metric warning';
  notice.textContent = 'Independent human review required · this tool never auto-passes a dossier';
  container.append(notice);

  const scaleHeading = document.createElement('h3');
  scaleHeading.textContent = 'Shared 0–4 scale';
  const scale = document.createElement('dl');
  for (const [score, meaning] of Object.entries(capstone.rubric.scale.labels)) {
    const term = document.createElement('dt');
    term.textContent = score;
    const description = document.createElement('dd');
    description.textContent = meaning;
    scale.append(term, description);
  }
  container.append(scaleHeading, scale);

  if (capstone.dataUseRule) {
    const dataRule = document.createElement('p');
    dataRule.className = 'metric warning';
    dataRule.textContent = capstone.dataUseRule;
    container.append(dataRule);
  }

  const artifactHeading = document.createElement('h3');
  artifactHeading.textContent = 'Business and technical artifact routes';
  container.append(artifactHeading);
  for (const [route, label] of [['business', 'Business evidence'], ['technical', 'Technical evidence']]) {
    const heading = document.createElement('h4');
    heading.textContent = label;
    const list = document.createElement('ul');
    for (const artifact of capstone.artifactOptions[route]) {
      const item = document.createElement('li');
      item.textContent = artifact;
      list.append(item);
    }
    container.append(heading, list);
  }
  const common = document.createElement('p');
  common.textContent = capstone.artifactOptions.commonRequirement;
  container.append(common);

  const safetyHeading = document.createElement('h3');
  safetyHeading.textContent = 'Case-specific safety and accountability minimums';
  container.append(safetyHeading);
  for (const [caseName, minimums] of Object.entries(capstone.caseSafetyMinimums)) {
    const heading = document.createElement('h4');
    heading.textContent = caseName;
    const list = document.createElement('ul');
    for (const minimum of minimums) {
      const item = document.createElement('li');
      item.textContent = minimum;
      list.append(item);
    }
    container.append(heading, list);
  }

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

  const reviewerLabel = document.createElement('label');
  reviewerLabel.htmlFor = 'capstone-reviewer';
  reviewerLabel.textContent = 'Independent reviewer name (required only to record a review)';
  const reviewer = document.createElement('input');
  reviewer.id = 'capstone-reviewer';
  reviewer.type = 'text';
  reviewer.maxLength = 80;
  reviewer.autocomplete = 'name';
  form.append(reviewerLabel, reviewer);

  const attestationLabel = document.createElement('label');
  attestationLabel.style.display = 'block';
  const attestation = document.createElement('input');
  attestation.id = 'capstone-attestation';
  attestation.type = 'checkbox';
  attestation.style.width = 'auto';
  attestationLabel.append(attestation, document.createTextNode(' I confirm these scores follow an independent human review of the dossier and defence'));
  form.append(attestationLabel);

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.textContent = 'Calculate self-audit (not a grade)';
  const recordReview = document.createElement('button');
  recordReview.id = 'capstone-record-review';
  recordReview.type = 'button';
  recordReview.className = 'secondary';
  recordReview.textContent = 'Record independent review';
  const output = document.createElement('div');
  output.className = 'lab-output';
  output.setAttribute('role', 'status');
  output.setAttribute('aria-live', 'polite');
  form.append(submit, recordReview, output);

  const calculate = () => {
    const scores = Object.fromEntries([...inputs].map(([id, input]) => [id, Number(input.value)]));
    const result = evaluateCapstone(capstone, scores, { criticalIssue: critical.checked });
    return { scores, result };
  };
  const messagesFor = (result) => [
    `Self-audit total: ${result.total}/${result.maximumTotal}`,
    `No zero: ${result.noZero ? 'yes' : 'no'}`,
    `Risk criterion: ${result.riskScore}/4 (minimum ${capstone.rubric.passRule.minimumRiskScore})`,
  ];
  const showResult = (result, messages) => {
    output.classList.toggle('warning', !result.passed);
    output.textContent = [...messages, ...result.reasons].join('\n');
  };
  const showError = (error) => {
    output.classList.add('warning');
    output.textContent = error.message;
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      const { result } = calculate();
      showResult(result, [
        ...messagesFor(result),
        result.passed ? 'Eligible to request independent review; this is not a pass.' : 'Revision required before independent review.',
      ]);
    } catch (error) {
      showError(error);
    }
  });

  recordReview.addEventListener('click', () => {
    try {
      const { scores, result } = calculate();
      if (!result.passed) {
        showResult(result, [...messagesFor(result), 'Revision required before independent review.']);
        return;
      }
      if (!attestation.checked) throw new Error('Independent reviewer attestation is required.');
      api.recordCapstoneResult(capstone, scores, {
        reviewer: reviewer.value,
        reviewedAt: new Date().toISOString(),
        independentAttestation: true,
        criticalIssue: critical.checked,
      });
      showResult(result, [...messagesFor(result), 'Independent review recorded. This is separate from the ordinary lesson quiz and self-audit.']);
    } catch (error) {
      showError(error);
    }
  });
  container.append(form);
}

if (globalThis.ContextCourse) {
  globalThis.ContextCourse.registerExtension('capstone', renderCapstoneAssessment);
}
