import type { SalesFamilyView } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import type { MockCall } from '@ab/testing/mock-call';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { z } from 'zod';
import { SalesTransferScreen } from '@/sales-subscribe/screens/SalesTransferScreen';
import { renderWithQuery } from '@/test/query';
import { onTheWay } from '@/payments/testing/on-the-way';
import { chatImage, familyOf, KID2, kid, NAME, NAME2, openSub, salesPayment } from './fixtures';

const sentId = z.object({ clientRequestId: z.uuid() });

/** The brother, the second child, and the package he owes 90 on. */
const brother = openSub({
  id: 'sub-2',
  student: { id: KID2, code: 'AB-0202', name: NAME2 },
  due: 90,
});
export const brotherKid = kid({ id: KID2, name: NAME2, open: [brother] });
export const both = familyOf(kid({ open: [openSub()] }), brotherKid);
export const brotherOnly = familyOf(kid(), brotherKid);
export const noneOpen = familyOf(kid());
/** 100 of the sister's 180, and the family once that is booked. */
export const hundred = { ...salesPayment(), amount: 100 };
export const partPaid = familyOf(kid({ open: [openSub({ paid: 100, due: 80 })] }), brotherKid);

/** Query results reach the screen on a timer. */
export const drawn = () => act(async () => new Promise((draw) => setTimeout(draw, 0)));

/** The transfer screen over an API the test speaks for: `before` is read until `now` is called. */
export async function openTransfer(mockApi: MockCall, before: SalesFamilyView) {
  mockApi.onRead(() => before);
  const { client } = await renderWithQuery(<SalesTransferScreen />);
  await screen.findByText(t.payments.subscription);
  const now = (family: SalesFamilyView) => mockApi.onRead(() => family);
  // Query results reach the screen on a timer: let it run, so the test sees the new family.
  const again = () =>
    act(async () => {
      await client.invalidateQueries();
      await new Promise((drawn) => setTimeout(drawn, 0));
    });
  const settled = () => waitFor(() => expect(client.isFetching()).toBe(0));
  const close = () => cleanup();
  const open = async () => {
    await renderWithQuery(<SalesTransferScreen />, client);
    await drawn();
  };
  /** The screen is closed and opened again in the same app. */
  const reopen = async () => {
    await close();
    await open();
  };
  return { client, now, again, settled, close, open, reopen };
}

export const transfersOf = (mockApi: MockCall) =>
  mockApi.writes().filter((w) => w.path === '/sales/payments');
export const requestIdsOf = (mockApi: MockCall) =>
  transfersOf(mockApi).map((w) => sentId.parse(w.body).clientRequestId);

export const save = () =>
  fireEvent.press(screen.getByRole('button', { name: t.salesMoney.saveTransfer }));
export const pickChild = (name: string) =>
  fireEvent.press(screen.getByRole('radio', { name: new RegExp(name) }));
export const amountField = () => screen.getByLabelText(t.payments.amount);
export const enterAmount = async (text: string) =>
  fireEvent.changeText(await screen.findByLabelText(t.payments.amount), text);

/** The chat's one file is picked for the package on the screen; its copy is on its way. */
export async function copyOnTheWay(mockApi: MockCall, family: () => SalesFamilyView) {
  mockApi.onRead(({ path }) => {
    if (path.startsWith('/sales/money/family')) return family();
    return path.startsWith('/sales/money/chat-receipts?') ? [chatImage] : {};
  });
  await fireEvent.press(screen.getByRole('button', { name: t.salesMoney.receiptFromChat }));
  const wire = onTheWay(mockApi);
  await fireEvent.press(
    await screen.findByRole('button', { name: new RegExp(chatImage.caption ?? '') }),
  );
  return async () => {
    await wire.answer({ receipt_path: 'sub/chat-1.jpg' });
    await drawn();
  };
}

/** The sister's 100 is on its way while the brother's 50 is entered. */
export async function saveThenLookAway(mockApi: MockCall) {
  const family = await openTransfer(mockApi, both);
  await pickChild(NAME);
  await enterAmount('100');
  const wire = onTheWay(mockApi);
  await save();
  await pickChild(NAME2);
  await enterAmount('50');
  return { family, wire };
}
