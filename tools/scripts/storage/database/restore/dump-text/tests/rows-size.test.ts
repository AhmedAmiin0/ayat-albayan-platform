import assert from 'node:assert/strict';
import { test } from 'node:test';
import { framed } from '../../testing/schema-text/index.ts';
import { linesOf, readRows } from '../index.ts';

const CHUNK = 65_536;

/** A text in pieces as large as a pipe hands them on. */
async function* piped(text: string): AsyncGenerator<string> {
  for (let at = 0; at < text.length; at += CHUNK)
    yield await Promise.resolve(text.slice(at, at + CHUNK));
}

/** Seconds of the processor since `from`: a busy machine does not make them longer. */
function workSince(from: NodeJS.CpuUsage): number {
  const { user, system } = process.cpuUsage(from);
  return (user + system) / 1_000_000;
}

const table = (lines: string): string =>
  framed(`COPY public.messages (id, body) FROM stdin;\n${lines}\\.\n\n\n`);

test('300,000 lines take a few seconds at most', async () => {
  const body = 'a message of a normal length, with some words in it '.repeat(4);
  const text = table(Array.from({ length: 300_000 }, (_, n) => `${n}\t${body}\n`).join(''));
  const from = process.cpuUsage();
  const all = await readRows(linesOf(piped(text)));
  assert.equal(all['public.messages']?.rows, 300_000);
  const work = workSince(from);
  assert.ok(work < 8, `${work} s`);
});

test('one line of 5 MB is one row, and its last sign counts', async () => {
  const long = 'x'.repeat(5_000_000);
  const from = process.cpuUsage();
  const [one, other] = await Promise.all(
    ['y', 'z'].map((end) => readRows(linesOf(piped(table(`1\t${long}${end}\n`))))),
  );
  assert.equal(one?.['public.messages']?.rows, 1);
  assert.notDeepEqual(one, other);
  const work = workSince(from);
  assert.ok(work < 2, `${work} s`);
});
