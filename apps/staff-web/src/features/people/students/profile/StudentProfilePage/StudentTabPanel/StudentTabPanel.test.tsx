import { studentProfileFixture } from '@ab/shared/testing';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { mockCall } from '@ab/testing/mock-call';
import { beforeEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { studentBalanceQuery } from '@/features/finance/subscriptions/api';
import { balanceOf, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { appClient, paymentsServer } from '@/features/finance/subscriptions/payments-fixture';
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

beforeEach(() => mockApi.reset());

function openFile() {
  mockApi.onRead(({ path }) => (path.endsWith('/balance') ? balanceOf([UNUSED]) : { items: [] }));
  const client = appClient();
  for (const { id } of [FIRST, SISTER])
    client.setQueryData(studentBalanceQuery(id).queryKey, balanceOf([UNUSED]));
  const file = (student: typeof FIRST) => (
    <QueryClientProvider client={client}>
      <StudentTabPanel student={student} tab="course" canWrite />
    </QueryClientProvider>
  );
  const { rerender } = render(file(FIRST));
  return { goTo: (student: typeof FIRST) => rerender(file(student)) };
}

it("back to a sister's file: the open package dialog stays behind", async () => {
  const { goTo } = openFile();
  fireEvent.click(screen.getByRole('button', { name: t.subscriptions.cancel.action }));
  expect(await screen.findByRole('dialog')).toBeTruthy();
  goTo(SISTER);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: t.subscriptions.cancel.action })).toBeTruthy();
});

it("to a sister's file and back during a payment: paid again, it is the same payment", async () => {
  const server = paymentsServer();
  const answers: (() => void)[] = [];
  mockApi.onWrite(({ body }) => {
    const booked = server.book(body);
    return new Promise((resolve) => answers.push(() => resolve(booked)));
  });
  const { goTo } = openFile();
  const pay = async (sent: number) => {
    fireEvent.click(screen.getByRole('button', { name: t.payments.record }));
    const dialog = within(await screen.findByRole('dialog'));
    fireEvent.click(dialog.getByRole('button', { name: t.payments.record }));
    await vi.waitFor(() => expect(answers).toHaveLength(sent));
  };
  await pay(1);
  goTo(SISTER);
  goTo(FIRST);
  await pay(2);
  answers.forEach((give) => give());
  expect(await screen.findByText(t.payments.saved)).toBeTruthy();
  expect(server.booked()).toEqual(['sub-1: 145']);
});
