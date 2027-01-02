import { screen, waitFor } from '@testing-library/react-native';
import { earlierLine } from './earlier-line';
import type { PackageForm } from './one-booking.types';

/** The form names the package that exists, and was not told that its own was made. */
export async function namesTheFirst(form: PackageForm) {
  const [first] = form.made;
  const said = () => screen.getByRole('alert');
  await waitFor(() => expect(said()).toHaveTextContent(earlierLine(first)));
  expect(() => form.told()).toThrow();
  expect(form.server.bookings()).toBe(1);
}

/** The first two presses sent one id and the third its own, for the second package. */
export async function thenItsOwn(form: PackageForm) {
  await waitFor(form.told);
  const [first, again, anew] = form.server.ids();
  expect(again).toBe(first);
  expect(anew).not.toBe(first);
  expect(form.server.bookings()).toBe(2);
}
