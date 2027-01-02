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
const OLD = aContract()
  .named('f1000000-0000-4000-8000-000000000009')
  .fixed('2025-01-04', '2026-01-03')
  .ended(355)
  .build();
const OLDER = {
  ...OLD,
  ...{ id: 'f1000000-0000-4000-8000-000000000007', from_day: '2024-01-04' },
  until_day: '2025-01-03',
};
const FILE = aStaffMember().contracts(CONTRACT, OLD, OLDER).file();
const PATH = `/hr/staff/${FILE.id}/contracts/${OLD.id}`;

async function openPast(scene: FileScene = {}) {
  openFile(mockApi, { tab: 'papers', file: FILE, ...scene });
  await fileTitle(FILE.name);
  const past = button(C.past.replace('{n}', '2'));
  past.focus();
  fireEvent.click(past);
  return { past, list: dialogOf(C.pastTitle) };
}
async function openEdit() {
  const opened = await openPast();
  const [first] = opened.list.getAllByRole('button', { name: new RegExp(C.edit) });
  if (first) fireEvent.click(first);
  return { ...opened, dialog: dialogOf(C.edit) };
}
const lastDay = (value: string) =>
  fireEvent.change(screen.getByLabelText(new RegExp(`^${C.form.until}`)), { target: { value } });
const save = () => fireEvent.click(button(t.common.save));

describe('correcting a contract that is over', () => {
  it('each one has its own way to the form, named by its first day', async () => {
    const { list } = await openPast();
    const names = list.getAllByRole('button', { name: new RegExp(C.edit) });
    expect(names.map((one) => one.getAttribute('aria-label'))).toEqual([
      `${C.edit}: 4 يناير 2025`,
      `${C.edit}: 4 يناير 2024`,
    ]);
  });

  it('the form takes the place of the list and sends only the day that was corrected', async () => {
    const { past, dialog } = await openEdit();
    expect(screen.queryByRole('dialog', { name: C.pastTitle })).toBeNull();
    expect(dialog.getByDisplayValue('2025-01-04')).toBeTruthy();
    mockApi.onWrite(() => ({ ...OLD, until_day: '2025-12-31' }));
    lastDay('2025-12-31');
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi)).toEqual([
      { method: 'PATCH', path: PATH, body: { until_day: '2025-12-31' } },
    ]);
    expect(document.activeElement).toBe(past);
  });

  it.each(['contract_overlap', 'end_before_start'] as const)(
    'a refusal is said in the words for it, and what was typed stays: %s',
    async (code) => {
      const { dialog } = await openEdit();
      mockApi.onWrite(() => Promise.reject(new ApiError(409, { code })));
      lastDay('2026-06-30');
      save();
      expect(await dialog.findByText(t.hr.staff.errors[code])).toBeTruthy();
      expect(dialog.getByDisplayValue('2026-06-30')).toBeTruthy();
    },
  );

  it('who may only read sees the facts and no way to change them', async () => {
    const { list } = await openPast({ keys: ['staff.read'] });
    expect(list.getByText('3 يناير 2026')).toBeTruthy();
    expect(list.queryByRole('button', { name: new RegExp(C.edit) })).toBeNull();
  });
});
