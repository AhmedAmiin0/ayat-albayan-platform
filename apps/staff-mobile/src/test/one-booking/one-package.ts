import { t } from '@ab/mobile-kit';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { bookedOnce } from './booked-once';
import { earlierLine } from './earlier-line';
import type { MadePackage, PackageForm } from './one-booking.types';
import { openFilled } from './open-form';

const half = { name: t.pricing.durations['30'] };
const otherLength = async () => fireEvent.press(await screen.findByRole('radio', half));
const ownPrice = new RegExp(t.subscriptions.customPrice.label.split(' (')[0] ?? 'none');
const typePrice = async (price: string) =>
  fireEvent.changeText(await screen.findByLabelText(ownPrice), price);
const changed = ({ made }: PackageForm, to: Partial<MadePackage>) =>
  made.forEach((pkg) => Object.assign(pkg, to));

/** The button of a save on its way sends nothing, and then the answer comes. */
async function waitsForTheFirst(form: PackageForm) {
  const saving = await screen.findByRole('button', { name: form.words.saving });
  expect(saving).toBeDisabled();
  await fireEvent.press(saving);
  await form.server.answer();
  expect(form.server.ids()).toHaveLength(1);
}

/** The form names the package that exists, and was not told that its own was made. */
async function namesTheFirst(form: PackageForm) {
  const [first] = form.made;
  const said = () => screen.getByRole('alert');
  await waitFor(() => expect(said()).toHaveTextContent(earlierLine(first)));
  expect(() => form.told()).toThrow();
  expect(form.server.bookings()).toBe(1);
}

/** The first two presses sent one id and the third its own, for the second package. */
async function thenItsOwn(form: PackageForm) {
  await waitFor(form.told);
  const [first, again, anew] = form.server.ids();
  expect(again).toBe(first);
  expect(anew).not.toBe(first);
  expect(form.server.bookings()).toBe(2);
}

async function changedDuringSave(form: PackageForm) {
  const at = await openFilled(form, 'held');
  await at.press();
  await otherLength();
  await waitsForTheFirst(form);
  await bookedOnce(form, 1);
}

async function openedForAnother(form: PackageForm) {
  const at = await openFilled(form, 'held');
  form.server.reads('old');
  await at.press();
  const again = await at.reopen();
  await otherLength();
  await waitsForTheFirst(form);
  await namesTheFirst(form);
  await again.press();
  await waitFor(form.told);
  expect(form.server.bookings()).toBe(2);
}

async function cancelledSince(form: PackageForm) {
  const at = await openFilled(form, 'lost');
  await at.press();
  await at.settled();
  changed(form, { status: 'cancelled' });
  await at.press();
  await thenItsOwn(form);
}

async function anotherAfterLoss(form: PackageForm) {
  const at = await openFilled(form, 'lost');
  await at.press();
  await at.settled();
  await otherLength();
  await at.press();
  await namesTheFirst(form);
  expect(screen.getByRole('radio', half)).toBeChecked();
  await at.press();
  await thenItsOwn(form);
}

async function ownPriceAfterLoss(form: PackageForm) {
  const at = await openFilled(form, 'lost');
  await fireEvent.press(screen.getByRole('checkbox', { name: t.paymentLinks.customAmount }));
  await typePrice('200');
  await at.press();
  await at.settled();
  await typePrice('150');
  await at.press();
  await namesTheFirst(form);
  await at.press();
  await thenItsOwn(form);
  expect(form.made.map(({ price }) => price)).toEqual([200, 150]);
}

async function openedAfterLoss(form: PackageForm) {
  const at = await openFilled(form, 'lost');
  form.server.reads('old');
  await at.press();
  await at.settled();
  const again = await at.reopen();
  await otherLength();
  await again.press();
  await namesTheFirst(form);
}

async function paidSince(form: PackageForm) {
  const at = await openFilled(form, 'lost');
  await at.press();
  await at.settled();
  changed(form, { status: 'active', paid: 180 });
  await at.press();
  await namesTheFirst(form);
  form.filled();
  await at.press();
  await thenItsOwn(form);
}

/** What only a form of packages can do wrong, beside `ONE_BOOKING`. */
export const ONE_PACKAGE: Readonly<Record<string, (form: PackageForm) => Promise<void>>> = {
  'another length during the save: no second package': changedDuringSave,
  'closed during the save and opened for another length: the first package is named':
    openedForAnother,
  'a lost package that is cancelled by now is not called saved: a new one is': cancelledSince,
  'another length after a lost answer: the first package is named, not called saved':
    anotherAfterLoss,
  'another own price after a lost answer: the first package is named, not called saved':
    ownPriceAfterLoss,
  'closed after a lost answer and opened for another length: the first package is named':
    openedAfterLoss,
  'a lost package that is paid by now is named: the next press makes a second one': paidSince,
};
