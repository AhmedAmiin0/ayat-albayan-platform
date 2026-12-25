import type { StaffPapers } from '@ab/shared';
import { aStaffMember } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import {
  askedOf,
  CONTRACT,
  dialogOf,
  fileTitle,
  KINDS,
  openFile,
  PAPERS,
  sentOf,
  type FileScene,
} from '@/features/people/staff/testing/file-host';
import { HR_KEYS } from '@/features/people/staff/testing/hr-harness';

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

const R = t.hr.file.remove;
const EMPTY = aStaffMember().file();
const NO_PAPERS: StaffPapers = { papers: [], kinds: KINDS };
const PATH = `/hr/staff/${EMPTY.id}`;
const TITLE = R.title.replace('{name}', EMPTY.name);
const without = (key: string) => HR_KEYS.filter((held) => held !== key);
const offer = () => screen.queryByRole('button', { name: R.open });

async function openEmpty(scene: FileScene = {}) {
  const onRemoved = vi.fn();
  openFile(mockApi, { file: EMPTY, papers: NO_PAPERS, onRemoved, ...scene });
  await fileTitle(EMPTY.name);
  return onRemoved;
}
async function askToRemove() {
  fireEvent.click(await screen.findByRole('button', { name: R.open }));
  const dialog = dialogOf(TITLE);
  return { dialog, yes: () => fireEvent.click(dialog.getByRole('button', { name: R.open })) };
}

describe('a file that was made by mistake', () => {
  it('is deleted after a question, and the page is left', async () => {
    const onRemoved = await openEmpty();
    mockApi.onWrite(() => undefined);
    const { dialog, yes } = await askToRemove();
    expect(dialog.getByText(R.text)).toBeTruthy();
    expect(sentOf(mockApi)).toEqual([]);
    yes();
    await waitFor(() => expect(onRemoved).toHaveBeenCalledTimes(1));
    expect(sentOf(mockApi)).toEqual([{ method: 'DELETE', path: PATH, body: undefined }]);
  });

  it('is not asked for again once it is gone', async () => {
    const onRemoved = await openEmpty();
    mockApi.onWrite(() => undefined);
    (await askToRemove()).yes();
    await waitFor(() => expect(onRemoved).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(askedOf(mockApi).at(-1)).toBe(`DELETE ${PATH}`);
  });

  it('that somebody wrote into meanwhile stays, and the dialog says why', async () => {
    const onRemoved = await openEmpty();
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'not_empty' })));
    const { dialog, yes } = await askToRemove();
    yes();
    expect(await dialog.findByText(t.hr.staff.errors.not_empty)).toBeTruthy();
    expect(onRemoved).not.toHaveBeenCalled();
  });

  it('can be deleted after the work was ended too', async () => {
    await openEmpty({ file: { ...EMPTY, ended_on: '2026-12-31', end_kind: 'other' } });
    expect(await screen.findByRole('button', { name: R.open })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.hr.file.ending.open })).toBeNull();
  });

  it('whoever may not see papers is offered it too, and the server decides', async () => {
    await openEmpty({ keys: without('staff.papers') });
    expect(offer()).not.toBeNull();
  });
});

describe('a file that is kept', () => {
  const withContract = aStaffMember().contracts(CONTRACT).file();
  const papersKnown = () => waitFor(() => expect(askedOf(mockApi)).toContain(`GET ${PATH}/papers`));

  it.each<[string, FileScene]>([
    ['one with a contract', { file: withContract }],
    ['one with a paper', { papers: PAPERS }],
    ['one of which nothing may be changed', { keys: without('staff.write') }],
  ])('%s offers no delete', async (_, scene) => {
    await openEmpty(scene);
    await papersKnown();
    await screen.findByRole('tab', { name: /\d/ });
    expect(offer()).toBeNull();
  });

  it('while its papers are not known nothing is offered', async () => {
    openFile(mockApi, { file: EMPTY });
    mockApi.answer('GET', `${PATH}/papers`, new Promise(() => undefined));
    await fileTitle(EMPTY.name);
    await papersKnown();
    expect(offer()).toBeNull();
  });
});
