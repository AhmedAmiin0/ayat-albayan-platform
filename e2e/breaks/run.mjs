import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import postgres from 'postgres';
import { OBJECTS, TEXT } from './list.mjs';
import { broken, textOf } from './texts.mjs';

process.loadEnvFile(join(import.meta.dirname, '../.env'));
const url = process.env.DATABASE_URL;
if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error('only the database of this machine');
const sql = postgres(url, { max: 1, onnotice: () => undefined });
const OUT = '/tmp/break.json';

const cases = (suite, path = []) => [
  ...(suite.specs ?? []).map((s) => ({ where: [...path, s.title].join(' › '), ok: s.ok, file: s.file, error: s.tests[0]?.results[0]?.error?.message })),
  ...(suite.suites ?? []).flatMap((s) => cases(s, s.title === s.file ? path : [...path, s.title])),
];

/** Runs every database case; answers how many ran and which failed. */
function ask(setup = '') {
  rmSync(OUT, { force: true });
  const env = { ...process.env, BREAK_OUT: OUT, BREAK_SETUP: setup };
  let said = '';
  try {
    execFileSync('pnpm', ['exec', 'playwright', 'test', '-c', 'breaks/breaks.config.ts'], { cwd: join(import.meta.dirname, '..'), env, stdio: 'pipe' });
  } catch (e) { said = String(e.stdout) + String(e.stderr); }
  let report;
  try { report = JSON.parse(readFileSync(OUT, 'utf8')); } catch { throw new Error(`no report: ${said.slice(-2000)}`); }
  const all = report.suites.flatMap((s) => cases(s));
  if (all.length === 0) throw new Error(`no case ran: ${JSON.stringify(report.errors).slice(0, 2000)}`);
  return { ran: all.length, red: all.filter((c) => !c.ok) };
}

async function planOf(change) {
  if (change.from !== undefined) return { apply: broken(change), undo: textOf(change) };
  if (!change.constraint) return change;
  const [{ def }] = await sql`select pg_get_constraintdef(oid) as def from pg_constraint where conname = ${change.constraint}`;
  const drop = `alter table public.work_items drop constraint ${change.constraint}`;
  const add = (d) => `alter table public.work_items add constraint ${change.constraint} ${d}`;
  return change.check
    ? { apply: `${drop}; ${add(`check (${change.check})`)}`, undo: `${drop}; ${add(later(def))}` }
    : { apply: drop, undo: add(later(def)) };
}

/** A row that a broken check let in must not stop the check from coming back. */
function later(def) { return `${def.replace(/ NOT VALID$/, '')} not valid`; }

const clean = (text) => text.replace(/\u001b\[[0-9;]*m/g, '').replace(/\s+/g, ' ').slice(0, 140);
const [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number);
const mine = [...TEXT, ...OBJECTS].filter((_, i) => i % parts === part - 1);

const first = ask('1');
console.log(`UNBROKEN ran=${first.ran} red=${first.red.length}`);
for (const c of first.red) console.log(`  ${c.file} | ${c.where} | ${clean(c.error ?? '')}`);
if (first.red.length) process.exit(1);

const silent = [];
const unfit = [];
for (const change of mine) {
  const { apply, undo } = await planOf(change);
  try { await sql.unsafe(apply); } catch (e) { unfit.push(change.id); console.log(`UNFIT ${change.id}: ${clean(e.message)}`); continue; }
  const { ran, red } = ask();
  await sql.unsafe(undo);
  if (red.length === 0) silent.push(change.id);
  console.log(`${red.length ? 'NOTICED' : 'SILENT '} ${change.id} (${red.length} of ${ran})`);
  for (const c of red.slice(0, 3)) console.log(`    ${c.file.split('/').pop()} | ${c.where} | ${clean(c.error ?? '')}`);
}
const last = ask();
console.log(`AFTER ran=${last.ran} red=${last.red.length}`);
console.log(`SUM part=${part}/${parts} breaks=${mine.length} silent=${silent.length} unfit=${unfit.length}`);
console.log(`SILENT: ${silent.join(', ')}`);
await sql.end();
if (last.red.length) process.exit(1);
