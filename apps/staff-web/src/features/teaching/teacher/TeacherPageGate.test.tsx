import { PUBLIC_SETTING_DEFAULTS, type TeacherPage } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { setTeacherPages } from '@/lib/settings/teacher-pages-testing';
import { TeacherPageGate } from './TeacherPageGate';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
const navigateTo = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', () => ({
  Navigate: ({ to }: { to: string }) => {
    navigateTo(to);
    return null;
  },
}));

function renderGate(client: QueryClient, page: TeacherPage = 'earnings') {
  render(
    <QueryClientProvider client={client}>
      <TeacherPageGate page={page}>
        <p>the page</p>
      </TeacherPageGate>
    </QueryClientProvider>,
  );
}

const freshClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

describe('TeacherPageGate (settings «صفحات المعلم»)', () => {
  beforeEach(() => {
    mockApi.reset('read');
    navigateTo.mockReset();
  });

  it('waits for GET /settings/public: no page and no redirect while it loads', () => {
    mockApi.onRead(() => new Promise(() => undefined));
    renderGate(freshClient());
    expect(screen.queryByText('the page')).toBeNull();
    expect(screen.getByRole('status')).toBeTruthy();
    expect(navigateTo).not.toHaveBeenCalled();
  });

  it('a fetched answer with the switch off goes back to /teacher', async () => {
    mockApi.onRead(() => ({ ...PUBLIC_SETTING_DEFAULTS, custom: {} }));
    renderGate(freshClient());
    await vi.waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/teacher'));
    expect(screen.queryByText('the page')).toBeNull();
  });

  it('a fetched answer with the switch on (a hard refresh) shows the page', async () => {
    const on = { ...PUBLIC_SETTING_DEFAULTS, custom: {}, teacher_earnings_enabled: true };
    mockApi.onRead(() => on);
    renderGate(freshClient());
    expect(await screen.findByText('the page')).toBeTruthy();
    expect(navigateTo).not.toHaveBeenCalled();
  });

  it('settings that cannot be read: an error, never a silent redirect', async () => {
    mockApi.onRead(() => Promise.reject(new Error('offline')));
    renderGate(freshClient());
    expect(await screen.findByText(t.common.error)).toBeTruthy();
    expect(navigateTo).not.toHaveBeenCalled();
  });

  it('another switch on does not open this page', () => {
    renderGate(setTeacherPages(freshClient(), false, { teacher_feedback_enabled: true }));
    expect(navigateTo).toHaveBeenCalledWith('/teacher');
  });

  it.each([
    ['whatsapp', 'chats', true],
    ['whatsapp', 'messages', false],
    ['app', 'messages', true],
    ['app', 'chats', false],
  ] as const)('mode %s: the %s page opens = %s', (mode, page, opens) => {
    const client = setTeacherPages(freshClient(), true, { teacher_student_chat_mode: mode });
    renderGate(client, page);
    expect(screen.queryByText('the page') !== null).toBe(opens);
    expect(navigateTo.mock.calls.length > 0).toBe(!opens);
  });
});
