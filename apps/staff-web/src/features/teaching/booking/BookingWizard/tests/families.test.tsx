import { fireEvent, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { studentListItemFixture } from '@ab/shared/testing';
import {
  INVOICE_PATH,
  next,
  pickSlot,
  pickTeacher,
  respond,
  routeSend,
  SLOT,
  STUDENT_ID,
  bookingBodies,
} from '@/features/teaching/booking/wizard-fixture';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { renderBooking as renderBookingFor } from './booking-harness';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
const uploadToSignedUrl = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl }) } },
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

const REEM = studentListItemFixture({
  id: '2d7a9f3c-4e5f-4a6b-9c0d-9e8f7a6b5c4d',
  name: 'ريم',
  code: 'AB-0190',
  guardian_name: 'أم ريم',
  guardian_phone: '+201001234567',
});
const FAMILY_LABEL = t.booking.invoice.familyLabel.replace('{name}', 'أم ريم');
const BOOKED = {
  rule_id: 'e7777777-7777-4777-8777-777777777771',
  student_ids: [STUDENT_ID, REEM.id],
  guardian_ids: ['e7777777-7777-4777-8777-777777777772', 'e7777777-7777-4777-8777-777777777775'],
  lessons: [{ id: 'e7777777-7777-4777-8777-777777777773', starts_at: SLOT, ends_at: SLOT }],
  message_ids: [],
  invoice_id: null,
};

function renderBooking(): void {
  renderBookingFor(apiFetch);
  const page = { items: [REEM], total: 1, page: 1, pageSize: 20 };
  apiFetch.mockImplementation((path: string) =>
    path.startsWith('/students?') ? Promise.resolve(page) : respond(path),
  );
}

async function upload(field: HTMLElement): Promise<void> {
  const input = within(field).getByLabelText(t.booking.invoice.upload);
  fireEvent.change(input, {
    target: { files: [new File(['x'], 'inv.png', { type: 'image/png' })] },
  });
  await within(field).findByRole('button', { name: t.booking.invoice.remove });
}

describe('BookingWizard: a group lesson of two families (R-SCH-06, R-PAY-03)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
    URL.createObjectURL = vi.fn(() => 'blob:invoice');
    uploadToSignedUrl.mockResolvedValue({ error: null });
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('adds another family’s student, takes each family’s invoice and offers each subscription', async () => {
    routeSend(apiSend, [BOOKED]);
    renderBooking();
    fireEvent.change(await screen.findByRole('textbox', { name: t.common.search }), {
      target: { value: 'ريم' },
    });
    fireEvent.submit(screen.getByRole('search'));
    const found = within(await screen.findByRole('group', { name: REEM.name }));
    fireEvent.click(found.getByRole('button', { name: t.booking.addToLesson }));
    expect(screen.getByText(`${t.booking.otherFamily} · أم ريم`)).toBeTruthy();
    next();
    await pickTeacher();
    await pickSlot();
    next();

    expect(screen.getByText(t.booking.invoice.eachFamily)).toBeTruthy();
    await upload(screen.getByRole('group', { name: t.booking.invoice.label }));
    const nextButton = screen.getByRole('button', { name: t.booking.next });
    expect(nextButton.hasAttribute('disabled')).toBe(true);
    await upload(screen.getByRole('group', { name: FAMILY_LABEL }));
    next();

    fireEvent.click(screen.getByRole('button', { name: t.booking.submit }));
    expect(await screen.findByRole('heading', { name: t.booking.booked })).toBeTruthy();
    expect(bookingBodies(apiSend)[0]).toMatchObject({
      studentIds: [STUDENT_ID, REEM.id],
      invoice: { source: 'upload', path: INVOICE_PATH },
      familyInvoices: [{ studentId: REEM.id, invoice: { source: 'upload', path: INVOICE_PATH } }],
    });
    const offer = (name: string) => t.booking.subscribeFor.replace('{name}', name);
    expect(screen.getByRole('button', { name: offer('ريم') })).toBeTruthy();
    expect(screen.getByRole('button', { name: offer('سهيلة') })).toBeTruthy();
  });
});
