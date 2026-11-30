import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { draftFromLead } from '@/features/teaching/booking/booking-entries';
import { ABRAR, SLOT } from '@/features/teaching/booking/wizard-fixture';
import { t } from '@ab/web-kit';
import { PHONE, thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import { registerDrafts } from '@/features/messaging/inbox/sales/register-drafts';
import { SalesChatActions } from '@/features/sales/sales-money/SalesChatActions';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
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
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => false }),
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

function renderAction(phone = PHONE) {
  routeFetch(apiFetch, [
    ['/settings', {}],
    ['/sales/booking/teachers', [ABRAR]],
    ['/sales/booking/slots', SLOTS],
  ]);
  apiSend.mockImplementation((_m: string, path: string) =>
    Promise.resolve(path === '/sales/booking/check' ? { conflicts: [] } : RESULT),
  );
  renderWithClient(
    <InboxModeContext.Provider value="sales">
      <SalesChatActions
        thread={thread({ phone_e164: phone, lead_id: phone === PHONE ? 'lead-1' : 'lead-2' })}
      />
    </InboxModeContext.Provider>,
  );
}

const openDialog = () => {
  fireEvent.click(screen.getByRole('button', { name: t.inbox.registerNew }));
  return within(screen.getByRole('dialog', { name: t.inbox.registerNew }));
};
const field = (dialog: ReturnType<typeof openDialog>, label: string) =>
  dialog.getByRole<HTMLInputElement>('textbox', { name: (n) => n.startsWith(label) });

describe('«تسجيل طالب جديد» resumes only a valid draft (docs/20 W9)', () => {
  afterEach(() => {
    vi.useRealTimers();
    registerDrafts.clearAll();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('a saved first lesson now past: reopening lands on the slot step with no slot (review M3)', async () => {
    // The week of the fixture's slot (Sun 4 Oct 17:00), so a new time can be picked below
    // (round 3).
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
    const old = draftFromLead({ leadId: 'lead-1', phone: PHONE }, null);
    registerDrafts.set(PHONE, {
      draft: { ...old, teacher: ABRAR, startsAt: '2020-01-01T10:00:00.000Z' },
      step: 'review',
    });
    renderAction();
    const dialog = openDialog();
    expect(await dialog.findByRole('region', { name: t.booking.steps.slot })).toBeTruthy();
    expect(dialog.queryByRole('button', { name: t.booking.submit })).toBeNull();
    // Round 2 F: one line says why the slot is gone.
    expect(dialog.getByRole('alert').textContent).toContain(t.booking.firstLessonPast);
    // Round 3: the line goes once she picks a new time.
    const sunday = await screen.findByRole('region', {
      name: new RegExp(`^${t.enums.weekday[0]} `),
    });
    fireEvent.click(await within(sunday).findByRole('button', { name: /5:00 م/ }));
    await waitFor(() => expect(dialog.queryByText(t.booking.firstLessonPast)).toBeNull());
  });

  it('a draft saved for another lead is not resumed: a fresh draft from the chat', () => {
    const old = draftFromLead({ leadId: 'lead-old', phone: PHONE, name: 'قديم' }, null);
    registerDrafts.set(PHONE, { draft: old, step: 'teacher' });
    renderAction();
    const dialog = openDialog();
    expect(dialog.getByRole('region', { name: t.booking.steps.students })).toBeTruthy();
    expect(field(dialog, t.guardians.name).value).toBe('أم سهيلة');
  });
});
