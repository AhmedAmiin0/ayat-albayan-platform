// Built-ins the phone apps' engine lacks: Hermes V1 250829098.0.17 of React Native 0.86.3
// (checked against facebook/hermes lib/VM/JSLib and lib/InternalJavaScript at that tag), and
// AbortSignal's statics, which React Native's abort-controller polyfill leaves out. Jest and
// Vitest run on Node, which has every one of them, so a call passes CI and throws on a phone.
const SORT = 'Hermes on the phones has no Array.prototype.toSorted: use [...x].sort(cmp).';
const none = (what, instead) => `Hermes on the phones has no ${what}: ${instead}.`;
const INTL = 'Collator|DateTimeFormat|NumberFormat|getCanonicalLocales';
const ITERATOR = none('the Iterator global or iterator helpers', 'spread it into an array first');
const HELPERS = 'map|filter|take|drop|flatMap|reduce|toArray|forEach|some|every|find';

/** The `ab/no-hermes-gaps` entries (restricted-syntax.js: selector and message). */
export const HERMES_GAPS = [
  { selector: "MemberExpression[property.name='toSorted']", message: SORT },
  {
    selector: "MemberExpression[object.name=/^(Object|Map)$/][property.name='groupBy']",
    message: none('Object.groupBy or Map.groupBy', 'build the groups with a loop or reduce'),
  },
  {
    selector: "MemberExpression[object.name='Array'][property.name='fromAsync']",
    message: none('Array.fromAsync', 'await Promise.all over an array'),
  },
  {
    selector: "Identifier[name='structuredClone']",
    message: none('structuredClone', 'copy the value explicitly'),
  },
  { selector: "MemberExpression[object.name='Iterator']", message: ITERATOR },
  {
    // Syntax only: a helper chained straight onto an iterator-returning call. Object.keys and
    // friends return arrays; a method of our own that returns an array takes another name.
    selector:
      `CallExpression[callee.property.name=/^(${HELPERS})$/]` +
      '[callee.object.callee.property.name=/^(values|keys|entries|matchAll)$/]' +
      ":not([callee.object.callee.object.name='Object'])",
    message: ITERATOR,
  },
  {
    selector: `MemberExpression[object.name='Intl'][property.name!=/^(${INTL})$/]`,
    message: none(`Intl beyond ${INTL.replaceAll('|', ', ')}`, 'write it without'),
  },
  {
    selector: "MemberExpression[object.name='AbortSignal'][property.name=/^(timeout|any)$/]",
    message: none('AbortSignal.timeout or AbortSignal.any', 'abort from a timer'),
  },
  {
    selector: 'Literal[regex.flags=/v/]',
    message: none('RegExp v (unicodeSets) flag', 'use the u flag'),
  },
];

const PHONE_APP = /^apps\/[\w-]+-mobile$/;

/** The workspaces the phone apps bundle: every package but web-kit (React DOM), and both apps. */
export const bundledOnPhones = (dir) =>
  PHONE_APP.test(dir) || (dir.startsWith('packages/') && dir !== 'packages/web-kit');
