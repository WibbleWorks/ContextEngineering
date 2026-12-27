import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { flattenLessons } from '../js/course.js';
import { loadCourse, progressFixture, startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const course = loadCourse(root);
const lessons = flattenLessons(course);
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

try {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate((progress) => {
    localStorage.setItem('contextEngineeringCourseProgress', JSON.stringify(progress));
  }, progressFixture([...lessons.slice(0, -1).map((lesson) => lesson.id), 'PHD-NANO'], 'CE-PHD-30'));
  await page.goto(`${server.origin}/index.html#lesson=CE-PHD-30`, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  for (const criterion of ['C1', 'C2', 'C3', 'C4', 'C5', 'C6']) await page.locator(`#capstone-${criterion}`).fill('4');

  await page.locator('#capstone-root form button[type="submit"]').click();
  await page.waitForFunction(() => document.querySelector('#capstone-root .lab-output').textContent.includes('Self-audit total'));
  let progress = await page.evaluate(() => JSON.parse(localStorage.getItem('contextEngineeringCourseProgress')));
  assert.equal(progress.completedLessons.includes('CE-PHD-30'), false, 'Self-audit must never record a pass');

  await page.locator('#capstone-reviewer').fill('Dr Review');
  await page.locator('#capstone-attestation').check();
  await page.locator('#capstone-record-review').click({ timeout: 2000 });
  await page.waitForFunction(() => document.querySelector('#capstone-root .lab-output').textContent.includes('Independent review recorded'));
  progress = await page.evaluate(() => JSON.parse(localStorage.getItem('contextEngineeringCourseProgress')));
  assert.equal(progress.completedLessons.includes('CE-PHD-30'), true);
  assert.equal(progress.capstoneResult.reviewer, 'Dr Review');
  console.log('Capstone UI smoke passed: self-audit is non-passing and review recording is separate.');
} finally {
  await browser.close();
  await server.close();
}
