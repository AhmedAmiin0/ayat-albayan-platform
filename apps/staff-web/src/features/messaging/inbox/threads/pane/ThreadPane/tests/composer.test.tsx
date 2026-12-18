import { uid } from '@/features/messaging/inbox/testing/uid';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SETTINGS } from '@/test/settings-fixture';
import { ApiError, t } from '@ab/web-kit';
import {
  detail,
  lead,
  message,
  PHONE,
  template,
} from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { ThreadPane } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadPane';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const PATH = '/threads/%2B966501234567';
const TEMPLATES = [
  template(),
  template({ key: 'renewal_due', status: 'not_submitted' }),
  template({ key: 'teacher_lesson_reminder', params: ['teacher_name', 'lesson_slot'] }),
];
const LESSON = {
  id: uid('l-1'),
  starts_at: '2026-10-04T14:00:00Z',
  meeting_link: null,
  student_names: ['سهيلة'],
  tz: 'Asia/Riyadh',
};
type Gate = 'switch_off' | 'not_configured' | null;

function renderThread(open: boolean, gate: Gate = null) {
  routeFetch(apiFetch, [
    [
      PATH,
      {
        ...detail([message()], { session_open: open, guardian_id: uid('g-1') }),
        lessons: [LESSON],
      },
    ],
    ['/messaging/templates', TEMPLATES],
    ['/messages/gate', { open: gate === null, reason: gate, queued: 0 }],
    ['/settings', SETTINGS],
    [
      '/leads?',
      {
        items: [lead({ qualification: { student_name: 'سهيلة' } })],
        total: 1,
        page: 1,
        pageSize: 5,
      },
    ],
  ]);
  renderWithClient(<ThreadPane phone={PHONE} listSearch={{ page: 1 }} />);
}

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('thread composer inside the 24 h window (R-LEAD-02)', () => {
  it('shows the log and sends a session message with an idempotency key', async () => {
    renderThread(true);
    const log = await screen.findByRole('log', { name: t.messages.log });
    expect(within(log).getByText('السلام عليكم')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'أم سهيلة' })).toBeTruthy();
    apiSend.mockResolvedValue(
      message({ id: uid('m-out'), direction: 'outbound', status: 'queued', body: 'أهلًا' }),
    );
    const box = screen.getByRole('textbox', { name: t.inbox.composer.messageLabel });
    fireEvent.change(box, { target: { value: '  أهلًا بحضرتك ' } });
    fireEvent.click(screen.getByRole('button', { name: t.crm.inbox.composer.send }));
    await waitFor(() => expect((box as HTMLTextAreaElement).value).toBe(''));
    expect(apiSend).toHaveBeenCalledWith('POST', `${PATH}/text`, {
      text: 'أهلًا بحضرتك',
      clientRequestId: expect.stringMatching(/^[0-9a-f-]{36}$/),
    });
  });

  it('a window that closed meanwhile is refused in words', async () => {
    renderThread(true);
    apiSend.mockRejectedValue(new ApiError(409, { code: 'session_closed' }));
    fireEvent.change(await screen.findByRole('textbox', { name: t.inbox.composer.messageLabel }), {
      target: { value: 'تمام' },
    });
    fireEvent.click(screen.getByRole('button', { name: t.crm.inbox.composer.send }));
    expect((await screen.findByRole('alert')).textContent).toBe(t.inbox.error.session_closed);
  });

  it('says messages wait in the queue while the kill switch is off', async () => {
    renderThread(true, 'switch_off');
    expect(await screen.findByText(t.inbox.messagingOff)).toBeTruthy();
  });

  it('a gate closed on the server (env / WhatsApp not configured) is said too, even with the switch on', async () => {
    renderThread(true, 'not_configured');
    expect(await screen.findByText(t.inbox.messagingOffServer)).toBeTruthy();
  });
});
