import { earlierWords } from '@ab/client-core';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { money, t } from '@ab/mobile-kit';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { KID, salesPayment } from '@/sales-subscribe/testing/fixtures';
import { TransferDone } from '@/sales-subscribe/components/TransferDone/TransferDone';
import { earlierLine, sameLine } from '@/test/money/earlier-line';

const mockPush = jest.fn();
const mockDismissTo = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (h: unknown) => mockPush(h), dismissTo: (h: unknown) => mockDismissTo(h) },
}));

/** The mark is a decoration: a screen reader does not meet it. */
const HIDDEN = { includeHiddenElements: true };

beforeEach(() => jest.clearAllMocks());

test('«احجز أيام الحلقات الآن» opens the course wizard for the student, in her tree', async () => {
  const onDone = jest.fn();
  await render(
    <TreeBaseProvider value="/sales">
      <TransferDone payment={salesPayment('active')} onDone={onDone} />
    </TreeBaseProvider>,
  );
  expect(screen.getByText(t.salesMoney.becameSubscribed)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.booking.bookCourseDays }));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/sales/inbox/sales-course',
    params: { studentId: KID },
  });
  // A tab's screen, so the chat group pops back to her tabs instead of a second tab host.
  await fireEvent.press(screen.getByRole('button', { name: t.salesMoney.openMyPayments }));
  expect(mockDismissTo).toHaveBeenCalledWith('/sales/more/earnings?view=payments');
  await fireEvent.press(screen.getByRole('button', { name: t.salesMoney.done }));
  expect(onDone).toHaveBeenCalled();
});

test('the admin tree (double role) links without a prefix', async () => {
  await render(<TransferDone payment={salesPayment('new')} onDone={jest.fn()} />);
  expect(screen.getByText(t.salesMoney.transferSaved)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.booking.bookCourseDays }));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/inbox/sales-course',
    params: { studentId: KID },
  });
});

test('the payment of an earlier press: her last amount is not called saved, the rest is named', async () => {
  const amount = money(180, 'SAR');
  const said = (rest?: string) => earlierWords(t.payments, { amount, rest, same: false });
  const done = { payment: salesPayment(), onDone: jest.fn() };
  await render(<TransferDone {...done} rest={20} />);
  expect(screen.queryByText(earlierLine(money(180, 'SAR')))).toBeNull();
  await screen.rerender(<TransferDone {...done} earlier />);
  expect(screen.getByText(said())).toBeTruthy();
  await screen.rerender(<TransferDone {...done} earlier rest={20} />);
  expect(screen.getByText(said(money(20, 'SAR')))).toBeTruthy();
  await screen.rerender(<TransferDone {...done} earlier same />);
  expect(screen.getByText(sameLine(amount))).toBeTruthy();
});

test.each(['active', 'new'] as const)(
  'an earlier payment of a student who is %s: the warning is the title, without the green mark',
  async (status) => {
    const done = { payment: salesPayment(status), onDone: jest.fn() };
    const view = await render(<TransferDone {...done} />);
    expect(screen.getByTestId('nuqta-fill', HIDDEN)).toBeTruthy();
    await view.rerender(<TransferDone {...done} earlier rest={20} />);
    expect(screen.queryByTestId('nuqta-fill', HIDDEN)).toBeNull();
    expect(screen.queryByText(t.salesMoney.becameSubscribed)).toBeNull();
    expect(screen.queryByText(t.salesMoney.transferSaved)).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent(earlierLine(money(180, 'SAR')));
  },
);
