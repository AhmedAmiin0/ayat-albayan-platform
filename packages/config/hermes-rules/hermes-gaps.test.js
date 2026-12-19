import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lintCode } from '../oxlint/testing/lint-code.js';
import { bundledOnPhones, HERMES_GAPS } from './hermes-gaps.js';

const blocks = [{ files: ['**/*'], rules: { 'ab/no-hermes-gaps': ['error', ...HERMES_GAPS] } }];
const BANNED = [
  'xs.toSorted(byStart);',
  'xs?.toSorted();',
  'Object.groupBy(xs, keyOf);',
  'Map.groupBy(xs, keyOf);',
  'void Array.fromAsync(chunks);',
  'const copy = structuredClone(value);',
  'Iterator.from(it);',
  "new Intl.Segmenter('ar');",
  "new Intl.ListFormat('ar', { type: 'conjunction' });",
  "new Intl.PluralRules('ar');",
  'AbortSignal.timeout(5000);',
  'AbortSignal.any([a, b]);',
  '/\\p{L}/v.test(s);',
];
const ALLOWED = [
  '[...xs].sort(byStart);',
  'xs.filter(f).sort(byStart);',
  'xs.toReversed(); xs.toSpliced(0, 1); xs.with(0, 1); xs.findLast(f); xs.at(-1);',
  'new Set(a).union(b); z.union([a, b]); lodash.groupBy(xs, keyOf);',
  "Object.hasOwn(o, 'k'); 'ab'.replaceAll('a', 'b'); Promise.withResolvers();",
  "new Intl.NumberFormat('ar'); new Intl.DateTimeFormat('ar'); new Intl.Collator('ar');",
  "/\\p{L}/u.test(s); const v = 'v'; controller.abort();",
];
const pathOf = (i) => `src/c${i}.ts`;
const files = Object.fromEntries([...BANNED, ...ALLOWED].map((code, i) => [pathOf(i), code]));
const found = lintCode({ blocks, files });
const rulesIn = (i) => found.filter((d) => d.file === pathOf(i)).map((d) => d.rule);

test('each built-in the phones lack is reported once', () => {
  BANNED.forEach((code, i) => assert.deepEqual(rulesIn(i), ['ab/no-hermes-gaps'], code));
});

test('what Hermes has, and lookalikes such as z.union, pass', () => {
  ALLOWED.forEach((code, i) => assert.deepEqual(rulesIn(BANNED.length + i), [], code));
});

test('toSorted: the message says to copy, then sort', () => {
  const [sorted] = found.filter((d) => d.file === pathOf(0));
  assert.match(sorted?.message ?? '', /use \[\.\.\.x\]\.sort\(cmp\)/);
});

test('the workspaces the phones bundle: every package and the two phone apps', () => {
  const bundled = [
    'packages/client-core',
    'packages/web-kit',
    'apps/staff-mobile',
    'apps/family-mobile',
  ];
  const not = ['apps/api', 'apps/staff-web', 'apps/family-web', 'tools/scripts', 'e2e'];
  assert.deepEqual(bundled.filter(bundledOnPhones), bundled);
  assert.deepEqual(not.filter(bundledOnPhones), []);
});
