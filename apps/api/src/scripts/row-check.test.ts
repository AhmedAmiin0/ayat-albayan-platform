import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// The first load of the settings takes seconds: here no test's time limit counts it.
import '@/config/env/env';
import './read-row';

// deploy/staging/roll.sh decides on the exit code alone.

const KEY = 'service-key';

/** What the entry prints and the code it ends with; `answer` is what the database says. */
async function ran(answer: Response): Promise<{ code: unknown; out: string; err: string }> {
  vi.stubGlobal('fetch', () => Promise.resolve(answer));
  const [out, err]: [string[], string[]] = [[], []];
  const into = (lines: string[]) => (chunk: string | Uint8Array) => lines.push(String(chunk)) > 0;
  vi.spyOn(process.stdout, 'write').mockImplementation(into(out));
  vi.spyOn(process.stderr, 'write').mockImplementation(into(err));
  const code = await new Promise((resolve) => {
    vi.spyOn(process, 'exit').mockImplementation((given) => {
      resolve(given);
      return undefined as never;
    });
    void import('./row-check');
  });
  return { code, out: out.join(''), err: err.join('') };
}

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('SUPABASE_URL', 'https://db.test');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', KEY);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('one row: ends with 0', async () => {
  const end = await ran(Response.json([{ id: 'r1' }]));
  expect(end).toEqual({ code: 0, out: 'row check: one row read\n', err: '' });
});

it.each([
  ['a refused key', () => Response.json({ message: `bad key ${KEY}` }, { status: 401 }), /401/],
  ['an empty list', () => Response.json([]), /no row/],
])('%s: ends with 1 and one line without a value', async (_case, answer, reason) => {
  const end = await ran(answer());
  expect(end).toMatchObject({ code: 1, out: '' });
  expect(end.err).toMatch(/^row check failed: [^\n]+\n$/);
  expect(end.err).toMatch(reason);
  expect(end.err).not.toMatch(/service-key|db\.test/);
});

it('a wrong setting: ends with 1 and names the setting, never its value', async () => {
  vi.stubEnv('WORKER_KICK_SECRET', 'short-text');
  const end = await ran(Response.json([{ id: 'r1' }]));
  const err = 'row check failed: wrong settings: WORKER_KICK_SECRET\n';
  expect(end).toEqual({ code: 1, out: '', err });
});

describe('the store of the tickets', () => {
  const ROW = () => Response.json([{ id: 'r1' }]);
  const UNREADABLE = 'redis://:ab/cd@ayat-queue:6379';

  it.each([
    ['a password that ends the address too early', UNREADABLE],
    ['a password the store refuses', 'redis://:ab-cd@ayat-queue:6379'],
    ['a password the client cannot decode', 'redis://:ab%zz@ayat-queue:6379'],
    ['no address', ''],
  ])('%s: ends with 1 when the delivery needs it', async (_, url) => {
    vi.stubEnv('WORK_DELIVERY', 'bullmq');
    vi.stubEnv('WORK_QUEUE_URL', url);
    const err = 'row check failed: wrong settings: WORK_QUEUE_URL\n';
    expect(await ran(ROW())).toEqual({ code: 1, out: '', err });
  });

  it('the same address stops nothing while the work comes from the table', async () => {
    vi.stubEnv('WORK_QUEUE_URL', UNREADABLE);
    expect(await ran(ROW())).toMatchObject({ code: 0, err: '' });
  });

  it('an address that can be read passes', async () => {
    vi.stubEnv('WORK_DELIVERY', 'bullmq');
    vi.stubEnv('WORK_QUEUE_URL', 'redis://:abcd@ayat-queue:6379');
    expect(await ran(ROW())).toMatchObject({ code: 0, err: '' });
  });
});
