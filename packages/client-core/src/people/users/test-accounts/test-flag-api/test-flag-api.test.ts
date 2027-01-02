import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../../core/http';
import { testFlagCalls } from './test-flag-api';

const ID = '0b6a0b8e-6d1a-4c3e-9a51-6f1c7f0a2b11';

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('testFlagCalls (docs/56)', () => {
  it.each([
    ['user', `/admin/users/${ID}/test`],
    ['student', `/students/${ID}/test`],
  ] as const)('PATCHes the %s switch at %s', async (target, path) => {
    const { client, request } = clientAnswering({ id: ID, is_test: true });
    const flip = testFlagCalls(client)[target];
    await expect(flip({ id: ID, isTest: true })).resolves.toEqual({ id: ID, is_test: true });
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'PATCH', path, body: { is_test: true } }),
    );
  });

  it('throws bad_response for an answer without the flag', async () => {
    const { client } = clientAnswering({ id: ID });
    const flip = testFlagCalls(client).student;
    const failure = await flip({ id: ID, isTest: false }).catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });
});
