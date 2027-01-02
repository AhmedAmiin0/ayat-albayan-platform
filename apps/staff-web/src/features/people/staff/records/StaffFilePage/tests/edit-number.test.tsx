import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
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

const N = t.hr.newPerson;
const WRONG = t.common.phoneErrors.invalid_length;
const [COUNTRY_WORD = ''] = t.familyApp.signIn.country.split('{name}');
const COUNTRY = new RegExp(`^${COUNTRY_WORD}`);
const number = () => screen.getByLabelText<HTMLInputElement>(new RegExp(`^${N.phone}`));
const type = (value: string) => fireEvent.change(number(), { target: { value } });
const save = () => fireEvent.click(button(t.common.save));

async function refused() {
  const store = openFile(mockApi, { file: { ...PERSON, phone_e164: null } });
  await fileTitle();
  fireEvent.click(button(t.common.edit));
  const dialog = dialogOf(t.hr.file.edit.title.replace('{name}', PERSON.name));
  mockApi.onWrite(() => store.file);
  type('12');
  save();
  await dialog.findByText(WRONG);
  return dialog;
}

describe('a number that is not one', () => {
  it('is said under the number, which takes the focus, and nowhere else', async () => {
    const dialog = await refused();
    const line = dialog.getByText(WRONG).closest('[role="alert"]');
    expect(number().getAttribute('aria-describedby')).toContain(line?.id);
    expect(number().getAttribute('aria-invalid')).toBe('true');
    await waitFor(() => expect(document.activeElement).toBe(number()));
    expect(dialog.getAllByText(WRONG)).toHaveLength(1);
    expect(sentOf(mockApi)).toEqual([]);
  });

  it('is let go as soon as it changes, and said again by the next save', async () => {
    const dialog = await refused();
    type('123');
    expect(dialog.queryByText(WRONG)).toBeNull();
    save();
    expect(await dialog.findByText(WRONG)).toBeTruthy();
  });

  it('is let go when another country is picked', async () => {
    const dialog = await refused();
    fireEvent.click(dialog.getByRole('button', { name: COUNTRY }));
    fireEvent.click(await screen.findByRole('button', { name: /^مصر/ }));
    expect(dialog.queryByText(WRONG)).toBeNull();
  });

  it('corrected, it is saved', async () => {
    await refused();
    type('+966500000105');
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi)[0]?.body).toEqual({ own_phone_e164: '+966500000105', version: 1 });
  });
});
