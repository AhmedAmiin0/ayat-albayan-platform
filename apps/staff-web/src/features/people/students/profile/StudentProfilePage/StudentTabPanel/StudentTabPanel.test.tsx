import { studentProfileFixture } from '@ab/shared/testing';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { mockCall } from '@ab/testing/mock-call';
import { expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { studentBalanceQuery } from '@/features/finance/subscriptions/api';
import { balanceOf, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { signedIn } from '@/test/signed-in';
import { StudentTabPanel } from '.';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const nothing = vi.hoisted(() => () => null);
vi.mock('@/features/teaching/course-actions', () => ({ CourseCardPanel: nothing }));
vi.mock('@/features/teaching/booking', () => ({ TrialDatesSection: nothing }));
vi.mock('@/features/teaching/classroom', () => ({
  AssistantsManager: nothing,
  StudentJoinLink: nothing,
}));

const FIRST = studentProfileFixture({ id: 'stu-1', name: 'سهيلة' });
const SISTER = studentProfileFixture({ id: 'stu-2', name: 'مريم' });
const UNUSED = { ...WEEKLY, balance: { ...WEEKLY.balance, lessons_used: 0, remaining: 4 } };

it("back to a sister's file: the open package dialog stays behind", async () => {
  mockApi.onRead(() => balanceOf([UNUSED]));
  const client = signedIn();
  for (const { id } of [FIRST, SISTER])
    client.setQueryData(studentBalanceQuery(id).queryKey, balanceOf([UNUSED]));
  const file = (student: typeof FIRST) => (
    <QueryClientProvider client={client}>
      <StudentTabPanel student={student} tab="course" canWrite />
    </QueryClientProvider>
  );
  const { rerender } = render(file(FIRST));
  fireEvent.click(screen.getByRole('button', { name: t.subscriptions.cancel.action }));
  expect(await screen.findByRole('dialog')).toBeTruthy();
  rerender(file(SISTER));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: t.subscriptions.cancel.action })).toBeTruthy();
});
