// The one lint config, loaded by oxlint.config.ts at the repo root: the core rules
// (core-rules.json), then per package the base rules (plain or React) and the package's own
// lint.blocks.mjs, each scoped to its folder (docs/31b-oxlint-mapping.md).
import { globSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { TESTS } from '../eslint-boundaries.js';
import { bundledOnPhones, HERMES_GAPS } from '../hermes-rules/index.js';
import { toOverrides } from './convert.js';
import { REACT_BLOCK } from './react.js';
import { ALL, JS_ONLY, PLAIN_TS, TEST_OFF } from './rules.js';
import { TYPED, TYPED_TEST_OFF } from './typed.js';

const require = createRequire(import.meta.url);
const off = (rules) => Object.fromEntries(rules.map((rule) => [rule, 'off']));

// test-results: Playwright rewrites it while lint runs (ENOENT race).
const IGNORES = [
  '**/dist/**',
  '**/coverage/**',
  '**/*.gen.ts',
  '**/.expo/**',
  '**/playwright-report/**',
  '**/test-results/**',
];
const JS = '**/*.{js,mjs,cjs}';

// docs/62 §4 and part 3: page queries and windows come from @ab/core's page unit, every path is
// written once, in its route object, every request goes through call() and every query key comes
// from a key factory, in every workspace.
const DATA_RULES = {
  'ab/no-hand-paging': 'error',
  'ab/route-from-contract': 'error',
  'ab/no-api-path-literal': 'error',
  'ab/no-api-pair': 'error',
  'ab/query-key-factory': 'error',
};

// docs/57 R16: the web and phone apps and their kits take «now» from the server's clock.
const CLIENT_DIRS = new Set([
  'apps/staff-web',
  'apps/staff-mobile',
  'apps/family-web',
  'apps/family-mobile',
  'packages/web-kit',
  'packages/mobile-kit',
  'packages/client-core',
]);
const clockRules = (dir) => ({ 'ab/no-client-now': CLIENT_DIRS.has(dir) ? 'error' : 'off' });

// Built-ins the phones' Hermes lacks (hermes-rules/): banned in every workspace the phone apps
// bundle; the api, the web apps and web-kit, tools and tests run on Node or evergreen browsers.
const hermesRules = (dir) => ({
  'ab/no-hermes-gaps': bundledOnPhones(dir) ? ['error', ...HERMES_GAPS] : 'off',
});

/** The base rules (plain or React) before the package's own blocks. */
const baseBlocks = ({ react, dir }) => [
  {
    files: ['**/*'],
    rules: { ...ALL, ...TYPED, ...DATA_RULES, ...clockRules(dir), ...hermesRules(dir) },
  },
  { files: ['**/*.ts'], rules: PLAIN_TS },
  // typescript-eslint's eslint-recommended turns these off for .ts/.tsx/.mts/.cts only.
  { files: ['**/*.{js,mjs,cjs,jsx}'], rules: JS_ONLY },
  // A test pins the exact key a factory builds, so it may spell the key out.
  // Tests run on Node, and the Hermes ones take built-ins away to check a fix.
  {
    files: TESTS,
    rules: off([...TEST_OFF, ...TYPED_TEST_OFF, 'ab/query-key-factory', 'ab/no-hermes-gaps']),
  },
  { files: [...TESTS, 'src/time/**'], rules: off(['no-restricted-properties']) },
  ...(react ? [REACT_BLOCK] : []),
];

/**
 * One package: `dir` (repo-relative folder), `react` (reactConfig) and `blocks` (its
 * lint.blocks.js); last, plain JS files lose the type-aware rules (disableTypeChecked).
 */
export function packageOverrides({ dir, react, blocks }) {
  const all = [
    ...baseBlocks({ react, dir }),
    ...blocks,
    { files: [JS], rules: off(Object.keys(TYPED)) },
  ];
  return toOverrides(dir, all);
}

const JS_PLUGINS = [
  { name: 'ab', specifier: new URL('./ab-plugin.js', import.meta.url).pathname },
  { name: 'stylistic', specifier: require.resolve('@stylistic/eslint-plugin') },
  { name: 'react-hooks-js', specifier: require.resolve('eslint-plugin-react-hooks') },
];

/** The root config: `oxlintrc` (core-rules.json) plus every package of `packages`. */
export function compose({ oxlintrc, packages }) {
  const parts = packages.map(packageOverrides);
  return {
    plugins: ['typescript', 'react', 'jsx-a11y'],
    jsPlugins: JS_PLUGINS,
    categories: oxlintrc.categories,
    env: { builtin: true, node: true },
    options: { typeAware: true, reportUnusedDisableDirectives: 'error' },
    ignorePatterns: [...IGNORES, ...parts.flatMap((part) => part.ignorePatterns)],
    rules: oxlintrc.rules,
    overrides: [...oxlintrc.overrides, ...parts.flatMap((part) => part.overrides)],
  };
}

const CORE = require('./core-rules.json');

/** Where workspaces live; mirrors pnpm-workspace.yaml `packages`. */
export const LINT_DIRS = ['apps/*', 'packages/*', 'tools/*', 'e2e', 'docs/design/brand/tools'];

/** The repo-relative workspace folders under `root` that hold a lint.blocks.mjs, sorted. */
export const lintDirs = (root) =>
  globSync(
    LINT_DIRS.map((dir) => `${dir}/lint.blocks.mjs`),
    { cwd: root },
  )
    .map(dirname)
    .sort();

const loadPackage = async (root, dir) => {
  const { default: lint } = await import(pathToFileURL(join(root, dir, 'lint.blocks.mjs')).href);
  return { dir, ...lint };
};

/** The whole repo's config: the core rules, then every workspace under `root` with its blocks. */
export async function repoConfig(root) {
  const packages = await Promise.all(lintDirs(root).map((dir) => loadPackage(root, dir)));
  return compose({ oxlintrc: CORE, packages });
}
