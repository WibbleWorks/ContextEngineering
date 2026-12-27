import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import vm from 'node:vm';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

export async function startServer(root) {
  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      const pathname = decodeURIComponent(url.pathname);
      const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const file = resolve(root, relative);
      if (file !== root && !file.startsWith(`${root}${sep}`)) {
        response.writeHead(403).end('Forbidden');
        return;
      }
      const body = await readFile(file);
      const extension = file.slice(file.lastIndexOf('.'));
      response.writeHead(200, {
        'Content-Type': MIME[extension] ?? 'application/octet-stream',
        'Cache-Control': 'no-cache',
        'Service-Worker-Allowed': '/',
      });
      response.end(body);
    } catch (error) {
      response.writeHead(error?.code === 'ENOENT' ? 404 : 400).end('Not found');
    }
  });
  await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
  const { port } = server.address();
  return {
    origin: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolveClose) => server.close(resolveClose)),
  };
}

export function loadCourse(root) {
  const context = {};
  vm.runInNewContext(readFileSync(resolve(root, 'course-data.js'), 'utf8'), context);
  return JSON.parse(JSON.stringify(context.CONTEXT_COURSE));
}

export function progressFixture(completedLessons, currentLessonId = null) {
  const quizAttempts = Object.fromEntries(completedLessons
    .filter((id) => id.startsWith('CE-') && id !== 'CE-PHD-30')
    .map((id) => [id, [{ passed: true, score: 100, earned: 1, possible: 1, completedAt: '2026-12-27T00:00:00Z' }]]));
  const completionEvidence = Object.fromEntries(Object.entries(quizAttempts).map(([id, attempts]) => [id, attempts[0]]));
  return {
    version: 1,
    completedLessons: [...completedLessons],
    quizAttempts,
    completionEvidence,
    notes: {},
    currentLessonId,
    reviewQueue: [],
    reviewSchedule: {},
    milestoneEvidence: completedLessons.includes('PHD-NANO') ? {
      completedAt: '2026-12-27T00:00:00Z',
      requirements: [
        'Research question and comparable baseline',
        'Holdout, metrics, and risk slices',
        'Limitations and reproducibility materials',
        'Risk review and a decision-changing result',
      ],
    } : null,
    capstoneResult: null,
    theme: 'light',
    lastVisited: null,
  };
}
