import { aContract, aStaffMember } from '@ab/shared/testing';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import {
  button,
  CONTRACT,
  dialogOf,
  fileTitle,
  openFile,
  type FileScene,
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
const S = t.hr.staff;
const OLD = aContract()
  .named('f1000000-0000-4000-8000-000000000009')
  .fixed('2025-01-04', '2026-01-03')
  .ended(355)
  .build();
const NEXT = {
  ...CONTRACT,
  id: 'f1000000-0000-4000-8000-000000000008',
  from_day: '2027-01-04',
  until_day: '2028-01-03',
  state: 'upcoming' as const,
  days_left: null,
};

async function openContract(scene: FileScene = {}) {
  const store = openFile(mockApi, { tab: 'papers', ...scene });
  await fileTitle(store.file.name);
  return store;
}
const of = (...contracts: (typeof CONTRACT)[]) =>
  aStaffMember()
    .contracts(...contracts)
    .file();
const fact = (label: string) =>
  screen.getByText(label, { selector: 'dt' }).nextElementSibling?.textContent;

describe('the contract of a file', () => {
  it('says its kind, its days, and how long it has left', async () => {
    const more = { trial_until: '2026-04-03', notice_days: 30, registered_no: '7-114' };
    await openContract({ file: of({ ...CONTRACT, ...more, registered_on: '2026-01-10' }) });
    expect(fact(C.kind)).toBe(S.contractKinds.fixed);
    expect(fact(C.from)).toBe('4 يناير 2026');
    expect(fact(C.until)).toBe('3 يناير 2027');
    expect(fact(C.trialUntil)).toBe('3 أبريل 2026');
    expect(fact(C.notice)).toBe(counted(t.hr.paperKinds.days, 30));
    expect(fact(C.registeredNo)).toBe('7-114');
    expect(fact(C.registeredOn)).toBe('10 يناير 2026');
    expect(screen.getByText(counted(C.endsIn, 12))).toBeTruthy();
  });

  it('a registration number with letters reads as it was written', async () => {
    await openContract({ file: of({ ...CONTRACT, registered_no: '2026/QW-114' }) });
    expect(screen.getByText('2026/QW-114').closest('bdi')?.dir).toBe('ltr');
  });

  it('says nothing about pay, not even how it is counted', async () => {
    await openContract({ file: of({ ...CONTRACT, paid_by: 'month' }) });
    expect(screen.queryByText(C.form.paidBy)).toBeNull();
    expect(screen.queryByText(S.paidBy.month)).toBeNull();
  });

  it('leaves out what nobody wrote, and an open one has no last day', async () => {
    await openContract({ file: of(aContract().build()) });
    expect(fact(C.until)).toBe(C.openEnd);
    expect(screen.queryByText(C.trialUntil)).toBeNull();
    expect(screen.queryByText(C.registeredNo)).toBeNull();
    expect(screen.getByText(S.contractStates.valid)).toBeTruthy();
  });

  it('on its last day it says so', async () => {
    await openContract({ file: of({ ...CONTRACT, days_left: 0 }) });
    expect(screen.getByText(C.endsToday)).toBeTruthy();
  });

  it('keeps the old ones behind one button, which gives the focus back', async () => {
    await openContract({ file: of(CONTRACT, OLD) });
    expect(screen.queryByText('3 يناير 2026')).toBeNull();
    const past = button(C.past.replace('{n}', '1'));
    past.focus();
    fireEvent.click(past);
    const dialog = dialogOf(C.pastTitle);
    expect(dialog.getByText('3 يناير 2026')).toBeTruthy();
    expect(dialog.getByText(S.contractStates.ended)).toBeTruthy();
    fireEvent.click(dialog.getByRole('button', { name: t.common.close }));
    expect(document.activeElement).toBe(past);
  });

  it('shows the next one beside the one that runs, and renews no more', async () => {
    await openContract({ file: of(NEXT, CONTRACT) });
    const kinds = screen.getAllByText(C.from, { selector: 'dt' });
    expect(kinds.map((dt) => dt.nextElementSibling?.textContent)).toEqual([
      '4 يناير 2026',
      '4 يناير 2027',
    ]);
    expect(screen.getByText(S.contractStates.upcoming)).toBeTruthy();
    expect(screen.queryByRole('button', { name: C.renew })).toBeNull();
  });

  it('without any contract says so, and offers the first', async () => {
    await openContract({ file: of() });
    expect(screen.getByText(C.none)).toBeTruthy();
    expect(button(C.add)).toBeTruthy();
  });

  it('when all have ended it says none runs now, and still shows the old ones', async () => {
    await openContract({ file: of(OLD) });
    expect(screen.getByText(C.noneNow)).toBeTruthy();
    expect(button(C.past.replace('{n}', '1'))).toBeTruthy();
  });

  it('who may only read has nothing to press but the old ones', async () => {
    await openContract({ file: of(CONTRACT, OLD), keys: ['staff.read'] });
    const card = screen.getByRole('region', { name: t.hr.file.tabs.contract });
    expect(within(card).getAllByRole('button')).toHaveLength(1);
  });
});
