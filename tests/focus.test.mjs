import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { loadCourse, progressFixture, startServer } from './server-helper.mjs';
import { flattenLessons } from '../js/course.js';

const root = resolve(import.meta.dirname, '..');
const lessons = flattenLessons(loadCourse(root));
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 375, height: 812 } });

try {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.locator('#menu-toggle').click();
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'menu-toggle', 'Escape must restore focus to the menu button');

  await page.evaluate((progress) => {
    localStorage.setItem('contextEngineeringCourseProgress', JSON.stringify(progress));
    history.replaceState(null, '', '#lesson=CE-101-02');
  }, progressFixture(['CE-101-01'], 'CE-101-02', lessons));
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    const { renderQuiz } = await import('./js/quiz.js');
    const api = window.ContextCourse;
    const lesson = api.lessons.find((item) => item.id === 'CE-101-02');
    renderQuiz(document.querySelector('#quiz-root'), lesson, api, { questionIds: ['CE-101-02-Q5'] });
  });
  await page.getByRole('button', { name: 'Start targeted formative check' }).click();
  await page.waitForSelector('#quiz-root fieldset.quiz-question');
  assert.equal(await page.locator('#quiz-root fieldset.quiz-question').count(), 1, 'Targeted ordering question must be deterministic');
  const questionId = 'CE-101-02-Q5';
  const optionId = await page.locator('.ordering-item').first().getAttribute('data-option-id');
  const downId = `${questionId}-${optionId}-down`;
  await page.locator(`#${downId}`).click();
  assert.equal(await page.evaluate(() => document.activeElement.id), downId, 'Ordering move must preserve focus on the same direction button');
  for (let index = 0; index < 3; index += 1) {
    const disabled = await page.locator(`#${downId}`).isDisabled();
    if (disabled) break;
    await page.locator(`#${downId}`).click();
  }
  const upId = `${questionId}-${optionId}-up`;
  assert.equal(await page.evaluate(() => document.activeElement.id), upId, 'Disabled direction must move focus to the alternative direction');
  console.log('Focus smoke passed: mobile drawer and ordering keyboard focus.');
} finally {
  await browser.close();
  await server.close();
}
