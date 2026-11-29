import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { LessonRecording } from './LessonRecording';
import { pageOf, recordingView } from './recordings-fixture';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const NO_RETRY = { defaultOptions: { queries: { retry: false } } };

function show() {
  render(
    <QueryClientProvider client={new QueryClient(NO_RETRY)}>
      <LessonRecording studentId="s-1" lessonId="les-1" startsAt="2026-10-05T16:00:00.000Z" />
    </QueryClientProvider>,
  );
}

afterEach(() => apiFetch.mockReset());

describe('LessonRecording: one lesson’s recording inside its row (docs/49)', () => {
  it('asks for that UTC day only and shows the lesson’s own recording', async () => {
    apiFetch.mockResolvedValue(
      pageOf([recordingView({ id: 'x', lesson_id: 'other' }), recordingView()]),
    );
    show();
    expect(await screen.findAllByRole('listitem')).toHaveLength(1);
    expect(document.getElementById('recording-les-1')).toBeTruthy();
    expect(String(apiFetch.mock.calls[0]?.[0])).toContain('from=2026-10-05&to=2026-10-05');
  });

  it('a lesson recorded in parts shows every done segment', async () => {
    const early = recordingView({ id: 'a', started_at: '2026-10-05T15:00:00.000Z' });
    const parts = [recordingView({ id: 'b' }), early];
    apiFetch.mockResolvedValue(pageOf(parts));
    show();
    expect(await screen.findAllByRole('listitem')).toHaveLength(2);
  });

  it('a newer failed row does not hide an older done one, which comes first', async () => {
    const failed = recordingView({ id: 'f', status: 'failed', url: null });
    apiFetch.mockResolvedValue(pageOf([failed, recordingView({ id: 'ok' })]));
    show();
    const rows = await screen.findAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]?.querySelector('video, audio')).toBeTruthy();
    expect(rows[1]?.querySelector('video, audio')).toBeNull();
  });

  it('a skeleton while it loads', async () => {
    apiFetch.mockReturnValueOnce(new Promise(() => undefined));
    show();
    expect(screen.getByText(t.common.loading)).toBeTruthy();
  });

  it('a failed read says so quietly', async () => {
    apiFetch.mockRejectedValue(new Error('down'));
    show();
    const line = await screen.findByText(t.common.error);
    expect(line.tagName).toBe('P');
  });
});
