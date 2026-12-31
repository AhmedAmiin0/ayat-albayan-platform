import { SAVE_NUMBER_ERRORS } from '@ab/shared';
import { waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { button, forget, mockApi, open, press, say, willFail } from './save-number-harness';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const W = t.inbox.saveNumber;
const refusal = (code: string) => new ApiError(code === 'thread_not_found' ? 404 : 409, { code });
const said = (message: string) =>
  waitFor(() => expect(say).toHaveBeenLastCalledWith({ tone: 'error', message }));

afterEach(forget);

describe('the number is not saved', () => {
  it.each(SAVE_NUMBER_ERRORS)('%s: says why, and can be pressed again', async (code) => {
    await open();
    willFail(refusal(code));
    await press();
    await said(W.errors[code]);
    expect((await button()).disabled).toBe(false);
  });

  it.each([
    ['a role that may not', new ApiError(403, { code: 'save_number_forbidden' })],
    ['a server fault', new ApiError(500)],
    ['no answer', new TypeError('Failed to fetch')],
  ])('%s: the general words, and can be pressed again', async (_label, error) => {
    await open();
    willFail(error);
    await press();
    await said(t.common.error);
    expect((await button()).disabled).toBe(false);
  });

  it('a second press takes the first refusal away while it waits', async () => {
    await open();
    willFail(refusal('own_number'));
    await press();
    await said(W.errors.own_number);
    mockApi.onWrite(() => new Promise(() => undefined));
    await press();
    await waitFor(() => expect(say).toHaveBeenLastCalledWith(null));
  });
});
