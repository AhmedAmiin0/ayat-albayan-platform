import { afterEach, expect, it, vi } from 'vitest';
import { academy, serverOf } from './keep/tests/keep.fakes';

// The record goes to a file by `>`, so nothing else may reach the standard output.

const kept = process.exitCode;

afterEach(() => {
  process.exitCode = kept;
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// The import loads the whole program, which a busy machine does slowly.
it('prints the record alone', { timeout: 60_000 }, async () => {
  vi.stubEnv('SUPABASE_URL', 'https://db.test');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'k');
  vi.stubGlobal('fetch', serverOf(academy()));
  vi.spyOn(process, 'argv', 'get').mockReturnValue(['node', 'keep.js', 'record']);
  const out: string[] = [];
  vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => out.push(String(chunk)) > 0);
  process.exitCode = undefined;
  await import('./keep');
  await vi.waitFor(() => expect(process.exitCode).toBe(0), { timeout: 20_000 });
  expect(JSON.parse(out.join(''))).toMatchObject({ version: 1 });
});
