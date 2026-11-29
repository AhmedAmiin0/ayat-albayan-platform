import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ABRAR,
  next,
  pickSlot,
  pickTeacher,
  SLOT,
} from '@/features/teaching/booking/wizard-fixture';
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

const OTHER = '+966559999999';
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

describe('«تسجيل طالب جديد» keeps its draft and step (docs/20 W9)', () => {
  afterEach(() => {
    vi.useRealTimers();
    registerDrafts.clearAll();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('Esc keeps the guardian name and the step; reopening resumes there', async () => {
    renderAction();
    let dialog = openDialog();
    fireEvent.change(field(dialog, t.guardians.name), { target: { value: 'أم جود' } });
    fireEvent.change(field(dialog, t.leads.studentName), { target: { value: 'جود' } });
    next();
    expect(await screen.findByRole('region', { name: t.booking.steps.teacher })).toBeTruthy();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(registerDrafts.get(PHONE)?.step).toBe('teacher');

    dialog = openDialog();
    expect(await dialog.findByRole('region', { name: t.booking.steps.teacher })).toBeTruthy();
    expect(dialog.queryByText(t.booking.firstLessonPast)).toBeNull();
    fireEvent.click(dialog.getByRole('button', { name: t.booking.back }));
    expect(field(dialog, t.guardians.name).value).toBe('أم جود');
    expect(field(dialog, t.leads.studentName).value).toBe('جود');
  });

  it("another chat's phone opens a fresh draft from its own thread", async () => {
    renderAction();
    const first = openDialog();
    fireEvent.change(field(first, t.guardians.name), { target: { value: 'أم جود' } });
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    cleanup();

    renderAction(OTHER);
    const dialog = openDialog();
    expect(dialog.getByRole('region', { name: t.booking.steps.students })).toBeTruthy();
    expect(field(dialog, t.guardians.name).value).toBe('أم سهيلة');
    expect(field(dialog, t.guardians.phone).value).toBe(OTHER);
    expect(registerDrafts.get(PHONE)?.draft.newStudent?.guardianName).toBe('أم جود');
  });

  it('a booking forgets the draft: reopening after it starts fresh', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
    renderAction();
    const dialog = openDialog();
    fireEvent.change(field(dialog, t.leads.studentName), { target: { value: 'جود' } });
    next();
    await pickTeacher();
    await pickSlot();
    next();
    fireEvent.click(await screen.findByRole('button', { name: t.booking.submit }));
    expect(await screen.findByText(t.booking.booked)).toBeTruthy();
    // The wizard reports progress from an effect, which can run after the panel paints.
    await waitFor(() => expect(registerDrafts.get(PHONE)).toBeUndefined());
  });
});
