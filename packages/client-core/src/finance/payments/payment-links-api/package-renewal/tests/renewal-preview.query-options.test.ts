import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../../core/http';
import { answeringCall, parsedCall } from '../../../../../core/http/testing/answering-call';
import { packageRenewalKeys } from '../package-renewal.keys';
import { renewalPreviewQuery } from '../renewal-preview.query-options';

const list = {
  problems: ['payments_off'],
  rows: [
    {
      subscription_id: 'p1',
      student: { id: 's1', name: 'طالبة تجريبية' },
      ended_at: '2026-12-28T17:00:00Z',
      verdict: 'send',
      last_price: 145,
      last_currency: 'SAR',
      amount: 145,
      currency: 'SAR',
      original: null,
      text: 'نص الرسالة',
    },
  ],
  total: 1,
};

describe('renewalPreviewQuery', () => {
  it('reads the list of finished packages under the route key', async () => {
    const api = answeringCall(list);
    const query = renewalPreviewQuery(api.call);
    expect(query.queryKey).toEqual(packageRenewalKeys.preview.of({}));
    await expect(query.queryFn()).resolves.toEqual(list);
    expect(api.requests()).toEqual([{ method: 'GET', path: '/admin/package-renewals/preview' }]);
  });

  it('is read anew each time the question opens: a template approved meanwhile counts', () => {
    const query = renewalPreviewQuery(answeringCall(list).call);
    expect([query.staleTime, query.gcTime]).toEqual([0, 0]);
  });

  it('a build without the payments answers 404, and that reaches the caller', async () => {
    const api = parsedCall();
    api.onRead(() => {
      throw new ApiError(404, { code: 'not_found' });
    });
    await expect(renewalPreviewQuery(api.call).queryFn()).rejects.toMatchObject({ status: 404 });
  });
});
