import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { SALES_QUOTE, student } from '@/features/sales/sales-money/sales-money-fixture';
import { SalesMoneyFlow } from '@/features/sales/sales-money/SalesMoneyFlow';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => false }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const LIST = '/sales/subscriptions/teachers';
const MAN = { id: '7a000000-0000-4000-8000-000000000001', name: 'عمر', gender: 'male' };
const WOMAN = { id: '7a000000-0000-4000-8000-000000000002', name: 'أبرار', gender: 'female' };
const BOY = student({ name: 'يوسف', code: 'AB-0190' });
const GIRL = student({ id: '0b6a7c1e-3333-4a8e-9b00-000000000003' });

function open() {
  const answers: Record<string, unknown> = {
    '/settings': {},
    [`${LIST}?studentId=${BOY.id}`]: [MAN, WOMAN],
    [`${LIST}?studentId=${GIRL.id}`]: [{ ...WOMAN, girl_list: 'women_only' }],
  };
  mockApi.onRead(({ path }) => answers[path] ?? []);
  mockApi.onWrite(() => SALES_QUOTE);
  const students = [BOY, GIRL];
  renderWithClient(<SalesMoneyFlow start="subscribe" students={students} onClose={vi.fn()} />);
  return within(screen.getByRole('dialog', { name: t.salesMoney.newSubscription }));
}
const asked = () =>
  mockApi.reads().flatMap(({ path }) => (path.startsWith(LIST) ? [path.slice(LIST.length)] : []));

describe('«المعلم/ة» in the subscribe step: the list of the child picked (R-OPEN-01)', () => {
  afterEach(() => mockApi.reset());

  it('asks for this child and shows each child its own list, never the other’s', async () => {
    const dialog = open();
    const select = (name: string) => dialog.getByRole<HTMLSelectElement>('combobox', { name });
    const pick = (id: string) =>
      fireEvent.change(select(t.salesMoney.pickChild), { target: { value: id } });
    const offered = () => [...select(t.salesMoney.teacher).options].map((o) => o.value);
    expect(asked()).toEqual([]);

    pick(BOY.id);
    await waitFor(() => expect(offered()).toEqual(['', MAN.id, WOMAN.id]));
    expect(asked()).toEqual([`?studentId=${BOY.id}`]);

    pick(GIRL.id);
    expect(offered()).not.toContain(MAN.id);
    await waitFor(() => expect(offered()).toEqual(['', WOMAN.id]));
    expect(asked()).toEqual([`?studentId=${BOY.id}`, `?studentId=${GIRL.id}`]);
    expect(dialog.getByText(new RegExp(t.genderRule.listNote))).toBeTruthy();
  });
});
