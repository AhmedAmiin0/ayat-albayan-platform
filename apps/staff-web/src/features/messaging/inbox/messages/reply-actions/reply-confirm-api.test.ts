import { afterEach, describe, expect, it, vi } from 'vitest';
import { confirmReplyLesson } from './reply-confirm-api';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const LESSON = 'a1000000-0000-4000-8000-000000000001';
const MOVED = { id: LESSON, starts_at: '2099-10-04T14:00:00.000Z', status: 'confirmed' };

afterEach(() => mockApi.reset('write'));

describe('confirmReplyLesson', () => {
  it('sales confirms through the sales lesson route and gets its strict answer', async () => {
    mockApi.onWrite(() => MOVED);
    await expect(confirmReplyLesson({ lessonId: LESSON, route: 'sales' })).resolves.toEqual(MOVED);
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: `/sales/lessons/${LESSON}/confirm`,
      body: undefined,
    });
  });

  it('an admin confirms through the lesson route', async () => {
    mockApi.onWrite(() => ({}));
    await expect(confirmReplyLesson({ lessonId: LESSON, route: 'admin' })).rejects.toThrow();
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: `/lessons/${LESSON}/confirm`,
      body: undefined,
    });
  });

  it('refuses a sales answer that is not the moved lesson', async () => {
    mockApi.onWrite(() => ({ id: 'l-1', status: 'confirmed' }));
    await expect(confirmReplyLesson({ lessonId: LESSON, route: 'sales' })).rejects.toThrow();
  });
});
