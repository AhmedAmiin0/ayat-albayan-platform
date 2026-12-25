import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StaffCandidate } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import {
  button,
  dialogOf,
  fileTitle,
  openFile,
  PERSON,
  type FileScene,
} from '@/features/people/staff/testing/file-host';
import { HR_KEYS } from '@/features/people/staff/testing/hr-harness';
import { CANDIDATES, NUMBERLESS, TWINS } from '@/features/people/staff/testing/people';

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
const [, , LOGIN] = CANDIDATES;
const NUMBERED = { ...PERSON, phone_e164: '+966500000105' };
const WITHOUT = { ...PERSON, phone_e164: null };
const accountWith = (phone_tail: string | null | undefined): StaffCandidate[] =>
  LOGIN ? [{ ...LOGIN, phone_tail }] : [];

async function openEdit(scene: FileScene) {
  const { file } = openFile(mockApi, scene);
  await fileTitle(file.name);
  fireEvent.click(button(t.common.edit));
  return dialogOf(E.title.replace('{name}', file.name));
}
async function openChosen(scene: FileScene, key = LOGIN?.profile_id ?? '') {
  const dialog = await openEdit(scene);
  await dialog.findAllByRole('option', { name: new RegExp(scene.candidates?.[0]?.name ?? '') });
  const choose = (value: string) =>
    fireEvent.change(dialog.getByLabelText(t.hr.newPerson.who), { target: { value } });
  choose(key);
  return { dialog, choose };
}

describe('what a tie does is said before it is saved', () => {
  it('who signs in sees the file, and the choice is final; not before somebody is chosen', async () => {
    const { dialog, choose } = await openChosen({ candidates: CANDIDATES });
    expect(dialog.getByText(E.tie).closest('[role="status"]')).not.toBeNull();
    expect(dialog.getByText(E.linked)).toBeTruthy();
    choose('');
    expect(dialog.queryByText(E.tie)).toBeNull();
  });

  it('a file that is tied already says only where its name comes from', async () => {
    const file = { ...PERSON, profile_id: LOGIN?.profile_id ?? null };
    const dialog = await openEdit({ file });
    expect(dialog.getByText(E.linked)).toBeTruthy();
    expect(dialog.queryByText(E.tie)).toBeNull();
  });

  it.each([
    ['their numbers', TWINS, /\u2066… 5678\u2069$/],
    ['the words that neither has one', NUMBERLESS, new RegExp(`${t.hr.existing.noNumber} · .*2`)],
  ])('two of one name are told apart by %s', async (_by, candidates, ending) => {
    const { dialog } = await openChosen({ candidates }, candidates[1]?.teacher_id ?? '');
    const who = dialog.getByLabelText<HTMLSelectElement>(t.hr.newPerson.who);
    expect(who.selectedOptions[0]?.textContent).toMatch(ending);
  });
});

describe('the number that is written in the file', () => {
  it('is said to be lost when the chosen account has none', async () => {
    const scene = { file: NUMBERED, candidates: accountWith(null) };
    const { dialog, choose } = await openChosen(scene);
    expect(dialog.getByText(E.numberLost).getAttribute('role')).toBe('status');
    choose('');
    expect(dialog.queryByText(E.numberLost)).toBeNull();
  });

  it('is said to be lost too when it was only typed a moment ago', async () => {
    const dialog = await openEdit({ file: WITHOUT, candidates: accountWith(null) });
    const change = (label: string, value: string) =>
      fireEvent.change(dialog.getByLabelText(new RegExp(`^${label}`)), { target: { value } });
    await dialog.findByRole('option', { name: new RegExp(LOGIN?.name ?? '') });
    change(t.hr.newPerson.phone, '+966500000105');
    change(t.hr.newPerson.who, LOGIN?.profile_id ?? '');
    expect(dialog.getByText(E.numberLost)).toBeTruthy();
  });

  it.each([
    ['the account brings one', NUMBERED, '1234'],
    ['the file has none', WITHOUT, null],
    ['nothing was answered about the account', NUMBERED, undefined],
  ])('no word of it when %s', async (_when, file, tail) => {
    const { dialog } = await openChosen({ file, candidates: accountWith(tail) });
    expect(dialog.getByText(E.tie)).toBeTruthy();
    expect(dialog.queryByText(E.numberLost)).toBeNull();
  });
});

describe('whoever may not see staff papers', () => {
  const keys = HR_KEYS.filter((key) => key !== 'staff.papers');
  const line = E.needsRight.replace('{right}', t.permissions.items['staff.papers']);

  it('reads which right a tie needs, in the words of the roles page', async () => {
    const dialog = await openEdit({ keys, candidates: CANDIDATES });
    expect(dialog.getByText(line)).toBeTruthy();
    expect(dialog.queryByLabelText(t.hr.newPerson.who)).toBeNull();
  });

  it('reads nothing of it on a file that has its account', async () => {
    const dialog = await openEdit({
      keys,
      file: { ...PERSON, profile_id: LOGIN?.profile_id ?? null },
    });
    expect(dialog.queryByText(line)).toBeNull();
  });
});
