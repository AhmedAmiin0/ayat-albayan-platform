import { currentServerNow } from '@ab/client-core';
import { uid } from '@/features/messaging/inbox/testing/uid';
import type { ThreadDetail } from '@ab/shared';
import type { TeacherMe } from '@ab/schedule';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { detail, message, PHONE, thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import type { StaffTree as InboxMode } from '@ab/client-core';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { ThreadPane } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadPane';
import { ThreadRow } from '@/features/messaging/inbox/threads/list/ThreadRow';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const ME = {
  id: 't-abrar',
  display_name_ar: 'أبرار',
  tz: 'Africa/Cairo',
  students: [],
} as unknown as TeacherMe;
const FAMILY = {
  guardian_id: uid('g-1'),
  lead_id: null,
  lead_status: null,
  lead_source: null,
} as const;
// Every way the number is written on screen: grouped, bare, and its last four digits.
const SHOWN = ['+966 50 123 4567', '966501234567', '4567'];

function page(patch: Partial<ThreadDetail['thread'] & object>): ThreadDetail {
  return {
    ...detail([message({ body: 'السلام عليكم' })], { ...FAMILY, ...patch }),
    people: { guardian: null, lead: null, students: [] },
  };
}

function renderPane(mode: InboxMode, body: ThreadDetail) {
  routeFetch(apiFetch, [
    ['/threads/%2B966501234567', body],
    ['/messaging/templates', []],
    ['/teachers/me', ME],
  ]);
  renderWithClient(
    <InboxModeContext.Provider value={mode}>
      <ThreadPane phone={PHONE} listSearch={{ page: 1 }} />
    </InboxModeContext.Provider>,
  );
}

function renderRow(mode: InboxMode, patch: Parameters<typeof thread>[0]) {
  renderWithClient(
    <InboxModeContext.Provider value={mode}>
      <ul>
        <ThreadRow
          thread={thread({ ...FAMILY, ...patch })}
          search={{ page: 1 }}
          active={false}
          now={currentServerNow()}
        />
      </ul>
    </InboxModeContext.Provider>,
  );
}

/** What a person can read or hear: text and every accessible name, never the route's href. */
function readable(): string {
  const labels = [...document.querySelectorAll('[aria-label],[title],[placeholder]')].map(
    (el) =>
      `${el.getAttribute('aria-label')} ${el.getAttribute('title')} ${el.getAttribute('placeholder')}`,
  );
  return `${document.body.textContent} ${labels.join(' ')}`;
}

afterEach(() => apiFetch.mockReset());

describe('teacher chat never shows the number', () => {
  it('list row: a named guardian shows the name only', () => {
    renderRow('teacher', { display_name: 'أم سهيلة' });
    expect(screen.getByText('أم سهيلة')).toBeTruthy();
    for (const s of SHOWN) expect(readable()).not.toContain(s);
  });

  it('list row: no name says who it is, not the number', () => {
    renderRow('teacher', { display_name: null });
    expect(screen.getAllByText(t.inbox.kind.guardian)).toHaveLength(1); // the title (no role tag)
    for (const s of SHOWN) expect(readable()).not.toContain(s);
  });

  it('header, bubbles and composer: no digits of the number, named or not', async () => {
    renderPane('teacher', page({ display_name: 'أم سهيلة' }));
    expect(await screen.findByText('السلام عليكم')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'أم سهيلة' })).toBeTruthy();
    for (const s of SHOWN) expect(readable()).not.toContain(s);
  });

  it('an unnamed thread’s header says who it is', async () => {
    renderPane('teacher', page({ display_name: null }));
    expect(await screen.findByRole('heading', { name: t.inbox.kind.guardian })).toBeTruthy();
    for (const s of SHOWN) expect(readable()).not.toContain(s);
  });

  it('the admin sees the number for an unnamed row and in the header', async () => {
    renderRow('admin', { display_name: null });
    expect(readable()).toContain('+966 50 123 4567');
    renderPane('admin', page({ display_name: null }));
    expect(await screen.findByRole('heading', { name: '+966 50 123 4567' })).toBeTruthy();
  });
});
