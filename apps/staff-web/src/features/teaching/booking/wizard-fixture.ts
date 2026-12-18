import { PRICE_TABLE_V1, quote } from '@ab/money';
import { studentProfileFixture } from '@ab/shared/testing';
import { partOfDay, type BookingTeacherOption } from '@ab/schedule';
import { clockOfHhmm } from '@ab/time';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, vi, type Mock } from 'vitest';
import { locale, t } from '@ab/web-kit';
import { WEEKLY_SEEDS, weeklyRead } from '@ab/web-kit/testing';

// Test data only (imported by the wizard *.test.tsx): API responses keyed by path prefix.

export const STUDENT_ID = '0b5e7d1a-2c3d-4e5f-9a8b-7c6d5e4f3a2b';
export const SISTER_ID = '1c6f8e2b-3d4e-4f5a-8b9c-8d7e6f5a4b3c';
export const ABRAR: BookingTeacherOption = {
  id: '6f1c2a3e-1b2c-4d5e-8f90-123456789abc',
  display_name_ar: 'أبرار',
  gender: 'female',
  programs: ['quran'],
  tz: 'Africa/Cairo',
  meeting_link: null,
  platform_classroom: false,
  students_count: 3,
  max_students: 10,
  has_availability: true,
};
const NOOR_ID = '7a2d3b4f-2c3d-4e5f-9a01-23456789abcd';
export const NOOR: BookingTeacherOption = { ...ABRAR, id: NOOR_ID, display_name_ar: 'نور', has_availability: false };
export const SLOT = '2026-10-04T14:00:00.000Z'; // Sunday 17:00 Riyadh
export const WED_SLOT = '2026-10-07T16:30:00.000Z'; // Wednesday 19:30 Riyadh

const FAMILY = { id: 'g-1', name: 'أم سهيلة', phone_e164: '+966501234567' };
const PROFILE = studentProfileFixture({
  id: STUDENT_ID,
  status: 'trial',
  guardian_id: FAMILY.id,
  teacher_gender_pref: 'female',
  teacher: null,
  guardian: { ...FAMILY, students: [], phones: [] },
  siblings: [{ id: SISTER_ID, code: 'AB-0184', name: 'جود', status: 'trial' }],
});

const SAR = { tier: 'standard', duration: 45, country: 'SA', students: 2, discount: 0 } as const;
const QUOTE = { ...quote({ ...SAR, table: PRICE_TABLE_V1 }), total: 1080, fx: null };

const AT = '2026-10-03T09:00:00.000Z';
const GUARDIAN = { ...FAMILY, country: 'SA', tz: 'Asia/Riyadh', source: null, notes: null };
const WIRE = { profile_id: null, created_by: null, created_at: AT, updated_at: AT };
const GUARDIAN_DETAIL = { ...GUARDIAN, ...WIRE, students: [], phones: [] };

export const RESPONSES: [string, unknown][] = [
  [`/students/${STUDENT_ID}`, PROFILE],
  ['/guardians/g-1', GUARDIAN_DETAIL],
  ['/booking/teachers', [ABRAR, NOOR]],
  ['/booking/slots', { teacher_tz: 'Africa/Cairo', step_min: 45, slots: [SLOT, WED_SLOT].map((at) => ({ starts_at: at, ends_at: at, conflicts: [] })) }],
  ['/booking/weekly-slots', weeklyRead(WEEKLY_SEEDS)],
  ['/pricing/quote', QUOTE],
];

export function respond(path: string): Promise<unknown> {
  const hit = RESPONSES.find(([prefix]) => path.startsWith(prefix));
  return hit ? Promise.resolve(hit[1]) : Promise.reject(new Error(`unmocked ${path}`));
}

export const next = () => fireEvent.click(screen.getByRole('button', { name: t.booking.next }));

/** Teacher, then on to the length + package step. */
export async function pickTeacher(): Promise<void> {
  fireEvent.click(await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) }));
  next();
}

const WEEKDAY: Record<string, string> = t.enums.weekday;
const dayRow = (name: string) => t.courseDays.timeFor.replace('{day}', name);

/** A package's day at its own time on the course days picker: tick, open, part, time chip. */
export async function pickDay(weekday: number, time: string): Promise<void> {
  const name = WEEKDAY[String(weekday)] ?? '';
  const box = screen.queryByRole('checkbox', { name, checked: false });
  if (box) fireEvent.click(box);
  const row = await screen.findByRole('region', { name: dayRow(name) });
  const edit = within(row).queryByRole('button', { name: t.common.edit });
  if (edit) fireEvent.click(edit);
  const part = t.courseDays.partOfDay[partOfDay(time)];
  fireEvent.click(within(row).getByRole('button', { name: new RegExp(`^${part}`) }));
  const clock = new RegExp(`^${clockOfHhmm(time, '12', locale)}`);
  fireEvent.click(await within(row).findByRole('radio', { name: clock }));
}

const SUNDAY = new RegExp(`^${t.enums.weekday[0]} `);
const daysGroup = () => screen.queryByRole('group', { name: new RegExp(`^${t.booking.pickDays}`) });

/** Sunday 17:00 on the grid of a single lesson (a trial, a makeup). */
function pickGridSunday(): void {
  const sunday = screen.getByRole('region', { name: SUNDAY });
  fireEvent.click(within(sunday).getByRole('button', { name: /5:00 م/ }));
}

/**
 * From the package step on to the slot step, and Sunday 4 October 17:00: a package's Sunday on
 * the course days picker (from today, Saturday 3 October), else the one lesson's grid slot.
 */
export async function pickSlot(): Promise<void> {
  next();
  await waitFor(() => expect(daysGroup() ?? screen.queryByRole('region', { name: SUNDAY })).toBeTruthy());
  if (daysGroup()) return pickDay(0, '17:00');
  pickGridSunday();
}

/** A package's second day at its own time: Wednesday 19:30. */
export const pickWednesday = (): Promise<void> => pickDay(3, '19:30');

/** Teacher → package (as preset) → slot (Sunday 17:00): the steps every path shares. */
export async function pickTeacherAndSlot(): Promise<void> {
  await pickTeacher();
  await pickSlot();
}

export const INVOICE_PATH = 'req-1/abc.png';

/**
 * The invoice step with a device upload (R-PAY-03): a PNG goes through the signed URL
 * (`uploadToSignedUrl`, mocked by the test file) and shows its preview. Call on the invoice step.
 */
export async function addInvoice(uploadToSignedUrl: Mock): Promise<void> {
  URL.createObjectURL = vi.fn(() => 'blob:invoice');
  uploadToSignedUrl.mockResolvedValue({ error: null });
  const input = screen.getByLabelText(t.booking.invoice.upload);
  fireEvent.change(input, { target: { files: [new File(['x'], 'inv.png', { type: 'image/png' })] } });
  await screen.findByRole('button', { name: t.booking.invoice.remove });
}

/**
 * apiSend by path: POST /booking/check answers «no clash», POST /booking/invoice-upload-url a
 * signed upload; each POST /booking takes the next answer (an Error rejects).
 */
export function routeSend(apiSend: Mock, answers: unknown[]): void {
  apiSend.mockImplementation((_method: string, path: string) => {
    if (path === '/booking/check') return Promise.resolve({ conflicts: [] });
    if (path === '/booking/invoice-upload-url') {
      return Promise.resolve({ bucket: 'invoices', path: INVOICE_PATH, token: 'tok', signed_url: 'https://x' });
    }
    const answer = answers.shift();
    return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
  });
}

/** The bodies of every POST /booking, in order (series checks left out). */
export const bookingBodies = (apiSend: Mock): Record<string, unknown>[] =>
  apiSend.mock.calls.filter(([, path]) => path === '/booking').map(([, , body]) => body as Record<string, unknown>);
