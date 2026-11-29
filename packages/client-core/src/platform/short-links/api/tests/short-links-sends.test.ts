import type { ShortLinkCreate } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { shortLinkSends } from '../short-links-sends';
import { detail } from '../../short-links.test-util';

const sentDetail = { ...detail, send: { queued: 1, failed: 1 } };

const sent = (api: ReturnType<typeof answeringCall>) =>
  api.writes().map(({ method, path, body }) => [method, path, body]);

describe('short link writes', () => {
  it('creates and resends with the send counts', async () => {
    const api = answeringCall(sentDetail);
    const sends = shortLinkSends(api.call);
    const body: ShortLinkCreate = {
      title: 't',
      targetUrl: 'https://meet.google.com/x',
      maxUsers: null,
      audience: 'anyone',
      profileIds: [],
      phones: [],
      sendWhatsapp: false,
    };
    await expect(sends.create(body)).resolves.toEqual(sentDetail);
    expect(sent(api)).toEqual([['POST', '/short-links', body]]);
    await expect(sends.resend('K7q2M9xT')).resolves.toEqual(sentDetail);
    expect(sent(api).at(-1)).toEqual(['POST', '/short-links/K7q2M9xT/resend', undefined]);
  });

  it('updates and revokes, answering the detail', async () => {
    const api = answeringCall(detail);
    const sends = shortLinkSends(api.call);
    await expect(sends.update({ code: 'K7q2M9xT', body: { title: 'x' } })).resolves.toEqual(detail);
    expect(sent(api)).toEqual([['PATCH', '/short-links/K7q2M9xT', { title: 'x' }]]);
    await sends.revoke('K7q2M9xT');
    expect(sent(api).at(-1)).toEqual(['POST', '/short-links/K7q2M9xT/revoke', undefined]);
  });
});
