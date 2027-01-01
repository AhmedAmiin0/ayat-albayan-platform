import type { StudentBalanceView } from '@ab/money';
import type { MockCall } from '@ab/testing/mock-call';
import { payment } from '@/payments/fixtures';

/**
 * Books every id once and answers a known one with the first payment, whatever the amount sent
 * with it now, as the server does. The answer to the first press is lost on its way.
 */
export function losingFirstAnswer(
  mockApi: MockCall,
  balance: (paid: number) => StudentBalanceView,
) {
  const booked = new Map<string, number>();
  const read = () => balance([...booked.values()].reduce((sum, amount) => sum + amount, 0));
  mockApi.onRead(read);
  mockApi.onWrite(({ body }) => {
    const { clientRequestId, amount } = body as { clientRequestId: string; amount: number };
    const known = booked.get(clientRequestId) ?? amount;
    booked.set(clientRequestId, known);
    if (mockApi.writes().length === 1) throw new TypeError('Network request failed');
    return payment({ amount: known });
  });
  return {
    bookings: () => [...booked.values()],
    /** The balance can be read again. */
    readAgain: () => mockApi.onRead(read),
  };
}
