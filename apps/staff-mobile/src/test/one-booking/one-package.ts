import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { bookedOnce } from './booked-once';
import type { PackageForm } from './one-booking.types';
import { openFilled } from './open-form';

async function waitsForTheFirst(form: PackageForm) {
  const saving = await screen.findByRole('button', { name: form.words.saving });
  expect(saving).toBeDisabled();
  await fireEvent.press(saving);
  await form.server.answer();
  await bookedOnce(form, 1);
}

async function priceChangedDuringSave(form: PackageForm) {
  const at = await openFilled(form, 'held');
  await at.press();
  await form.otherPrice();
  await waitsForTheFirst(form);
}

async function openedForAnotherPrice(form: PackageForm) {
  const at = await openFilled(form, 'held');
  form.server.reads('old');
  await at.press();
  await at.reopen();
  await form.otherPrice();
  await waitsForTheFirst(form);
}

async function cancelledSince(form: PackageForm) {
  const at = await openFilled(form, 'lost');
  await at.press();
  await at.settled();
  form.cancelled();
  await at.press();
  await waitFor(form.told);
  const [first, again, anew] = form.server.ids();
  expect(again).toBe(first);
  expect(anew).not.toBe(first);
  expect(form.server.bookings()).toBe(2);
}

/** What only a form of packages can do wrong, beside `ONE_BOOKING`. */
export const ONE_PACKAGE: Readonly<Record<string, (form: PackageForm) => Promise<void>>> = {
  'another price during the save: no second package': priceChangedDuringSave,
  'closed during the save and opened for another price: no second package': openedForAnotherPrice,
  'a lost package that is cancelled by now is not called saved: a new one is': cancelledSince,
};
