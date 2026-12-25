import { aContract, aStaffMember } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import {
  button,
  CONTRACT,
  dialogOf,
  fileTitle,
  openFile,
  sentOf,
} from '@/features/people/staff/testing/file-host';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/people/staff/testing/fake-link')).FakeLink,
}));
afterEach(() => mockApi.reset());

const C = t.hr.file.contract;
const F = C.form;
const S = t.hr.staff;
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(new RegExp(`^${label.replace(/[()]/g, '.')}`)), {
    target: { value },
  });
const save = () => fireEvent.click(button(t.common.save));
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

async function openForm(name: string, contracts = [CONTRACT]) {
  const file = aStaffMember()
    .contracts(...contracts)
    .file();
  openFile(mockApi, { tab: 'papers', file });
  mockApi.onWrite(() => CONTRACT);
  await fileTitle(file.name);
  button(name).focus();
  fireEvent.click(button(name));
  return { dialog: dialogOf(name), path: `/hr/staff/${file.id}/contracts` };
}

describe('writing a contract', () => {
  it('the first one: what was written goes, the rest is said to be empty', async () => {
    const { path } = await openForm(C.add, []);
    fireEvent.click(screen.getByRole('radio', { name: S.contractKinds.fixed }));
    type(F.from, '2027-01-04');
    type(F.until, '2028-01-03');
    type(F.notice, '٣٠');
    type(F.paidBy, 'month');
    save();
    await closed();
    expect(sentOf(mockApi)).toEqual([
      {
        method: 'POST',
        path,
        body: {
          kind: 'fixed',
          paid_by: 'month',
          from_day: '2027-01-04',
          until_day: '2028-01-03',
          trial_until: null,
          notice_days: 30,
          registered_no: null,
          registered_on: null,
        },
      },
    ]);
    expect(document.activeElement).toBe(button(C.add));
  });

  it('says every missing or wrong field at once, and sends nothing', async () => {
    const { dialog } = await openForm(C.add, []);
    fireEvent.click(screen.getByRole('radio', { name: S.contractKinds.fixed }));
    type(F.notice, 'شهر');
    save();
    expect(await dialog.findByText(t.common.required)).toBeTruthy();
    expect(dialog.getByText(S.errors.until_day_required)).toBeTruthy();
    expect(dialog.getByText(F.noticeError)).toBeTruthy();
    expect(sentOf(mockApi)).toEqual([]);
  });

  it('a last day before the first is refused before it is sent', async () => {
    const { dialog } = await openForm(C.add, []);
    type(F.from, '2027-01-04');
    type(F.until, '2027-01-03');
    save();
    expect(await dialog.findByText(S.errors.end_before_start)).toBeTruthy();
    expect(sentOf(mockApi)).toEqual([]);
  });

  it('a renewal starts the day after, with the same kind, pay unit and notice', async () => {
    await openForm(C.renew, [{ ...CONTRACT, paid_by: 'lesson', notice_days: 30 }]);
    type(F.until, '2028-01-03');
    save();
    await closed();
    expect(sentOf(mockApi)[0]?.body).toMatchObject({
      kind: 'fixed',
      paid_by: 'lesson',
      from_day: '2027-01-04',
      until_day: '2028-01-03',
      notice_days: 30,
    });
  });

  it('an open contract is closed first: the new one says why', async () => {
    const { dialog } = await openForm(C.add, [aContract().build()]);
    expect(dialog.getByText(F.openNow)).toBeTruthy();
  });

  it('when it is the next one that has no last day, that one is named', async () => {
    const id = 'f1000000-0000-4000-8000-000000000008';
    const next = aContract().named(id).upcoming('2027-01-04').build();
    const { dialog } = await openForm(C.add, [next, CONTRACT]);
    expect(dialog.getByText(F.openNext)).toBeTruthy();
    expect(dialog.queryByText(F.openNow)).toBeNull();
  });

  it('days that touch another contract are said under the first day, and stay', async () => {
    const { dialog } = await openForm(C.add, []);
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'contract_overlap' })));
    type(F.from, '2026-06-01');
    save();
    expect(await dialog.findByText(S.errors.contract_overlap)).toBeTruthy();
    const from = dialog.getByDisplayValue('2026-06-01');
    expect(from.getAttribute('aria-invalid')).toBe('true');
  });

  it('a correction sends the field that changed and nothing else', async () => {
    const { path } = await openForm(C.edit);
    type(F.until, '2027-03-31');
    save();
    await closed();
    expect(sentOf(mockApi)).toEqual([
      { method: 'PATCH', path: `${path}/${CONTRACT.id}`, body: { until_day: '2027-03-31' } },
    ]);
  });

  it('a correction that changes nothing closes and sends nothing', async () => {
    await openForm(C.edit);
    save();
    await closed();
    expect(sentOf(mockApi)).toEqual([]);
  });
});
