import { daysBefore } from '@ab/shared';
import { lessonsOf } from '@ab/money';
import { riyadhToday } from '@ab/time';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { CreateSubscriptionDialog } from '@/features/finance/subscriptions/create/CreateSubscriptionDialog/CreateSubscriptionDialog';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
const perms = vi.hoisted(() => ({ list: ['subscriptions.set_start_date'] }));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@/features/people/auth', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePermissions: () => ({ permissions: perms.list, can: (p: string) => perms.list.includes(p) }),
}));

// Used lessons are asked only with a start before today.
const posts = () =>
  mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .filter((c) => c[1] === '/subscriptions')
    .map((c) => c[2] as Record<string, unknown>);
const today = riyadhToday();
const past = daysBefore(today, 10);

function open() {
  mockApi.onWrite(async ({ method: _m, path }) =>
    path === '/subscriptions/quote' ? WEEKLY.price_source : WEEKLY,
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CreateSubscriptionDialog
        student={{ id: 'stu-1', name: 'سهيلة', code: 'AB-0183' }}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    </QueryClientProvider>,
  );
  const dialog = within(screen.getByRole('dialog', { name: t.subscriptions.new }));
  const day = (value: string) =>
    fireEvent.change(dialog.getByLabelText(t.subscriptions.startsOn), { target: { value } });
  const more = () =>
    fireEvent.click(dialog.getByRole('button', { name: t.salesMoney.usedBeforeMore }));
  const stepper = () => dialog.queryByRole('group', { name: t.salesMoney.usedBefore });
  const save = () => fireEvent.click(dialog.getByRole('button', { name: t.common.save }));
  return { dialog, day, more, stepper, save };
}

describe('CreateSubscriptionDialog: lessons used before the platform', () => {
  afterEach(() => {
    mockApi.reset('write');
    perms.list = ['subscriptions.set_start_date'];
  });

  it('hidden for today; a past day shows it at 0 with its note, and the body carries the count', async () => {
    const { dialog, day, more, stepper, save } = open();
    expect(stepper()).toBeNull();
    day(past);
    expect(stepper()?.textContent).toContain('0');
    expect(dialog.getByText(t.salesMoney.usedBeforeHint)).toBeTruthy();
    more();
    save();
    await vi.waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0]).toMatchObject({ startsOn: past, lessonsUsedBefore: 1 });
  });

  it('0 is not sent; moving the day to today hides it and puts it back to 0', async () => {
    const { day, more, stepper, save } = open();
    day(past);
    more();
    day(today);
    expect(stepper()).toBeNull();
    day(past);
    expect(stepper()?.textContent).toContain('0');
    save();
    await vi.waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0]).not.toHaveProperty('lessonsUsedBefore');
  });

  it('stops at every lesson but one (12 lessons, 3 days a week: 11, owner 2026-11-02)', () => {
    const { dialog, day, more } = open();
    day(past);
    const max = lessonsOf('standard') - 1;
    for (let i = 0; i < max + 3; i += 1) more();
    expect(dialog.getByRole('group', { name: t.salesMoney.usedBefore }).textContent).toContain(
      String(max),
    );
    expect(
      dialog.getByRole('button', { name: t.salesMoney.usedBeforeMore }).hasAttribute('disabled'),
    ).toBe(true);
  });

  it('without subscriptions.set_start_date: never shown', () => {
    perms.list = [];
    const { day, stepper } = open();
    day(past);
    expect(stepper()).toBeNull();
  });

  it('maps the API refusal through packagePayment.error', async () => {
    const { dialog, day, more, save } = open();
    mockApi.onWrite(async ({ method: _m, path }) => {
      if (path === '/subscriptions/quote') return WEEKLY.price_source;
      throw new ApiError(400, { code: 'used_before_too_many' });
    });
    day(past);
    more();
    save();
    expect(await dialog.findByText(t.packagePayment.error.used_before_too_many)).toBeTruthy();
  });
});
