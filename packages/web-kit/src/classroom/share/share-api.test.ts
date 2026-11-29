import { afterEach, describe, expect, it, vi } from 'vitest';
import { grantShareFor } from './share-api';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', () => ({
  call: (request: unknown) => mockApi.call(request),
}));

const LESSON = '00000000-0000-4000-8000-000000000001';
const MEETING = '00000000-0000-4000-8000-000000000002';

describe('grantShareFor', () => {
  afterEach(() => mockApi.reset());

  it('posts {allow} to the lesson share route', async () => {
    await grantShareFor(`lesson-${LESSON}`)?.({ identity: 'guest-1', allow: true });
    const path = `/lessons/${LESSON}/room/participants/guest-1/share`;
    expect(mockApi.writes().at(-1)).toEqual({ method: 'POST', path, body: { allow: true } });
  });

  it('posts {allow} to the meeting share route', async () => {
    await grantShareFor(`meeting-${MEETING}`)?.({ identity: 'guest-1', allow: false });
    const path = `/meetings/${MEETING}/participants/guest-1/share`;
    expect(mockApi.writes().at(-1)).toEqual({ method: 'POST', path, body: { allow: false } });
  });

  it('has no share route for a room of neither kind', () => {
    expect(grantShareFor('other')).toBeNull();
  });
});
