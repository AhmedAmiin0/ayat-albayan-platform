import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ChannelMediaDialog } from '@ab/web-kit/components/channel/media/tabs/ChannelMediaDialog';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const m = t.studentChannel.mediaTabs;
const AT = '2026-12-16T18:00:00.000Z';
const photo = {
  ...{ id: 'p1', source: 'message', tab: 'photos', title: 'صفحة.jpg', url: 'https://s/p1' },
  ...{ mime: 'image/jpeg', size_bytes: 9, duration_ms: null, created_at: AT, lesson_id: null },
};
const page = (groups: unknown[], next: string | null) => ({
  ...{ groups, next_before: next, server_now: AT },
});

const show = (audience: 'teacher' | 'portal' = 'teacher') =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ChannelMediaDialog refs={{ audience, studentId: 's1' }} tz="Asia/Riyadh" onClose={vi.fn()} />
    </QueryClientProvider>,
  );

afterEach(() => mockApi.reset('read'));

describe('the chat saved media on the web', () => {
  it('opens on photos by lesson, then reads the next page on «show more»', async () => {
    const group = { key: 'l:none', day: null, lesson: null, items: [photo] };
    mockApi.onRead(() => page([group], AT));
    show();
    expect(await screen.findByRole('img', { name: 'صفحة.jpg' })).toBeTruthy();
    expect(mockApi.reads()[0]?.path).toBe(
      '/teachers/me/channels/s1/media?tab=photos&group=by_lesson&tz=Asia%2FRiyadh',
    );
    mockApi.onRead(() => page([], null));
    fireEvent.click(screen.getByRole('button', { name: m.more }));
    await vi.waitFor(() => expect(mockApi.reads()).toHaveLength(2));
    expect(mockApi.reads()[1]?.path).toContain(`before=${encodeURIComponent(AT)}`);
  });

  it('another tab and grouping read again; an empty tab says so', async () => {
    mockApi.onRead(() => page([], null));
    show('portal');
    fireEvent.click(await screen.findByRole('tab', { name: m.tabs.links }));
    fireEvent.click(screen.getByRole('button', { name: m.groupings.by_date }));
    expect(await screen.findByText(m.empty.links)).toBeTruthy();
    expect(mockApi.reads().at(-1)?.path).toBe(
      '/portal/students/s1/channel/media?tab=links&group=by_date&tz=Asia%2FRiyadh',
    );
  });

  it('a failed read says it failed', async () => {
    mockApi.onRead(() => {
      throw new Error('down');
    });
    show();
    expect(await screen.findByText(m.loadFailed)).toBeTruthy();
  });

  it('a failed read offers a retry that reads again', async () => {
    mockApi.onRead(() => {
      throw new Error('down');
    });
    show();
    fireEvent.click(await screen.findByRole('button', { name: t.common.retry }));
    await vi.waitFor(() => expect(mockApi.reads()).toHaveLength(2));
  });

  it('a photo whose signed link expired reads the tab again for fresh links', async () => {
    const group = { key: 'l:none', day: null, lesson: null, items: [photo] };
    mockApi.onRead(() => page([group], null));
    show();
    fireEvent.error(await screen.findByRole('img', { name: 'صفحة.jpg' }));
    await vi.waitFor(() => expect(mockApi.reads()).toHaveLength(2));
  });
});
