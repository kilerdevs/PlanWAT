// ESLint's safety net for the project's JavaScript: the classic browser scripts in src/ (no bundler,
// no modules) and the CommonJS Node tests. This is a mistake detector, not a style police: the
// codebase's own conventions (var, single quotes, 2-space indent) are the baseline, so only rules
// that catch real errors are enabled. Python has its own linter (ruff, see lint:py).
import js from '@eslint/js';

/* Bare identifiers the browser scripts may use without declaring them. `module` belongs to the UMD
   tail every src/ module carries for the Node tests (typeof module === 'object' && module.exports). */
const BROWSER = {
  window: 'readonly', document: 'readonly', navigator: 'readonly', location: 'readonly',
  history: 'readonly', localStorage: 'readonly', sessionStorage: 'readonly', matchMedia: 'readonly',
  requestAnimationFrame: 'readonly', cancelAnimationFrame: 'readonly',
  setTimeout: 'readonly', clearTimeout: 'readonly', setInterval: 'readonly', clearInterval: 'readonly',
  fetch: 'readonly', console: 'readonly', URL: 'readonly', URLSearchParams: 'readonly',
  Blob: 'readonly', TextDecoder: 'readonly', TextEncoder: 'readonly', Image: 'readonly',
  HTMLElement: 'readonly', Element: 'readonly', Node: 'readonly', DocumentFragment: 'readonly',
  IntersectionObserver: 'readonly', MutationObserver: 'readonly', ResizeObserver: 'readonly',
  getComputedStyle: 'readonly', addEventListener: 'readonly', removeEventListener: 'readonly',
  dispatchEvent: 'readonly', CustomEvent: 'readonly', Event: 'readonly', KeyboardEvent: 'readonly',
  performance: 'readonly', crypto: 'readonly', atob: 'readonly', btoa: 'readonly',
  alert: 'readonly', confirm: 'readonly', prompt: 'readonly', module: 'writable',
  innerWidth: 'readonly', innerHeight: 'readonly', scrollY: 'readonly', scrollX: 'readonly',
};

/* src/sw.js runs in a ServiceWorkerGlobalScope: self, caches and clients are its own globals. */
const SERVICE_WORKER = {
  self: 'readonly', caches: 'readonly', clients: 'readonly', registration: 'readonly',
  skipWaiting: 'readonly', claim: 'readonly',
};

/* The Node tests and the e2e server. The e2e specs also name browser globals inside page.evaluate
   callbacks (window, document, …) and the relay test builds fetch objects (Request, Response),
   so both worlds' globals are offered here. */
const NODE = {
  require: 'readonly', module: 'writable', exports: 'writable', process: 'readonly',
  __dirname: 'readonly', __filename: 'readonly', console: 'readonly', Buffer: 'readonly',
  setTimeout: 'readonly', clearTimeout: 'readonly', setInterval: 'readonly', clearInterval: 'readonly',
  URL: 'readonly', URLSearchParams: 'readonly', fetch: 'readonly', TextDecoder: 'readonly',
  TextEncoder: 'readonly', AbortController: 'readonly', global: 'readonly',
  Request: 'readonly', Response: 'readonly', Headers: 'readonly', ReadableStream: 'readonly',
  Blob: 'readonly', File: 'readonly', FormData: 'readonly', structuredClone: 'readonly',
  ...BROWSER,
};

export default [
  {
    ignores: [
      'site/**', 'node_modules/**', 'playwright-report/**', 'test-results/**',
      'tools/**', 'timetables/**', 'docs/**', 'deploy/**',
      'src/map/**', 'src/fonts/**', 'src/icons/**',
      /* src/sw.js is a build template: build.py swaps @@VERSION@@ and @@ASSETS@@ for real values,
         so the source itself does not parse. */
      'src/sw.js',
    ],
  },
  js.configs.recommended,
  {
    files: ['src/*.js'],
    languageOptions: {
      ecmaVersion: 2021,
      sourceType: 'script',
      globals: { ...BROWSER, ...SERVICE_WORKER },
    },
  },
  {
    /* The group page's scripts, split over files that build.py joins into one function: a name declared in one
       file is used in another, which the two rules about names cannot see. */
    files: ['src/group/**/*.js'],
    languageOptions: { ecmaVersion: 2021, sourceType: 'script', globals: BROWSER },
    rules: { 'no-undef': 'off', 'no-unused-vars': 'off' },
  },
  {
    files: ['tests/**/*.js', 'playwright.config.js', 'buildcore/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: NODE,
    },
  },
];
