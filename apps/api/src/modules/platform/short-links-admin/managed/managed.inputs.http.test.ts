import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { linksApp } from '@/modules/platform/short-links-admin/short-links-admin.app.fakes';

type App = Awaited<ReturnType<typeof linksApp>>;
type Request = Omit<Parameters<App['call']>[0], 'token'>;
const BAD_CODE = 'no';
const NOT_FOUND = [404, { code: 'short_link_not_found', message: 'short_link_not_found' }];
const invalid = (...issues: object[]) => [
  400,
  { code: 'validation_failed', message: 'validation_failed', issues },
];
const missing = (path: string) => ({
  path,
  message: 'Invalid input: expected string, received undefined',
  code: 'invalid_type',
  expected: 'string',
});
const tooBig = (path: string, maximum: number) => ({
  path,
  message: `Too big: expected number to be <=${maximum}`,
  code: 'too_big',
  origin: 'number',
  maximum,
  inclusive: true,
});

// Pins each managed route's answer to a bad input, so moving the routes onto route objects keeps
// the same status, the same body and the same winner when two inputs are bad.
describe('the managed short-link routes refuse bad input as before (docs/19)', () => {
  let t: App;
  beforeAll(async () => {
    t = await linksApp();
  });
  afterAll(() => t.app.close());

  const answer = async (req: Request) => {
    const res = await t.call({ ...req, token: 'admin' });
    return [res.statusCode, res.json<object>()];
  };

  it.each<[string, Request, unknown[]]>([
    [
      'a page size above 100',
      { method: 'GET', url: '/short-links?pageSize=101' },
      invalid(tooBig('pageSize', 100)),
    ],
    [
      'a page past 10000',
      { method: 'GET', url: '/short-links?page=10001' },
      invalid(tooBig('page', 10000)),
    ],
    [
      'a one-letter people search',
      { method: 'GET', url: '/short-links/people?search=a' },
      invalid({
        path: 'search',
        message: 'Too small: expected string to have >=2 characters',
        code: 'too_small',
        origin: 'string',
        minimum: 2,
        inclusive: true,
      }),
    ],
    [
      'an empty create body',
      { method: 'POST', url: '/short-links', payload: {} },
      invalid(missing('title'), missing('targetUrl')),
    ],
    ['a malformed code', { method: 'GET', url: `/short-links/${BAD_CODE}` }, NOT_FOUND],
    [
      'a malformed code to revoke',
      { method: 'POST', url: `/short-links/${BAD_CODE}/revoke` },
      NOT_FOUND,
    ],
    [
      'a malformed code to resend',
      { method: 'POST', url: `/short-links/${BAD_CODE}/resend` },
      NOT_FOUND,
    ],
    [
      'a malformed code with a good patch',
      { method: 'PATCH', url: `/short-links/${BAD_CODE}`, payload: { title: 'x' } },
      NOT_FOUND,
    ],
    [
      'a malformed code with an empty patch: the body wins',
      { method: 'PATCH', url: `/short-links/${BAD_CODE}`, payload: {} },
      invalid({ path: '', message: 'empty_update', code: 'custom' }),
    ],
  ])('%s', async (_name, req, expected) => {
    expect(await answer(req)).toEqual(expected);
  });
});
