import type { ChannelCard } from '@ab/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { channelMessage, channelPage } from '@ab/web-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { TeacherThread } from '@/features/teaching/student-channel/TeacherThread';

const navigate = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  useNavigate: () => navigate,
}));

const STUDENT = 'b1111111-1111-4111-8111-111111111111';
const LESSON = 'a1111111-1111-4111-8111-111111111111';
const REQ = 'c1111111-1111-4111-8111-111111111111';
const NOW = '2026-12-18T14:10:00.000Z';
const words = t.studentChannel.cards;
const request: ChannelCard = {
  ...{ type: 'reschedule_request', request_id: REQ, lesson_id: LESSON },
  proposed_starts_at: '2026-12-20T15:00:00.000Z',
};
const card = channelMessage({
  ...{ id: 'k1', kind: 'card', card: request, body: '', sender_role: 'system', sender_name: '' },
});
const resource = channelMessage({
  ...{ id: 'k2', kind: 'card', body: '', sender_role: 'system', sender_name: '' },
  card: { type: 'lesson_resource', resource_id: REQ, lesson_id: LESSON, kind: 'file' },
});
const base = `/teachers/me/channels/${STUDENT}`;
const READS: Record<string, unknown> = {
  [`${base}/messages`]: channelPage({ messages: [card, resource] }),
  [`${base}/running-lesson`]: {
    running: {
      ...{ lesson_id: LESSON, started_at: NOW, inside: true },
      ends_at: '2026-12-18T14:55:00.000Z',
    },
    server_now: NOW,
  },
  [`${base}/lesson-window`]: { next: null, server_now: NOW },
};
const show = () => {
  const off = { enabled: false, peers: [] };
  mockApi.onRead(async ({ path }) => READS[path.split('?')[0] ?? ''] ?? off);
  const options = { queries: { retry: false }, mutations: { retry: false } };
  const client = new QueryClient({ defaultOptions: options });
  render(
    <QueryClientProvider client={client}>
      <TeacherThread studentId={STUDENT} tz="Asia/Riyadh" />
    </QueryClientProvider>,
  );
};

describe('the teacher thread on the web', () => {
  afterEach(() => {
    mockApi.reset();
    navigate.mockReset();
  });

  it('the live lesson is pinned; «back to the lesson» opens its room', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: t.lessonLive.back }));
    expect(navigate).toHaveBeenCalledWith({
      to: '/classroom/$lessonId',
      params: { lessonId: LESSON },
    });
  });

  it('accept answers the family request on her own route', async () => {
    mockApi.onWrite(async () => ({ id: LESSON }));
    show();
    fireEvent.click(await screen.findByRole('button', { name: words.accept }));
    fireEvent.click(screen.getByRole('button', { name: words.accept }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual(
        expect.objectContaining({ method: 'POST', path: `/teachers/me/requests/${REQ}/accept` }),
      ),
    );
  });

  it('a clash refuses the accept and says so; decline is its own route', async () => {
    mockApi.onWrite(async ({ path }) => {
      if (path.endsWith('/accept')) throw new ApiError(409, { code: 'conflict', conflicts: [] });
      return { id: LESSON };
    });
    show();
    fireEvent.click(await screen.findByRole('button', { name: words.accept }));
    fireEvent.click(screen.getByRole('button', { name: words.accept }));
    expect(await screen.findByText(t.teacherLessonPanel.errors.conflict)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: words.decline }));
    fireEvent.click(screen.getByRole('button', { name: words.declineSend }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual(
        expect.objectContaining({ path: `/teachers/me/requests/${REQ}/decline` }),
      ),
    );
  });

  it('a lesson resource card opens the student file, where the lesson materials are', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: words.open }));
    expect(navigate).toHaveBeenCalledWith({
      to: '/teacher/students/$studentId',
      params: { studentId: STUDENT },
    });
  });
});
