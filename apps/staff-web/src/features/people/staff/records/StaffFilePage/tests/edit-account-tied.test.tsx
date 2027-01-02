import type { StaffFile } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import {
  button,
  dialogOf,
  fileTitle,
  openFile,
  PERSON,
  sentOf,
} from '@/features/people/staff/testing/file-host';
import { TWINS } from '@/features/people/staff/testing/people';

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
const C = t.hr.file.changed;
const [theirs, mine] = TWINS;
const TAIL = t.hr.existing.numberEnds.replace('{digits}', '1234');
const tiedTo = (who: string) => C.tied.replace('{who}', who);

/** I chose one of two people of one name while a colleague tied the file to the other. */
async function tiedMeanwhile(changes: Partial<StaffFile> = {}) {
  if (!theirs || !mine) throw new Error('no twins');
  const store = openFile(mockApi, { candidates: TWINS });
  await fileTitle();
  fireEvent.click(button(t.common.edit));
  const title = t.hr.file.edit.title;
  const dialog = dialogOf(title.replace('{name}', PERSON.name));
  await dialog.findAllByRole('option', { name: new RegExp(mine.name) });
  const who = dialog.getByLabelText(N.who);
  fireEvent.change(who, { target: { value: mine.teacher_id } });
  const { teacher_id, profile_id, name } = theirs;
  const tied = { teacher_id, profile_id, name, phone_e164: '+966500001234' };
  store.file = { ...PERSON, ...tied, ...changes, version: 2 };
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'changed' })));
  fireEvent.click(button(t.common.save));
  const alert = await screen.findByRole('alert');
  return { store, said: alert.textContent, name };
}

describe('a colleague ties the file to an account before my choice is saved', () => {
  it('says whose account it is by the number, and that my choice was not saved', async () => {
    const { said, name } = await tiedMeanwhile();
    expect(said).toBe(`${tiedTo(`${name} (${TAIL})`)} ${C.check}`);
    expect(screen.queryByLabelText(N.who)).toBeNull();
  });

  it('an account without a number is told by the name', async () => {
    const { said, name } = await tiedMeanwhile({ phone_e164: null });
    expect(said).toContain(tiedTo(name));
  });

  it('names what else they changed', async () => {
    const { said } = await tiedMeanwhile({ job_title: 'محاسبة' });
    expect(said).toContain(C.also.replace('{fields}', N.jobTitle));
  });

  it('the next save leaves the account they chose alone', async () => {
    const { store } = await tiedMeanwhile();
    mockApi.onWrite(() => store.file);
    fireEvent.change(screen.getByLabelText(N.jobTitle), { target: { value: 'مشرف' } });
    fireEvent.click(button(t.common.save));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi).at(-1)?.body).toEqual({ job_title: 'مشرف', version: 2 });
  });
});
