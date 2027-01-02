import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { mockCall } from '@ab/testing/mock-call';
import { afterEach, expect, it, vi } from 'vitest';
import { t, teacherLabel } from '@ab/web-kit';
import { signedIn } from '@/test/signed-in';
import { balanceQuery } from '@/features/finance/teacher-earnings/api';
import { BALANCE, page, PAYMENT, SESSIONS } from '@/features/finance/teacher-earnings/fixtures';
import { Route } from '@/routes/admin/teachers/$teacherId_.earnings';

vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const OTHER = { ...BALANCE, teacher: { id: 't2', display_name_ar: 'هدى' } };

afterEach(() => vi.restoreAllMocks());

it("back to another teacher's earnings: the open payment and the ticks stay behind", async () => {
  mockApi.onRead(({ path }) => (path.includes('/sessions') ? page(SESSIONS) : page([PAYMENT])));
  mockApi.answer('GET', '/teacher-earnings/t1', BALANCE);
  mockApi.answer('GET', '/teacher-earnings/t2', OTHER);
  const client = signedIn('earnings.write');
  for (const known of [BALANCE, OTHER])
    client.setQueryData(
      balanceQuery({ kind: 'admin', teacherId: known.teacher.id }).queryKey,
      known,
    );
  const params = vi.spyOn(Route, 'useParams').mockReturnValue({ teacherId: 't1' });
  const Page = Route.options.component;
  if (!Page) throw new Error('the route draws no page');
  await Page.preload?.();
  const shown = () => (
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>
  );
  const { rerender } = render(shown());
  await screen.findByText(t.earnings.statusName.partially_paid);
  fireEvent.click(screen.getAllByRole('checkbox')[2] as HTMLElement);
  const chosen = { name: t.earnings.payChosen.replace('{count}', '1') };
  fireEvent.click(screen.getByRole('button', chosen));
  expect(await screen.findByRole('dialog')).toBeTruthy();
  params.mockReturnValue({ teacherId: 't2' });
  rerender(shown());
  const title = `${t.earnings.title} · ${teacherLabel(OTHER.teacher)}`;
  expect(await screen.findByRole('heading', { name: title })).toBeTruthy();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByRole('button', chosen)).toBeNull();
});
