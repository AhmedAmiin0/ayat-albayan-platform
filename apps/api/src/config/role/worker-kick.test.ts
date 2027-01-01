import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { internalToken, kickWorker, validInternalToken } from './worker-kick';

// h1 (docs/36): the kick goes through the core and still never throws.
vi.mock('./app-role', () => ({
  appRole: () => 'api',
  peerUrls: () => [],
  workerUrl: () => 'http://worker.invalid:3001',
}));
const TODAY = { SUPABASE_SERVICE_ROLE_KEY: 'k' };
const settings = vi.hoisted(() => ({ env: {} as Record<string, string> }));
vi.mock('@/config/env/env', () => ({ loadEnv: () => settings.env }));

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  settings.env = TODAY;
  warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('kickWorker', () => {
  it('POSTs the kick route with the internal token', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetch);
    await kickWorker('sender');
    const [url, init] = fetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://worker.invalid:3001/internal/jobs/sender/kick?wait=0');
    expect(init.method).toBe('POST');
    expect(Object.keys(init.headers ?? {})).toEqual(['x-ab-internal']);
    expect(warn).not.toHaveBeenCalled();
  });

  it('a non-2xx is logged with its status, never thrown', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('no', { status: 503 })));
    await expect(kickWorker('sender')).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledWith('sender: worker kick: answered 503, left for its next poll');
  });

  it('a refused worker is logged, never thrown', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    await expect(kickWorker('sender')).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('sender: worker kick: failed'));
  });
});

describe('kickWorker options (docs/42 42-7, 42-8)', () => {
  it('names the lane and asks to wait in the query', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 202 }));
    vi.stubGlobal('fetch', fetch);
    await kickWorker('sender', { lane: 'chat', wait: true });
    const [url] = fetch.mock.calls[0] as [string];
    expect(url).toBe('http://worker.invalid:3001/internal/jobs/sender/kick?lane=chat&wait=1');
  });
});

describe('the internal token', () => {
  const OLD = '0rTr4yqPwZObB-D81DVInrasPjk95-EogK3L5VtURwo';
  const tokenWith = (env: Record<string, string>): string => {
    settings.env = env;
    return internalToken();
  };

  it("nothing set: the token is today's", () => {
    expect(internalToken()).toBe(OLD);
    expect(validInternalToken(OLD)).toBe(true);
  });

  it('a new database key alone does not change it', () => {
    expect(tokenWith({ ...TODAY, SUPABASE_SECRET_KEY: 'sb_secret_test' })).toBe(OLD);
  });

  it('an own secret signs, and the old token is still accepted', () => {
    const own = tokenWith({ ...TODAY, WORKER_KICK_SECRET: 'own' });
    expect(own).toBe(tokenWith({ SUPABASE_SERVICE_ROLE_KEY: 'own' }));
    settings.env = { ...TODAY, WORKER_KICK_SECRET: 'own' };
    expect(validInternalToken(own)).toBe(true);
    expect(validInternalToken(OLD)).toBe(true);
  });

  it.each([TODAY, { ...TODAY, WORKER_KICK_SECRET: 'own' }])(
    'a token of another secret, none, or an empty one is refused',
    (env) => {
      const foreign = tokenWith({ SUPABASE_SERVICE_ROLE_KEY: 'foreign' });
      settings.env = env;
      const answers = [foreign, undefined, '', 'own'].map(validInternalToken);
      expect(answers).toEqual([false, false, false, false]);
    },
  );
});
