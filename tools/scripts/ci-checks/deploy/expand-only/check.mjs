// guard:expand-only's verdict on one added migration (docs/09 «Migrations and the rolling deploy»).
// A deploy migrates first and then rolls the API copies one at a time, so copies still on the old
// code serve against the new schema: a migration may only expand it. The contract step (removing
// what the code stopped using in an earlier release) passes only with a header line in the
// file's leading comment block that gives the reason and the PR that stopped using it.
import { kindsOf, madeIn, tablesCreated } from './rules.mjs';
import { statements } from './sql.mjs';

const LEADING = /^\s*(?:--.*)?$/;
const CONTRACT = /^\s*--\s*contract:(.*)$/i;
const NAMES_PR = /\w.*#\d+\b/;

/** Every destructive statement: `{ line, kind, text }`, in file order. */
export function findings(sql) {
  const list = statements(sql);
  const made = { ...madeIn(list.map((s) => s.words)), tables: new Set() };
  return list.flatMap(({ line, words, text }) => {
    const kinds = kindsOf(words, made);
    tablesCreated(words).forEach((table) => made.tables.add(table));
    return kinds.map((kind) => ({ line, kind, text }));
  });
}

/** What follows `-- contract:` in the file's leading comment block, or null. */
function contractReason(sql) {
  const lines = sql.split(/\r?\n/);
  const end = lines.findIndex((line) => !LEADING.test(line));
  const header = end === -1 ? lines : lines.slice(0, end);
  const hit = header.map((line) => CONTRACT.exec(line)).find((m) => m !== null);
  return hit === undefined ? null : hit[1].trim();
}

const STATES = [
  ['clean', ({ found }) => found.length === 0],
  ['waived', ({ reason }) => reason !== null && NAMES_PR.test(reason)],
  ['no-pr', ({ reason }) => reason !== null],
  ['failed', () => true],
];

/** The states that fail the gate. */
export const FAILING = new Set(['no-pr', 'failed']);

/** `{ state, found, reason }`: clean, waived by a contract header, no-pr or failed. */
export function verdict(sql) {
  const facts = { found: findings(sql), reason: contractReason(sql) };
  const [state] = STATES.find(([, holds]) => holds(facts)) ?? ['failed'];
  return { state, ...facts };
}
