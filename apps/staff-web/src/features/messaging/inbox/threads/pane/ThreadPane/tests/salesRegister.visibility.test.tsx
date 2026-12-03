import { uid } from '@/features/messaging/inbox/testing/uid';
import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ABRAR, SLOT } from '@/features/teaching/booking/wizard-fixture';
import { t } from '@ab/web-kit';
import { detail, PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import type { StaffTree as InboxMode } from '@ab/client-core';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { ThreadPane } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadPane';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const RESULT = {
  rule_id: 'e7777777-7777-4777-8777-777777777771',
  student_ids: ['e7777777-7777-4777-8777-777777777776'],
  guardian_ids: ['e7777777-7777-4777-8777-777777777772'],
  lessons: [{ id: 'e7777777-7777-4777-8777-777777777773', starts_at: SLOT, ends_at: SLOT }],
  message_ids: ['e7777777-7777-4777-8777-777777777774'],
  invoice_id: null,
};
const SLOTS = {
  teacher_tz: 'Africa/Cairo',
  step_min: 45,
  slots: [{ starts_at: SLOT, ends_at: SLOT, conflicts: [] }],
};

function open(mode: InboxMode, patch: Parameters<typeof detail>[1] = {}) {
  const routes: [string, unknown][] = [
    ['/threads/%2B966501234567', detail([], patch)],
    ['/messaging/templates', []],
    ['/leads?', { items: [], total: 0, page: 1, pageSize: 5 }],
    ['/settings', {}],
    ['/sales/booking/teachers', [ABRAR]],
    ['/sales/booking/slots', SLOTS],
  ];
  mockApi.onRead(({ path }) => {
    const hit = routes.find(([prefix]) => path.startsWith(prefix));
    return hit ? Promise.resolve(hit[1]) : Promise.reject(new Error(`unmocked ${path}`));
  });
  mockApi.onWrite(({ method: _m, path }) =>
    Promise.resolve(path === '/sales/booking/check' ? { conflicts: [] } : RESULT),
  );
  renderWithClient(
    <InboxModeContext.Provider value={mode}>
      <ThreadPane phone={PHONE} listSearch={{ page: 1 }} />
    </InboxModeContext.Provider>,
  );
}

describe('«تسجيل طالب جديد» shows only on an open sales lead (R-ASST-01, docs/16)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('only for sales, and only on a lead that is not a family yet', async () => {
    open('admin');
    await screen.findByRole('heading', { level: 2, name: 'أم سهيلة' });
    expect(screen.queryByRole('button', { name: t.inbox.registerNew })).toBeNull();
  });

  it.each([
    ['a guardian', { guardian_id: uid('g-1'), lead_id: null, lead_status: null }],
    ['a converted lead', { lead_status: 'converted' as const }],
    ['a lost lead', { lead_status: 'lost' as const }],
  ])('no action on %s', async (_label, patch) => {
    open('sales', patch);
    await screen.findByRole('heading', { level: 2 });
    expect(screen.queryByRole('button', { name: t.inbox.registerNew })).toBeNull();
  });
});
