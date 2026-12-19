import type { CrmInboxPreviewRole } from '@ab/shared';
import { aNote } from '@ab/shared/testing';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { SETTINGS } from '@/test/settings-fixture';
import { detail, lead, message, PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { CrmLogNotes } from '@/features/messaging/inbox/threads/crm';
import { ADMIN_KEYS, renderCrm } from '@/features/messaging/inbox/threads/crm/testing/crm-harness';
import { ThreadPane } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadPane';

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

const ID = 'c1000000-0000-4000-8000-000000000001';
const CHAT = `/crm/inbox/conversations/${ID}`;
const NOTE = aNote().saying('تفضّل معلمة مساءً').build();
const W = t.crm.inbox;

function show(on: boolean, preview?: CrmInboxPreviewRole) {
  routeFetch(apiFetch, [
    ['/threads/%2B966501234567', detail([message({ body: 'السلام عليكم' })])],
    [`${CHAT}/notes`, { items: [NOTE] }],
    [
      CHAT,
      {
        conversation_id: ID,
        status: 'pending',
        assignee: null,
        snoozed_until: null,
        viewers: [],
        lead_owner: null,
      },
    ],
    [
      '/crm/inbox/team',
      {
        people: [],
        unassigned: 0,
        oldest_unanswered_at: null,
        server_now: '2026-12-18T08:00:00.000Z',
      },
    ],
    ['/messaging/templates', []],
    ['/settings', SETTINGS],
    ['/leads?', { items: [lead()], total: 1, page: 1, pageSize: 5 }],
  ]);
  const opened = { thread: PHONE, id: ID, serverNow: '2026-12-18T08:00:00.000Z' };
  renderCrm(
    <CrmLogNotes phone={PHONE}>
      <ThreadPane phone={PHONE} listSearch={{ page: 1 }} />
    </CrmLogNotes>,
    { role: 'admin', keys: ADMIN_KEYS, on, scope: on ? { opened, preview } : undefined },
  );
}

const crmReads = () => mockApi.requests().filter((r) => r.path.startsWith('/crm/'));

afterEach(() => {
  apiFetch.mockReset();
  mockApi.reset();
  mockApi.onRead(byPath((path: string) => apiFetch(path)));
});

describe("today's chat pane with the inbox section", () => {
  it("off: today's chat, and not one crm request", async () => {
    show(false);
    expect(await screen.findByText('السلام عليكم')).toBeTruthy();
    expect(screen.queryByRole('group', { name: W.actions.assignTitle })).toBeNull();
    expect(screen.queryByRole('tab', { name: W.notes.label })).toBeNull();
    expect(crmReads()).toEqual([]);
  });

  it('on: the status bar, the note in the log, the note tab and the contact panel', async () => {
    show(true);
    expect(await screen.findByRole('group', { name: W.actions.assignTitle })).toBeTruthy();
    expect((await screen.findAllByText(NOTE.body)).length).toBeGreaterThan(0);
    expect(screen.getByRole('tab', { name: W.notes.label })).toBeTruthy();
    expect(await screen.findByRole('complementary', { name: W.screen.contactTitle })).toBeTruthy();
  });

  it('preview: no reply box, the banner, and no bubble action that could write', async () => {
    show(true, 'sales');
    expect(await screen.findByText(/معاينة كما يراها المبيعات/)).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button', { name: t.inbox.reply.menu })).toBeNull();
    expect(screen.queryByRole('button', { name: W.actions.close })).toBeNull();
    expect(mockApi.writes()).toEqual([]);
  });
});
