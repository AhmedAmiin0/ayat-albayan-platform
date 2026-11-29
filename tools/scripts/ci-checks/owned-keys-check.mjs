// Code-owned settings keys must not be written by a migration (docs/26 §5, 26-P0): the send gate
// and the Google sync switches are changed only through their module routes, so a migration can
// never turn sending on (staging holds real families). Old seeding migrations (142, 162, 610) sit
// at or below CUTOFF. Usage: node tools/scripts/owned-keys-check.mjs [migrationsDir] exit 1 = a
// newer migration writes one.
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const DIR = 'packages/db/supabase/migrations';
export const CUTOFF = '20261023000621';
export const OWNED_KEYS = [
  'messaging_enabled',
  'auto_messages_enabled',
  'crm_cutover_done',
  'comms_source',
  'google_sync_enabled',
  'google_sync_mode',
];
// insert (incl. on conflict upserts), update, delete or merge on public.settings / settings.
// A write into settings (also "public"."settings", the Studio / db diff form) or a call of the
// security-definer writers from migration 630 (config_set / config_seed).
const WRITE =
  /\b(insert\s+into|update(\s+only)?|delete\s+from|merge\s+into)\s+("?public"?\s*\.\s*)?"?settings"?(?![\w$])|\bconfig_(set|seed)\s*\(/i;
// COPY puts its rows after the `;`, so the key is never in the same statement: any COPY into
// settings fails.
const COPY = /\bcopy\s+("?public"?\s*\.\s*)?"?settings"?(?![\w$])[\s\S]*?\bfrom\b/i;

/**
 * true when the file's 14-digit number is above the cutoff; a name without one is checked too (fail
 * safe).
 */
export function newerThan(name, cutoff = CUTOFF) {
  const m = /^(\d{14})_/.exec(name);
  return m ? m[1] > cutoff : true;
}

const quoteEnd = (sql, i, q) => {
  let j = i + 1;
  while (j < sql.length) {
    if (sql[j] === q && sql[j + 1] === q) j += 2;
    else if (sql[j] === q) return j + 1;
    else j += 1;
  }
  return sql.length;
};

/**
 * Splits SQL into statements on top-level `;`. Comments go; quoted strings stay (the keys are
 * string literals); each dollar-quoted body is set aside as `BODY` and split on its own, so a
 * plpgsql `update public.settings … 'messaging_enabled'` is one statement of its body.
 */
export function statements(sql) {
  const s = { out: [], cur: '', i: 0 };
  while (s.i < sql.length) {
    const step = SQL_STEPS.find(([starts]) => starts(sql, s.i))?.[1] ?? plainChar;
    step(sql, s);
  }
  flush(s);
  return s.out;
}

const flush = (s) => {
  if (s.cur.trim()) s.out.push(s.cur.trim());
  s.cur = '';
};
const endOr = (sql, e, skip) => (e < 0 ? sql.length : e + skip);
const dollarTag = (sql, i) => /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i, i + 64));

function lineComment(sql, s) {
  s.i = endOr(sql, sql.indexOf('\n', s.i), 0);
}

function blockComment(sql, s) {
  s.i = endOr(sql, sql.indexOf('*/', s.i + 2), 2);
  s.cur += ' ';
}

function quoted(sql, s) {
  const e = quoteEnd(sql, s.i, sql[s.i]);
  s.cur += sql.slice(s.i, e);
  s.i = e;
}

function dollarBody(sql, s) {
  const [tag] = dollarTag(sql, s.i);
  const e = sql.indexOf(tag, s.i + tag.length);
  const end = e < 0 ? sql.length : e;
  s.out.push(...statements(sql.slice(s.i + tag.length, end)));
  s.cur += ' BODY ';
  s.i = endOr(sql, e, tag.length);
}

function semicolon(sql, s) {
  flush(s);
  s.i += 1;
}

function plainChar(sql, s) {
  s.cur += sql[s.i];
  s.i += 1;
}

const SQL_STEPS = [
  [(sql, i) => sql.startsWith('--', i), lineComment],
  [(sql, i) => sql.startsWith('/*', i), blockComment],
  [(sql, i) => sql[i] === "'" || sql[i] === '"', quoted],
  [(sql, i) => dollarTag(sql, i) !== null, dollarBody],
  [(sql, i) => sql[i] === ';', semicolon],
];

/** The owned keys a statement writes: a settings write naming the key as a quoted literal. */
export function writtenKeys(stmt) {
  if (COPY.test(stmt)) return ['<copy into settings>'];
  if (!WRITE.test(stmt)) return [];
  // Any quoting (SQL '', JSON "" inside a literal) and any case.
  return OWNED_KEYS.filter((k) =>
    new RegExp(`(?<![A-Za-z0-9_])${k}(?![A-Za-z0-9_])`, 'i').test(stmt),
  );
}

/** Every owned key the migration writes, as `<file>: …` messages (empty = fine). */
export function checkMigration(name, sql) {
  const keys = new Set(statements(sql).flatMap(writtenKeys));
  return [...keys].map(
    (k) =>
      `${name}: writes settings key '${k}' — owned by code (docs/26 §5); change it through its module route, never a migration`,
  );
}

/** The files above the cutoff and what each one writes. */
export function checkDir(dir = DIR, cutoff = CUTOFF) {
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.sql') && newerThan(f, cutoff))
    .sort();
  return {
    files,
    errors: files.flatMap((f) => checkMigration(f, readFileSync(`${dir}/${f}`, 'utf8'))),
  };
}

function main() {
  const { files, errors } = checkDir(process.argv[2] ?? DIR);
  for (const e of errors) console.error(`::error::${e}`);
  console.log(
    `${files.length} migrations after ${CUTOFF} checked for owned settings keys, ${errors.length} problems`,
  );
  process.exit(errors.length ? 1 : 0);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
