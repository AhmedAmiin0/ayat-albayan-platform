import { aStaffMember } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import {
  COORDINATION,
  HUDA,
  IN_SALES,
  NOURA,
  TEACHING,
} from '@/features/people/staff/testing/people';
import {
  button,
  dialogOf,
  fileTitle,
  openFile,
  PERSON,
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

const E = t.hr.file.edit;
const N = t.hr.newPerson;
const HINT = E.managerHintNamed.replace('{name}', HUDA.name);
/** Noura without a leader of her own: Huda is the one of her department. */
const LED = aStaffMember()
  .named(NOURA.id, NOURA.name)
  .unlinked(IN_SALES)
  .in({ id: TEACHING.id, name: TEACHING.name })
  .ledBy({ id: HUDA.id, name: HUDA.name, avatar_url: null })
  .file();

async function openEdit(file = LED) {
  const store = openFile(mockApi, { file });
  mockApi.onWrite(() => store.file);
  await fileTitle(file.name);
  fireEvent.click(button(t.common.edit));
  const dialog = dialogOf(E.title.replace('{name}', file.name));
  await dialog.findByRole('option', { name: COORDINATION.name });
  const leader = (name: string) =>
    dialog.findByRole<HTMLInputElement>('radio', { name: new RegExp(name) });
  const moveTo = (value: string) =>
    fireEvent.change(dialog.getByRole('combobox', { name: N.department }), { target: { value } });
  const saved = async () => {
    fireEvent.click(button(t.common.save));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    return sentOf(mockApi).map(({ body }) => body);
  };
  return { dialog, leader, moveTo, saved };
}

describe('whose choice the leader is', () => {
  it('the one of the department is not shown as chosen, and is named', async () => {
    const { dialog, leader, saved } = await openEdit();
    expect((await leader(t.hr.picker.none)).checked).toBe(true);
    expect((await leader(HUDA.name)).checked).toBe(false);
    expect(dialog.getByText(HINT)).toBeTruthy();
    expect(await saved()).toEqual([]);
  });

  it('the same person can be chosen on purpose, and is sent', async () => {
    const { leader, saved } = await openEdit();
    fireEvent.click(await leader(HUDA.name));
    expect(await saved()).toEqual([{ manager_id: HUDA.id, version: 1 }]);
  });

  it('moving to another department while keeping the leader sends both', async () => {
    const { leader, moveTo, saved } = await openEdit();
    fireEvent.click(await leader(HUDA.name));
    moveTo(COORDINATION.id);
    expect(await saved()).toEqual([
      { department_id: COORDINATION.id, manager_id: HUDA.id, version: 1 },
    ]);
  });

  it('one of their own is shown as chosen', async () => {
    const { leader } = await openEdit(PERSON);
    expect((await leader(HUDA.name)).checked).toBe(true);
  });

  it('the hint follows the department that is chosen', async () => {
    const { dialog, moveTo } = await openEdit();
    moveTo(COORDINATION.id);
    expect(dialog.getByText(E.managerHint)).toBeTruthy();
    moveTo(TEACHING.id);
    expect(dialog.getByText(HINT)).toBeTruthy();
  });

  it('whoever leads the department is not named as their own leader', async () => {
    const head = aStaffMember().in({ id: TEACHING.id, name: TEACHING.name }).file();
    const { dialog } = await openEdit(head);
    expect(dialog.getByText(E.managerHint)).toBeTruthy();
  });
});
