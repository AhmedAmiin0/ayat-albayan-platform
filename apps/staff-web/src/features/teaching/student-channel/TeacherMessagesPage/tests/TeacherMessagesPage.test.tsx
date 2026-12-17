import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { channelPage } from '@ab/web-kit/testing';
import { TeacherMessagesPage } from '@/features/teaching/student-channel/TeacherMessagesPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  useNavigate: () => vi.fn(),
}));

const c = t.studentChannel;
const ROWS = [
  {
    student_id: 's1',
    student_name: 'سلمى',
    student_code: 'AB-0201',
    unread: 2,
    last_message: {
      body: 'متى الحلقة؟',
      sender_role: 'guardian',
      created_at: '2026-10-27T10:00:00.000Z',
      deleted: false,
    },
  },
];
const show = (studentId: string | null, onPick = vi.fn()) => {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <TeacherMessagesPage studentId={studentId} onPick={onPick} />
    </QueryClientProvider>,
  );
  return onPick;
};

describe('TeacherMessagesPage «رسائل الأسر»', () => {
  afterEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('lists my current students with their unread count; a pick opens the thread', async () => {
    mockApi.onRead(() => ROWS);
    const onPick = show(null);
    expect(await screen.findByText(c.unread.replace('{n}', '2'))).toBeTruthy();
    expect(screen.getByRole('heading', { name: c.pick })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /سلمى/ }));
    expect(onPick).toHaveBeenCalledWith('s1');
  });

  it('a picked student shows the thread with the composer; «كل الطلاب» goes back', async () => {
    mockApi.onWrite(() => ({}));
    mockApi.onRead(async ({ path }) => (path.endsWith('/messages') ? channelPage() : ROWS));
    const onPick = show('s1');
    expect(await screen.findByLabelText(c.messageLabel)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'سلمى' })).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/teachers/me/channels/s1/messages',
    });
    fireEvent.click(screen.getByRole('button', { name: c.back }));
    expect(onPick).toHaveBeenCalledWith(null);
  });

  it('a student no longer mine (a teacher change) is not opened; no student: the empty state', async () => {
    mockApi.onRead(() => []);
    show('s9');
    expect(await screen.findByText(c.listEmpty)).toBeTruthy();
    expect(mockApi.reads()).not.toContainEqual({
      method: 'GET',
      path: '/teachers/me/channels/s9/messages',
    });
  });
});
