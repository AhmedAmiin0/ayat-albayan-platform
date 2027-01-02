import { meetingRoomRoutes } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { answeringCall, parsedCall } from '../../../../core/http/testing/answering-call';
import { meetingByLinkQueryOptions } from '../meeting-by-link.query-options';

const token = 'Ab_-0123456789012345678901234567890123456789'.slice(0, 43);
const meeting = { id: '33333333-3333-4333-8333-333333333333' };

describe('meetingByLinkQueryOptions', () => {
  it('asks which meeting the token names, one cache entry per token', async () => {
    const api = answeringCall(meeting);
    const query = meetingByLinkQueryOptions(api.call, token);
    expect(query.queryKey).toEqual(meetingRoomRoutes.byLink.key.of({ token }));
    await expect(query.queryFn()).resolves.toEqual(meeting);
    expect(api.reads()).toEqual([{ method: 'GET', path: `/meetings/by-link/${token}` }]);
  });

  it('is read fresh each time: never on disk, never kept, never retried', () => {
    const query = meetingByLinkQueryOptions(answeringCall(meeting).call, token);
    expect(query).toMatchObject({ meta: { noPersist: true }, gcTime: 0, retry: false });
  });

  it('lets a refusal through: an unknown link, or a login that may not enter', async () => {
    const api = parsedCall();
    api.onRead(() => Promise.reject(new ApiError(403)));
    const asked = meetingByLinkQueryOptions(api.call, token).queryFn();
    await expect(asked).rejects.toThrow('API 403');
  });
});
