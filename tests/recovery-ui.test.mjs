import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

try {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.setItem('contextEngineeringCourseProgress', '{invalid-json'));
  await page.reload({ waitUntil: 'networkidle' });
  assert.match(await page.locator('#status-message').textContent(), /backed up|read-only/i);
  assert.equal(await page.locator('#export-button').isDisabled(), true, 'Read-only mode must not offer an empty backup as a valid export');
  const error = await page.evaluate(() => {
    try {
      window.ContextCourse.recordAttempt('CE-101-01', { passed: true, score: 100, completedAt: '2026-12-27T00:00:00Z' });
      return null;
    } catch (caught) {
      return caught.message;
    }
  });
  assert.match(error ?? '', /read-only|valid backup/i, 'Read-only mode must reject a reported quiz save');
  const stored = await page.evaluate(() => ({
    original: localStorage.getItem('contextEngineeringCourseProgress'),
    backup: localStorage.getItem('contextEngineeringCourseProgress:invalid-backup'),
  }));
  assert.equal(stored.original, '{invalid-json');
  assert.equal(stored.backup, '{invalid-json');
  console.log('Recovery UI smoke passed: invalid storage is preserved and read-only saves are rejected.');
} finally {
  await browser.close();
  await server.close();
}
