import { studentProfileFixture } from '@ab/shared/testing';
import type { StudentStatus } from '@ab/catalog';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { balanceOf, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { StudentProfilePage } from '@/features/people/students/profile/StudentProfilePage';
import { signedIn } from '@/test/signed-in';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));
vi.mock('@/features/people/students/profile/StudentProfilePage/StudentTabPanel', () => ({
  StudentTabPanel: () => null,
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const NOTE = 'تجديد مبكر';
const known = { status: 'expired' as StudentStatus, packages: [WEEKLY] };
const answer = ({ path }: { path: string }) =>
  path.endsWith('/balance')
    ? balanceOf(known.packages)
    : studentProfileFixture({ id: 'stu-1', name: 'سهيلة', status: known.status });

beforeEach(() => {
  Object.assign(known, { status: 'expired', packages: [WEEKLY] });
  mockApi.reset();
  mockApi.onRead(answer);
  mockApi.onWrite(({ path }) => (path === '/subscriptions/quote' ? WEEKLY.price_source : WEEKLY));
});

async function openRenewal() {
  const client = signedIn();
  render(
    <QueryClientProvider client={client}>
      <StudentProfilePage studentId="stu-1" tab="course" onTab={vi.fn()} />
    </QueryClientProvider>,
  );
  const button = () => screen.getByRole<HTMLButtonElement>('button', { name: t.students.renew });
  await vi.waitFor(() => expect(button().disabled).toBe(false));
  fireEvent.click(button());
  // Looked up each time: a dialog taken away still answers from its old element.
  const dialog = () => within(screen.getByRole('dialog'));
  const notes = () => dialog().getByLabelText<HTMLInputElement>(t.subscriptions.notes);
  fireEvent.change(notes(), { target: { value: NOTE } });
  /** Everything is read again, and drawn. */
  const readAgain = async () => {
    await act(() => client.refetchQueries());
    await screen.findByText(t.enums.studentStatus[known.status]);
  };
  return { dialog, notes, readAgain };
}

describe('the renewal is open while the student is read again', () => {
  it('no longer package-ended: the form keeps its entry and saves', async () => {
    const { dialog, notes, readAgain } = await openRenewal();
    known.status = 'active';
    await readAgain();
    expect(notes().value).toBe(NOTE);
    fireEvent.click(dialog().getByRole('button', { name: t.common.save }));
    expect(await screen.findByText(t.subscriptions.saved)).toBeTruthy();
  });

  it('a renewal no longer offered: the open form stays', async () => {
    const { notes, readAgain } = await openRenewal();
    Object.assign(known, { status: 'new', packages: [] });
    await readAgain();
    expect(notes().value).toBe(NOTE);
  });
});
