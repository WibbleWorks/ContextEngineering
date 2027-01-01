# PWA and Offline

The course runs both from `file://` and from any static HTTP(S) host; offline installation is a progressive enhancement.

## Service worker (`sw.js`)

- **Cache name:** `context-engineering-v1`; activation deletes other `context-engineering-*` caches and claims clients.
- **Precache:** 23 local assets (`./`, `index.html`, `styles.css`, `main.js`, `course-bundle.js`, `course-data.js`, `capstone.json`, `nano-projects.json`, `diagnostic.json`, icon, manifest, and the `js/*` modules). No runtime CDN is required.
- **Fetch strategy:** same-origin GET only; network-first with cache write awaited inside the response lifetime when `response.ok`. HTTP error responses fall back to cached content if present.
- **Shell protection:** only status-200 `text/html` responses for the app-shell routes (`./` and `index.html`) may replace the cached shell, and only for navigation requests; 204/206 and non-navigation HTML cannot poison it.
- **Offline fallback:** cached assets first; offline navigation on shell routes falls back to cached `index.html`. Uncached non-shell navigations fail instead of receiving HTML.
- **Registration:** service workers register only on HTTP(S), avoiding `file://` security errors.

## Direct-file support

Opening `index.html` directly works because `browser-entry.js` is bundled into the classic IIFE `course-bundle.js` (esbuild), avoiding Chromium’s native-module CORS restriction on `file://`. A Chromium regression covers shell, 30 lesson links, a lab, and a five-question quiz from `file://`.

## Timing and updates

Returning online users receive revalidated files and updated Cache Storage; offline users retain the last cached version. Smoke tests verify online-update and offline-reload behavior in real Chromium, plus mocked 503 fallback and 204/206 non-caching.

## Privacy boundary

Offline caching is local to the browser; there is no sync service. Progress remains in localStorage under `contextEngineeringCourseProgress` and travels only via JSON export/import. See [Progress and Evidence](progress-evidence.md) and [Validation and Release Gates](validation-release-gates.md).

Last updated: 2027-01-01 | Sources: sw.js, manifest.webmanifest, browser-entry.js, README.md, docs/IMPLEMENTATION.md, docs/VALIDATION.md, tests/offline-update.test.mjs, tests/pwa.test.mjs
