import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test, { after } from 'node:test';
import { chromium } from 'playwright';
import { flattenLessons } from '../js/course.js';
import { loadCourse, progressFixture, startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const lessons = flattenLessons(loadCourse(root));
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });

after(async () => {
  await browser.close();
  await server.close();
});

async function openMixedPage() {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
  await context.route('**/index.html', async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace('<script src="./course-bundle.js"></script>', '<script type="module" src="./browser-entry.js"></script>');
    await route.fulfill({ response, body: html });
  });
  const page = await context.newPage();
  const id = 'CE-101-04';
  const completed = lessons.slice(0, 3).map((lesson) => lesson.id);
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate(({ progress, lessonId }) => {
    localStorage.setItem('contextEngineeringCourseProgress', JSON.stringify(progress));
    history.replaceState(null, '', `#lesson=${lessonId}`);
  }, { progress: progressFixture(completed, id, lessons), lessonId: id });
  await page.reload({ waitUntil: 'networkidle' });
  return { context, page };
}

async function startMixedQuiz(page) {
  await page.evaluate(() => {
    let value = 1;
    Math.random = () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  });
  await page.getByRole('button', { name: 'Start knowledge check' }).click();
  await page.waitForSelector('#quiz-root fieldset.quiz-question');
  assert.equal(await page.locator('#quiz-root fieldset.quiz-question').count(), 5);
  assert.equal(await page.locator('#quiz-root fieldset[data-question-id="CE-101-04-Q8"]').count(), 1);
}

async function answerMixedQuiz(page, objectiveCorrect, formativeFull) {
  const remaining = await page.evaluate(({ correctCount, fullFormative }) => {
    const lesson = window.ContextCourse.lessons.find((item) => item.id === 'CE-101-04');
    let remainingCorrect = correctCount;
    for (const fieldset of document.querySelectorAll('#quiz-root fieldset[data-question-id]')) {
      const question = lesson.quiz.questions.find((item) => item.id === fieldset.dataset.questionId);
      if (question.type === 'constructed-response') {
        if (fullFormative) {
          const response = document.getElementById(`${question.id}-response`);
          response.value = 'Suppress the recommendation, show degraded status, and route to the accountable controller.';
          response.dispatchEvent(new Event('input', { bubbles: true }));
          question.rubric.forEach((_, index) => document.getElementById(`${question.id}-rubric-${index}`).click());
        }
        continue;
      }
      const correct = remainingCorrect > 0;
      if (correct) remainingCorrect -= 1;
      const optionIds = correct
        ? question.correctOptionIds
        : [question.options.find((option) => !question.correctOptionIds.includes(option.id)).id];
      for (const optionId of optionIds) document.getElementById(`${question.id}-${optionId}`).click();
    }
    return remainingCorrect;
  }, { correctCount: objectiveCorrect, fullFormative: formativeFull });
  assert.equal(remaining, 0);
  await page.locator('#quiz-root form button[type="submit"]').click();
  await page.waitForSelector('#quiz-root .lab-output h3');
}

test('mixed browser sample completes on objective pass while formative feedback stays separate', async () => {
  const { context, page } = await openMixedPage();
  try {
    await startMixedQuiz(page);
    await answerMixedQuiz(page, 4, false);
    assert.match(await page.locator('#quiz-root .lab-output h3').textContent(), /100% · Pass/);
    const output = await page.locator('#quiz-root .lab-output').textContent();
    assert.match(output, /objective/i);
    assert.match(output, /formative self-assessment/i);
    assert.match(output, /excluded from completion/i);
    assert.match(output, /not an independent grade/i);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('contextEngineeringCourseProgress')));
    assert.equal(stored.completedLessons.includes('CE-101-04'), true);
    const attempt = stored.quizAttempts['CE-101-04'][0];
    assert.equal(attempt.passed, false, 'Overall formative ratio remains 50% and failing');
    assert.equal(attempt.earned, 4);
    assert.equal(attempt.possible, 8);
    assert.equal(attempt.objective.passed, true);
    assert.equal(attempt.objective.earned, 4);
    assert.equal(attempt.objective.possible, 4);
    assert.equal(attempt.selfAssessed, true);
    assert.doesNotMatch(await page.locator('#status-message').textContent(), /constructed responses do not complete this lesson/i);
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.evaluate(() => window.ContextCourse.getProgress().completedLessons.includes('CE-101-04')), true);
  } finally {
    await context.close();
  }
});

test('mixed browser sample cannot be rescued by self-awarded formative points', async () => {
  const { context, page } = await openMixedPage();
  try {
    await startMixedQuiz(page);
    await answerMixedQuiz(page, 2, true);
    assert.match(await page.locator('#quiz-root .lab-output h3').textContent(), /50% · Not yet passed/);
    const output = await page.locator('#quiz-root .lab-output').textContent();
    assert.match(output, /formative self-assessment/i);
    assert.match(output, /excluded from completion/i);
    assert.match(output, /not an independent grade/i);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('contextEngineeringCourseProgress')));
    assert.equal(stored.completedLessons.includes('CE-101-04'), false);
    const attempt = stored.quizAttempts['CE-101-04'][0];
    assert.equal(attempt.passed, true, 'Overall formative ratio is 75% and passing');
    assert.equal(attempt.earned, 6);
    assert.equal(attempt.possible, 8);
    assert.equal(attempt.objective.passed, false);
    assert.equal(attempt.objective.earned, 2);
    assert.equal(attempt.objective.possible, 4);
  } finally {
    await context.close();
  }
});

test('ordering fallback focuses the list carrying data-question-id', async () => {
  const { context, page } = await openMixedPage();
  try {
    const result = await page.evaluate(async () => {
      const { restoreOrderingFocus } = await import('./js/quiz.js');
      if (typeof restoreOrderingFocus !== 'function') return { error: 'restoreOrderingFocus is not exported' };
      const list = document.createElement('ol');
      list.id = 'ordering-fallback';
      list.className = 'ordering-list';
      list.dataset.questionId = 'CE-101-02-Q5';
      list.tabIndex = -1;
      document.body.append(list);
      restoreOrderingFocus('CE-101-02-Q5', 'missing-option', 'up');
      return { focused: document.activeElement === list };
    });
    assert.equal(result.error, undefined);
    assert.equal(result.focused, true);
  } finally {
    await context.close();
  }
});
