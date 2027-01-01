import { waitFor } from '@testing-library/react-native';
import type { MoneyForm } from './one-booking.types';

/** The form was told, and all its presses sent one id that is booked once. */
export async function bookedOnce({ told, server }: MoneyForm, presses: number) {
  await waitFor(told);
  expect(server.ids()).toHaveLength(presses);
  expect(new Set(server.ids()).size).toBe(1);
  expect(server.bookings()).toBe(1);
}
