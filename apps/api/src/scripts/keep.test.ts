import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { academy, serverOf, type Academy } from './keep/tests/keep.fakes';

// The record goes to a file by `>`, so nothing else may reach the standard output.

const KEY = 'service-key';
const kept = process.exitCode;

interface Run {
  tables?: Academy;
  stdin?: string;
}

async function ran(argv: string[], { tables = academy(), stdin = '' }: Run = {}) {
  vi.resetModules();
  vi.stubGlobal('fetch', serverOf(tables));
  vi.doMock('node:stream/consumers', () => ({ text: () => Promise.resolve(stdin) }));
  const [out, err]: [string[], string[]] = [[], []];
  const into = (lines: string[]) => (chunk: string | Uint8Array) => lines.push(String(chunk)) > 0;
  vi.spyOn(process.stdout, 'write').mockImplementation(into(out));
  vi.spyOn(process.stderr, 'write').mockImplementation(into(err));
  vi.spyOn(process, 'argv', 'get').mockReturnValue(['node', 'keep.js', ...argv]);
  process.exitCode = undefined;
  await import('./keep');
  await vi.waitFor(() => expect(process.exitCode).toBeDefined());
  const code = process.exitCode;
  vi.restoreAllMocks();
  return { code, out: out.join(''), err: err.join('') };
}

beforeEach(() => {
  vi.stubEnv('SUPABASE_URL', 'https://db.test');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', KEY);
});
afterEach(() => {
  process.exitCode = kept;
  vi.doUnmock('node:stream/consumers');
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('record prints the record alone; compare reads it and ends with 0', async () => {
  const { code, out, err } = await ran(['record']);
  expect({ code, err }).toEqual({ code: 0, err: '' });
  expect(JSON.parse(out)).toMatchObject({ version: 1 });
  const again = await ran(['compare'], { stdin: out });
  expect(again).toEqual({ code: 0, out: expect.stringMatching(/^same: \d+ checked\n$/), err: '' });
});

it('ends with 1 when something differs, and names it', async () => {
  const { out: stdin } = await ran(['record']);
  const tables = { ...academy(), custom_config: [{ key: 'promo', value: 'x', is_public: true }] };
  const { code, out } = await ran(['compare'], { tables, stdin });
  expect([code, out]).toEqual([
    1,
    'new custom_config/promo/value\nnew custom_config/promo/is_public\n',
  ]);
});

it.each([
  ['no record', ['compare'], 'keep failed: this is not a record of `keep record`\n'],
  ['no step', [], 'keep failed: say one of: record, compare\n'],
])('ends with 2 and one line on %s', async (_case, argv, err) => {
  expect(await ran(argv)).toEqual({ code: 2, out: '', err });
});
