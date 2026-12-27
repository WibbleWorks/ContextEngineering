import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));

try {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  const recording = await page.evaluate(() => {
    const api = window.ContextCourse;
    try {
      api.recordAttempt('CE-101-01', { passed: true, score: 40, earned: 2, possible: 5, completedAt: '2026-12-27T00:00:00Z', questionIds: ['CE-101-01-Q1', 'CE-101-01-Q2', 'CE-101-01-Q3', 'CE-101-01-Q4', 'CE-101-01-Q5'], reviewResults: [{ questionId: 'CE-101-01-Q1', correct: false }] });
      return { error: null, completed: api.getProgress().completedLessons.includes('CE-101-01'), reviewQueue: api.getProgress().reviewQueue };
    } catch (error) {
      return { error: error.message, completed: api.getProgress().completedLessons.includes('CE-101-01'), reviewQueue: api.getProgress().reviewQueue };
    }
  });
  assert.match(recording.error ?? '', /raw ratio|pass flag/i);
  assert.equal(recording.completed, false, 'Invalid recording must not complete a lesson');
  assert.deepEqual(recording.reviewQueue, [], 'Rejected attempts must not leave partial review-queue mutations');
  const storedReview = await page.evaluate(() => {
    window.ContextCourse.reviewResults([]);
    const stored = JSON.parse(localStorage.getItem('contextEngineeringCourseProgress'));
    return { queue: stored.reviewQueue, schedule: stored.reviewSchedule };
  });
  assert.deepEqual(storedReview, { queue: [], schedule: {} }, 'Later valid actions must not persist residual review state');

  await page.evaluate(() => window.ContextCourse.getProgress().completedLessons.push('CE-101-01'));
  await page.locator('#export-button').click();
  await page.waitForFunction(() => /export|evidence|pass/i.test(document.querySelector('#status-message').textContent), null, { timeout: 2000 });
  assert.match(await page.locator('#status-message').textContent(), /export|evidence|pass/i);
  assert.deepEqual(errors, [], 'Strict export failures must be handled without uncaught page errors');
  console.log('Recording UI smoke passed: invalid attempts and export failures are rejected cleanly.');
} finally {
  await browser.close();
  await server.close();
}
