import { afterEach, describe, expect, it, vi } from 'vitest';
import { portalApi } from '@ab/web-kit/testing';
import { renderAt } from '@/test/render-at';
import { LessonEntry } from './LessonEntry';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const LESSON = '22222222-2222-4222-8222-222222222222';
const JOIN = { method: 'GET', path: `/portal/lessons/${LESSON}/join-target` };

afterEach(() => mockApi.reset('read'));

describe('/lesson/<id>: the join page or the sent lesson’s page', () => {
  it('no student in the query (a join link): reads the way in', async () => {
    mockApi.onRead(() => undefined);
    renderAt(<LessonEntry lessonId={LESSON} studentId="" />);
    await vi.waitFor(() => expect(mockApi.reads()).toContainEqual(JOIN));
  });

  it('a student in the query: the sent lesson’s page, no join read', async () => {
    const portal = portalApi();
    mockApi.onRead(async ({ path }) => portal(path));
    renderAt(<LessonEntry lessonId={LESSON} studentId="s1" />);
    await vi.waitFor(() => expect(mockApi.reads().length).toBeGreaterThan(0));
    expect(mockApi.reads()).not.toContainEqual(JOIN);
  });
});
