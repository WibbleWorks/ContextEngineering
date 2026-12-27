import { escapeHtml, flattenLessons, formatMinutes, getLesson, sanitizeHtml, searchLessons } from './js/course.js';
import {
  addReviewItems,
  canAccessLesson,
  clearReviewItem,
  completeMilestone,
  computeProgress,
  exportProgress,
  importProgress,
  loadProgressResult,
  recordQuizAttempt,
  recordCapstoneResult as recordIndependentCapstone,
  saveProgress,
} from './js/progress.js';
import { createNavigator, getAdjacentLessons, parseLessonHash } from './js/navigation.js';
import { certificateEligible, createCertificateModel, renderCertificate, reviewScheduled } from './js/study-tools.js';

const course = globalThis.CONTEXT_COURSE;
if (!course) throw new Error('Course data failed to load.');
const lessons = flattenLessons(course);
const extensions = { quiz: null, lab: null, capstone: null };
const loadedProgress = loadProgressResult(localStorage, lessons, course.capstone);
let progress = loadedProgress.progress;
let progressReadOnly = Boolean(loadedProgress.error);
let currentLessonId = null;

const byId = (id) => document.getElementById(id);
const elements = {
  main: byId('main-content'),
  nav: byId('lesson-nav'),
  search: byId('lesson-search'),
  status: byId('status-message'),
  article: byId('lesson-article'),
  kicker: byId('lesson-kicker'),
  title: byId('lesson-title'),
  subtitle: byId('lesson-subtitle'),
  meta: byId('lesson-meta'),
  outcomes: byId('lesson-outcomes'),
  content: byId('lesson-content'),
  business: byId('business-lens'),
  technical: byId('technical-lens'),
  worked: byId('worked-example'),
  exercise: byId('lesson-exercise'),
  misconception: byId('lesson-misconception'),
  failures: byId('lesson-failures'),
  sources: byId('lesson-sources'),
  labHeading: byId('lab-heading'),
  lab: byId('lab-root'),
  quiz: byId('quiz-root'),
  notesPanel: byId('notes-panel'),
  notesButton: byId('notes-button'),
  notesText: byId('notes-text'),
  capstone: byId('capstone-root'),
  previous: byId('previous-lesson'),
  next: byId('next-lesson'),
  progressText: byId('progress-text'),
  progressPercent: byId('progress-percent'),
  progressTrack: byId('progress-track'),
  progressFill: byId('progress-fill'),
  theme: byId('theme-toggle'),
  menu: byId('menu-toggle'),
  certificate: byId('certificate-button'),
  export: byId('export-button'),
};

function setStatus(message, isError = false) {
  elements.status.textContent = message;
  elements.status.classList.toggle('error', isError);
}

if (progressReadOnly) {
  setStatus('Stored progress could not be validated. The original data was backed up; import a valid backup to continue.', true);
  elements.export.disabled = true;
  elements.export.textContent = 'Export unavailable';
}

function updateProgress() {
  const summary = computeProgress(progress, lessons);
  elements.progressText.textContent = `${summary.completed} / ${summary.total} lessons`;
  elements.progressPercent.textContent = `${summary.percent}%`;
  elements.progressTrack.setAttribute('aria-valuenow', String(summary.percent));
  elements.progressFill.style.width = `${summary.percent}%`;
  const complete = certificateEligible(progress, course);
  elements.certificate.disabled = !complete;
  elements.certificate.textContent = complete ? 'Print certificate' : 'Certificate locked';
}

function persist() {
  if (progressReadOnly) {
    setStatus('Stored progress is read-only because validation failed. Import a valid backup to continue; the original data was preserved.', true);
    return false;
  }
  saveProgress(localStorage, progress);
  updateProgress();
  return true;
}

function canAccess(id) {
  return canAccessLesson(id, lessons, progress.completedLessons);
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function renderSidebar() {
  const query = elements.search.value;
  elements.nav.replaceChildren();
  for (const level of course.levels) {
    const filtered = searchLessons(level.lessons, query);
    if (filtered.length === 0) continue;
    const group = makeElement('section', 'level-group');
    group.append(makeElement('h2', 'level-heading', `${level.id} · ${level.name} · ${level.passingScore}%`));
    for (const lesson of filtered) {
      const accessible = canAccess(lesson.id);
      const complete = progress.completedLessons.includes(lesson.id);
      const button = makeElement('button', `lesson-link${accessible ? '' : ' locked'}`);
      button.type = 'button';
      button.dataset.lessonId = lesson.id;
      button.setAttribute('aria-current', String(currentLessonId === lesson.id));
      button.setAttribute('aria-disabled', String(!accessible));
      button.disabled = !accessible;
      button.title = accessible ? lesson.title : `Locked: complete ${lesson.prerequisites.join(', ')} first`;
      button.append(
        makeElement('span', 'lesson-number', String(lesson.number).padStart(2, '0')),
        makeElement('span', 'lesson-link-title', lesson.title),
        makeElement('span', 'lesson-state', lesson.id === 'CE-PHD-30' ? (complete ? 'Review recorded' : accessible ? 'Review required' : 'Locked') : complete ? 'Passed' : accessible ? 'Open' : 'Locked'),
      );
      button.addEventListener('click', () => navigator.goTo(lesson.id, 'sidebar'));
      group.append(button);
    }
    elements.nav.append(group);
  }
  if (elements.nav.children.length === 0) elements.nav.append(makeElement('p', 'helper-text', 'No lessons match this search.'));
}

function renderExercise(lesson) {
  elements.exercise.replaceChildren();
  for (const [key, label] of [['guided', '01 · Guided'], ['variation', '02 · Variation'], ['transfer', '03 · Transfer']]) {
    const card = makeElement('div', 'exercise-card');
    card.append(makeElement('h3', '', label));
    const list = makeElement('ul');
    for (const item of lesson.exercise[key]) list.append(makeElement('li', '', item));
    card.append(list);
    elements.exercise.append(card);
  }
}

function renderFailures(lesson) {
  const table = makeElement('table');
  const caption = makeElement('caption', 'sr-only', 'Failure modes, signals, and responses');
  const thead = makeElement('thead');
  const header = makeElement('tr');
  for (const label of ['Failure mode', 'Observable signal', 'Control response']) header.append(makeElement('th', '', label));
  thead.append(header);
  const tbody = makeElement('tbody');
  for (const failure of lesson.failureModes) {
    const row = makeElement('tr');
    row.append(makeElement('td', '', failure.mode), makeElement('td', '', failure.signal), makeElement('td', '', failure.response));
    tbody.append(row);
  }
  table.append(caption, thead, tbody);
  elements.failures.replaceChildren(table);
}

function renderSources(lesson) {
  elements.sources.replaceChildren();
  for (const source of lesson.sources) {
    const item = makeElement('li');
    if (source.url && /^https:\/\//i.test(source.url)) {
      const link = makeElement('a', '', source.title);
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer nofollow';
      item.append(link);
    } else {
      item.textContent = source.title;
    }
    if (source.reviewedAt) item.append(makeElement('span', 'helper-text', ` · reviewed ${source.reviewedAt}`));
    elements.sources.append(item);
  }
  elements.sources.append(makeElement('li', 'helper-text', 'Currency rule: reverify fast-moving vendor, market, standards, and regulatory claims before relying on them.'));
}

function renderNanoProject(lesson) {
  if (lesson.id !== 'CE-PHD-28') return;
  const requirements = [
    'Research question and comparable baseline',
    'Holdout, metrics, and risk slices',
    'Limitations and reproducibility materials',
    'Risk review and a decision-changing result',
  ];
  const completed = progress.completedLessons.includes('PHD-NANO');
  const panel = makeElement('section', 'manual-section nano-project-panel');
  panel.id = 'nano-project-panel';
  panel.append(makeElement('h2', '', 'PhD nano-project milestone'));
  panel.append(makeElement('p', '', 'Complete the evidence studio before opening Lesson 29. This milestone records readiness; it does not replace independent capstone assessment.'));
  const form = makeElement('form', 'nano-form');
  form.setAttribute('aria-label', 'Nano-project readiness checklist');
  const checkboxes = requirements.map((requirement, index) => {
    const label = makeElement('label', 'option-label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.name = 'nano-requirement';
    checkbox.value = String(index + 1);
    checkbox.id = `nano-requirement-${index + 1}`;
    checkbox.disabled = completed;
    label.htmlFor = checkbox.id;
    label.append(checkbox, makeElement('span', '', requirement));
    form.append(label);
    return checkbox;
  });
  const button = makeElement('button', '', completed ? 'Milestone completed' : 'Mark nano-project complete');
  button.id = 'nano-complete';
  button.type = 'button';
  button.disabled = completed;
  const update = () => { button.disabled = completed || checkboxes.some((checkbox) => !checkbox.checked); };
  form.addEventListener('change', update);
  button.addEventListener('click', () => {
    if (progressReadOnly) {
      setStatus('Progress is read-only until a valid backup is imported.', true);
      return;
    }
    progress = completeMilestone(progress, 'PHD-NANO');
    persist();
    renderSidebar();
    button.textContent = 'Milestone completed';
    button.disabled = true;
    for (const checkbox of checkboxes) checkbox.disabled = true;
    setStatus('Nano-project milestone recorded. Lesson 29 is now available.');
  });
  form.append(button);
  panel.append(form);
  elements.content.append(panel);
  update();
}

function renderCapstone() {
  const capstone = course.capstone;
  if (currentLessonId !== 'CE-PHD-30' || !capstone) {
    elements.capstone.hidden = true;
    elements.capstone.replaceChildren();
    return;
  }
  elements.capstone.hidden = false;
  elements.capstone.innerHTML = `
    <p class="eyebrow">Independent assessment</p>
    <h2 id="capstone-heading">${escapeHtml(capstone.title)}</h2>
    <p>${escapeHtml(capstone.independenceRule)}</p>
    <p class="metric warning">Independent human review required · never auto-passed</p>
    <h3>Dossier requirements</h3>
    <ol>${capstone.dossierRequirements.map((item) => `<li><strong>${escapeHtml(item.title)}</strong> — ${escapeHtml(item.description)}</li>`).join('')}</ol>
    <h3>Rubric and pass rule</h3>
    <div class="table-wrapper"><table><thead><tr><th>ID</th><th>Criterion</th></tr></thead><tbody>
      ${capstone.rubric.criteria.map((criterion) => `<tr><td>${escapeHtml(criterion.id)}</td><td>${escapeHtml(criterion.title)}${criterion.risk ? ' (risk criterion)' : ''}</td></tr>`).join('')}
    </tbody></table></div>
    <p>${escapeHtml(capstone.rubric.passRule.description)}</p>
    <h3>Defence checklist</h3>
    <ul>${capstone.defenceChecklist.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
  `;
  if (extensions.capstone) extensions.capstone(elements.capstone, capstone, api);
}

function renderPagination(lesson) {
  const adjacent = getAdjacentLessons(lessons, lesson.id);
  for (const [key, button, direction] of [['previous', elements.previous, -1], ['next', elements.next, 1]]) {
    const target = adjacent[key];
    button.disabled = !target || !canAccess(target.id);
    button.textContent = target ? `${direction < 0 ? '←' : ''} ${target.title} ${direction > 0 ? '→' : ''}` : key === 'previous' ? 'Start of course' : 'End of course';
    button.onclick = target ? () => navigator.goTo(target.id, key) : null;
  }
}

function renderLesson(id) {
  const lesson = getLesson(lessons, id);
  if (!lesson) {
    setStatus(`Unknown lesson: ${id}`, true);
    return;
  }
  currentLessonId = id;
  progress.currentLessonId = id;
  progress.lastVisited = new Date().toISOString();
  persist();
  document.title = `${lesson.title} · Context Engineering`;
  elements.kicker.textContent = `${lesson.levelId} · Lesson ${lesson.number} / ${lessons.length} · ${lesson.levelName}`;
  elements.title.textContent = lesson.title;
  elements.subtitle.textContent = lesson.subtitle;
  elements.meta.replaceChildren(
    makeElement('span', '', formatMinutes(lesson.estimatedMinutes)),
    makeElement('span', '', lesson.difficulty),
    makeElement('span', '', `${lesson.quiz.passingScore}% to pass`),
    makeElement('span', '', `${lesson.quiz.questions.length} question bank`),
  );
  elements.outcomes.replaceChildren(...lesson.outcomes.map((outcome) => makeElement('li', '', outcome)));
  elements.content.innerHTML = lesson.content.map((section) => `
    <section class="lesson-section">
      <h3>${sanitizeHtml(section.heading)}</h3>
      <div>${sanitizeHtml(section.body)}</div>
    </section>
  `).join('');
  renderNanoProject(lesson);
  elements.business.innerHTML = sanitizeHtml(lesson.businessLens);
  elements.technical.innerHTML = sanitizeHtml(lesson.technicalLens);
  elements.worked.innerHTML = `
    <p><strong>Scenario:</strong> ${sanitizeHtml(lesson.workedExample.scenario)}</p>
    <ol>${lesson.workedExample.steps.map((step) => `<li>${sanitizeHtml(step)}</li>`).join('')}</ol>
    <p><strong>Result:</strong> ${sanitizeHtml(lesson.workedExample.result)}</p>
  `;
  renderExercise(lesson);
  elements.misconception.innerHTML = `
    <p class="misconception-claim">“${sanitizeHtml(lesson.misconception.claim)}”</p>
    <p><strong>Self-check:</strong> ${sanitizeHtml(lesson.misconception.selfCheck)}</p>
  `;
  renderFailures(lesson);
  renderSources(lesson);
  elements.labHeading.textContent = lesson.lab.title;
  elements.lab.innerHTML = `<p>${sanitizeHtml(lesson.lab.description)}</p><p class="helper-text">Interactive controls are prepared in the lab module.</p>`;
  elements.quiz.innerHTML = `<p>${lesson.quiz.questions.length} questions in the bank · ${lesson.quiz.sampleSize} sampled · ${lesson.quiz.passingScore}% required to complete this lesson.</p><p class="helper-text">The assessment module is prepared separately.</p>`;
  elements.notesText.value = progress.notes[id] ?? '';
  renderCapstone();
  renderPagination(lesson);
  renderSidebar();
  if (extensions.lab) extensions.lab(elements.lab, lesson, api);
  if (extensions.quiz) extensions.quiz(elements.quiz, lesson, api);
  closeNav();
}

const navigator = createNavigator({
  lessons,
  canAccess,
  render: (id) => {
    renderLesson(id);
    elements.main.focus({ preventScroll: true });
  },
  getHash: () => window.location.hash,
  setHash: (value) => window.history.replaceState(null, '', value),
});

function closeNav(restoreFocus = false) {
  document.body.classList.remove('nav-open');
  elements.menu.setAttribute('aria-expanded', 'false');
  if (restoreFocus) elements.menu.focus();
}

function setNavOpen(open) {
  document.body.classList.toggle('nav-open', open);
  elements.menu.setAttribute('aria-expanded', String(open));
  if (open) elements.nav.querySelector('button:not(:disabled)')?.focus();
  else closeNav(true);
}

function applyTheme() {
  document.documentElement.dataset.theme = progress.theme;
  elements.theme.setAttribute('aria-pressed', String(progress.theme === 'dark'));
  elements.theme.textContent = progress.theme === 'dark' ? 'Light theme' : 'Dark theme';
}

function applyReviewResults(current, details) {
  const next = JSON.parse(JSON.stringify(current));
  const reviewedAt = new Date();
  next.reviewQueue = addReviewItems(next.reviewQueue, details, 500);
  for (const detail of details) {
    next.reviewSchedule = reviewScheduled(next.reviewSchedule, detail.questionId, detail.correct, reviewedAt);
    next.reviewQueue = clearReviewItem(next.reviewQueue, detail.questionId, detail.correct);
  }
  return next;
}

const api = {
  course,
  lessons,
  getProgress: () => progress,
  canAccess,
  navigator,
  setStatus,
  sanitizeHtml,
  escapeHtml,
  recordAttempt(lessonId, attempt) {
    if (progressReadOnly) throw new Error('Progress is read-only until a valid backup is imported.');
    let next = recordQuizAttempt(progress, lessonId, attempt, lessons.find((lesson) => lesson.id === lessonId));
    if (attempt.reviewResults) next = applyReviewResults(next, attempt.reviewResults);
    progress = next;
    persist();
    renderSidebar();
    return progress;
  },
  recordCapstoneResult(capstone, scores, options) {
    if (progressReadOnly) throw new Error('Progress is read-only until a valid backup is imported.');
    progress = recordIndependentCapstone(progress, capstone, scores, options);
    persist();
    renderSidebar();
    return progress;
  },
  reviewResults(details) {
    if (progressReadOnly) throw new Error('Progress is read-only until a valid backup is imported.');
    progress = applyReviewResults(progress, details);
    persist();
  },
  refresh() {
    renderSidebar();
    if (currentLessonId) renderLesson(currentLessonId);
  },
};

window.ContextCourse = {
  ...api,
  registerExtension(name, renderer) {
    if (!['quiz', 'lab', 'capstone'].includes(name)) throw new Error(`Unknown extension: ${name}`);
    extensions[name] = renderer;
    if (currentLessonId) renderLesson(currentLessonId);
  },
};

elements.search.addEventListener('input', renderSidebar);
elements.theme.addEventListener('click', () => {
  if (progressReadOnly) {
    setStatus('Progress is read-only until a valid backup is imported.', true);
    return;
  }
  progress.theme = progress.theme === 'dark' ? 'light' : 'dark';
  persist();
  applyTheme();
});
elements.menu.addEventListener('click', () => setNavOpen(!document.body.classList.contains('nav-open')));
byId('nav-scrim').addEventListener('click', () => closeNav(true));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && document.body.classList.contains('nav-open')) closeNav(true);
});
byId('brand-link').addEventListener('click', (event) => {
  event.preventDefault();
  navigator.goTo(lessons[0].id, 'brand');
});

elements.notesButton.addEventListener('click', () => {
  const open = elements.notesPanel.hidden;
  elements.notesPanel.hidden = !open;
  elements.notesButton.setAttribute('aria-expanded', String(open));
  if (open) elements.notesText.focus();
});
byId('save-note-button').addEventListener('click', () => {
  if (!currentLessonId) return;
  if (progressReadOnly) {
    setStatus('Progress is read-only until a valid backup is imported.', true);
    return;
  }
  progress.notes = { ...progress.notes, [currentLessonId]: elements.notesText.value };
  if (persist()) setStatus('Note saved in this browser.');
});

elements.export.addEventListener('click', () => {
  if (progressReadOnly) {
    setStatus('Export is unavailable until a valid backup is imported.', true);
    return;
  }
  let blob;
  try {
    blob = new Blob([exportProgress(progress, lessons, undefined, course.capstone)], { type: 'application/json' });
  } catch (error) {
    setStatus(`Export rejected: ${error.message}`, true);
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'context-engineering-progress.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  setStatus('Progress export downloaded.');
});
byId('import-button').addEventListener('click', () => byId('import-file').click());
byId('import-file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    progress = importProgress(await file.text(), lessons, course.capstone);
    progressReadOnly = false;
    elements.export.disabled = false;
    elements.export.textContent = 'Export';
    persist();
    applyTheme();
    renderSidebar();
    navigator.start();
    setStatus('Progress imported and validated.');
  } catch (error) {
    setStatus(`Import rejected: ${error.message}`, true);
  } finally {
    event.target.value = '';
  }
});

function renderGlossary(filter = '') {
  const container = byId('glossary-list');
  container.replaceChildren();
  const terms = [...new Set(lessons.flatMap((lesson) => lesson.concepts))].sort((a, b) => a.localeCompare(b));
  for (const term of terms) {
    if (filter && !term.toLowerCase().includes(filter.toLowerCase())) continue;
    const wrapper = makeElement('div', 'glossary-term');
    wrapper.append(makeElement('strong', '', term));
    const related = lessons.filter((lesson) => lesson.concepts.includes(term)).slice(0, 3).map((lesson) => lesson.title).join(' · ');
    wrapper.append(makeElement('span', '', related));
    container.append(wrapper);
  }
  if (container.children.length === 0) container.append(makeElement('p', 'helper-text', 'No terms match this filter.'));
}
byId('glossary-button').addEventListener('click', () => {
  renderGlossary();
  byId('glossary-dialog').showModal();
  byId('glossary-search').focus();
});
byId('glossary-close').addEventListener('click', () => byId('glossary-dialog').close());
byId('glossary-search').addEventListener('input', (event) => renderGlossary(event.target.value));

function renderCertificateModel() {
  try {
    const model = createCertificateModel(course, progress, {
      learnerName: byId('certificate-name').value,
      issuedAt: new Date().toISOString(),
    });
    renderCertificate(byId('certificate-root'), model);
  } catch (error) {
    setStatus(error.message, true);
  }
}

elements.certificate.addEventListener('click', () => {
  if (elements.certificate.disabled) return;
  renderCertificateModel();
  byId('certificate-dialog').showModal();
});
byId('certificate-name').addEventListener('input', renderCertificateModel);
byId('certificate-close').addEventListener('click', () => byId('certificate-dialog').close());
byId('certificate-print').addEventListener('click', () => window.print());
window.addEventListener('beforeprint', () => document.body.classList.add('certificate-mode'));
byId('certificate-dialog').addEventListener('close', () => document.body.classList.remove('certificate-mode'));
window.addEventListener('afterprint', () => document.body.classList.remove('certificate-mode'));

applyTheme();
renderSidebar();
const requestedHash = window.location.hash;
const initialResult = navigator.start();
if (initialResult.reason === 'fallback') {
  const requestedId = parseLessonHash(requestedHash);
  if (requestedId && requestedId !== initialResult.id) {
    setStatus(`Lesson ${requestedId} is locked. Complete its prerequisites first; opened ${initialResult.id} instead.`, true);
  }
}

if ('serviceWorker' in window.navigator && /^https?:$/.test(window.location.protocol)) {
  window.addEventListener('load', () => {
    window.navigator.serviceWorker.register('./sw.js').catch(() => setStatus('Offline cache could not be enabled.', true));
  });
}
