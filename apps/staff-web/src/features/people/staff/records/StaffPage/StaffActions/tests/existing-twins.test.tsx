import type { StaffCandidate } from '@ab/shared';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { openList } from '@/features/people/staff/testing/list-host';
import { CANDIDATES, HUDA, NUMBERLESS, TWINS } from '@/features/people/staff/testing/people';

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

const E = t.hr.existing;
const ROLE = t.activity.roles.teacher;
const TAILS = ['1234', '5678'].map((digits) => `· ${E.numberEnds.replace('{digits}', digits)}`);
const oneOf = (n: number) => E.oneOf.replace('{n}', String(n)).replace('{total}', '2');

async function openDialog(candidates: StaffCandidate[]) {
  openList(mockApi, { pages: [HUDA], candidates });
  const button = t.hr.list.addExisting.replace('{n}', String(candidates.length));
  fireEvent.click(await screen.findByRole('button', { name: button }));
  return within(screen.getByRole('dialog', { name: E.title }));
}

describe('two of one name among those the academy already knows', () => {
  it('each show the end of their number beside the role; nobody else does', async () => {
    const [first] = CANDIDATES;
    if (!first) throw new Error('no candidate');
    const dialog = await openDialog([{ ...first, phone_tail: '9999' }, ...TWINS]);
    const said = dialog.getAllByText(new RegExp(`^${ROLE}`)).map((line) => line.textContent);
    expect(said).toEqual([ROLE, ...TAILS.map((tail) => `${ROLE} ${tail}`)]);
  });

  it('without a number say so, and are two lines that differ', async () => {
    const dialog = await openDialog(NUMBERLESS);
    const said = dialog.getAllByText(new RegExp(`^${ROLE}`)).map((line) => line.textContent);
    expect(said).toEqual([1, 2].map((n) => `${ROLE} · ${E.noNumber} · ${oneOf(n)}`));
  });

  it('keep in the answer the place they had in the list', async () => {
    const [one, two] = NUMBERLESS;
    if (!one || !two) throw new Error('no twins');
    const third = { ...two, teacher_id: 'f5000000-0000-4000-8000-000000000023' };
    const { teacher_id, profile_id } = third;
    const skipped = [{ teacher_id, profile_id, reason: 'already_there' as const }];
    mockApi.onWrite(() => ({ added: [HUDA.id], skipped }));
    const dialog = await openDialog([one, two, third]);
    fireEvent.click(dialog.getAllByRole('checkbox', { name: /محمد أحمد/ })[0] ?? document.body);
    fireEvent.click(dialog.getByRole('button', { name: E.submit.replace('{n}', '2') }));
    const place = E.oneOf.replace('{n}', '3').replace('{total}', '3');
    const said = `${third.name} (${ROLE}) · ${E.noNumber} · ${place}`;
    expect(await dialog.findByText(said)).toBeTruthy();
  });

  it('are told apart in the answer too, when one of them was left out', async () => {
    const [, second] = TWINS;
    const skipped = [
      { teacher_id: second?.teacher_id, profile_id: null, reason: 'already_there' as const },
    ];
    mockApi.onWrite(() => ({ added: [HUDA.id], skipped }));
    const dialog = await openDialog(TWINS);
    fireEvent.click(dialog.getByRole('button', { name: E.submit.replace('{n}', '2') }));
    const said = `${second?.name ?? ''} (${ROLE}) ${TAILS[1] ?? ''}`;
    expect(await dialog.findByText(said)).toBeTruthy();
  });

  it('with another role are told apart in the answer by it, as in the list', async () => {
    const [teacher] = TWINS;
    if (!teacher) throw new Error('no twin');
    const profile_id = 'f7000000-0000-4000-8000-000000000099';
    const sales = { ...teacher, teacher_id: null, profile_id, role: 'sales' as const };
    const skipped = [{ teacher_id: null, profile_id, reason: 'already_there' as const }];
    mockApi.onWrite(() => ({ added: [HUDA.id], skipped }));
    const dialog = await openDialog([teacher, sales]);
    fireEvent.click(dialog.getByRole('button', { name: E.submit.replace('{n}', '2') }));
    const said = `${sales.name} (${t.activity.roles.sales})`;
    expect(await dialog.findByText(said)).toBeTruthy();
  });
});
