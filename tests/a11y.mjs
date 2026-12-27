import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { flattenLessons } from '../js/course.js';
import { loadCourse, startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const output = resolve(root, 'test-results');
mkdirSync(output, { recursive: true });
const course = loadCourse(root);
const lessons = flattenLessons(course);
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const reports = [];

async function scan(name) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  writeFileSync(resolve(output, `${name}.json`), JSON.stringify(results, null, 2));
  reports.push({ name, violations: results.violations });
}

async function reset() {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    localStorage.clear();
    for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
    document.body.classList.remove('nav-open', 'certificate-mode');
  });
  await page.reload({ waitUntil: 'networkidle' });
}

async function setCompleted(ids, currentLessonId) {
  await page.evaluate(({ ids, currentLessonId }) => {
    localStorage.setItem('contextEngineeringCourseProgress', JSON.stringify({ version: 1, completedLessons: ids, quizAttempts: {}, notes: {}, currentLessonId, reviewQueue: [], reviewSchedule: {}, theme: 'light', lastVisited: null }));
  }, { ids, currentLessonId });
}

try {
  await reset();
  await scan('01-desktop-light');

  await page.setViewportSize({ width: 375, height: 812 });
  await scan('02-mobile-light');
  await page.locator('#menu-toggle').click();
  await scan('03-mobile-navigation-open');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Start knowledge check' }).click();
  await scan('04-quiz-form');

  await reset();
  await page.locator('#glossary-button').click();
  await scan('05-glossary-dialog');
  await page.locator('#glossary-close').click();

  await page.locator('#theme-toggle').click();
  await scan('06-dark-theme');
  await page.locator('#theme-toggle').click();

  await reset();
  const ordering = lessons.find((lesson) => lesson.id === 'CE-101-02');
  await setCompleted(['CE-101-01'], ordering.id);
  await page.goto(`${server.origin}/index.html#lesson=${ordering.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Start knowledge check' }).click();
  await scan('07-ordering-question');

  await reset();
  const constructed = lessons.find((lesson) => lesson.id === 'CE-101-04');
  await setCompleted(lessons.slice(0, 3).map((lesson) => lesson.id), constructed.id);
  await page.goto(`${server.origin}/index.html#lesson=${constructed.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Start knowledge check' }).click();
  await scan('08-constructed-response');

  await reset();
  const capstone = lessons.at(-1);
  await setCompleted(lessons.slice(0, -1).map((lesson) => lesson.id), capstone.id);
  await page.goto(`${server.origin}/index.html#lesson=${capstone.id}`, { waitUntil: 'networkidle' });
  await scan('09-capstone-dossier');

  await page.setViewportSize({ width: 1280, height: 900 });
  await setCompleted(lessons.map((lesson) => lesson.id), 'CE-101-01');
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.locator('#certificate-button').click();
  await scan('10-certificate-dialog');
  await page.locator('#certificate-close').click();

  const total = reports.reduce((sum, report) => sum + report.violations.length, 0);
  for (const report of reports) {
    for (const violation of report.violations) {
      console.error(`${report.name}: ${violation.id} (${violation.impact}) — ${violation.help}`);
      for (const node of violation.nodes) console.error(`  ${node.target.join(', ')} :: ${node.failureSummary}`);
    }
  }
  assert.equal(total, 0, `Axe found ${total} accessibility violations across ${reports.length} states`);
  console.log(`Accessibility smoke passed: ${reports.length} desktop/mobile/dialog/theme states, 0 violations.`);
} finally {
  await context.close();
  await browser.close();
  await server.close();
}
