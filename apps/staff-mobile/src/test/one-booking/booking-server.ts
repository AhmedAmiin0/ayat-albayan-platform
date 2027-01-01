import { ApiError } from '@ab/mobile-kit';
import type { MockCall, SeenCall } from '@ab/testing/mock-call';
import { act } from '@testing-library/react-native';
import { z } from 'zod';
import type { BookingServer, BookingServerOptions, Fate, Reads } from './one-booking.types';

const sentId = z.object({ clientRequestId: z.uuid() });
const idOf = ({ body }: SeenCall): string => sentId.parse(body).clientRequestId;
const noAnswer = () => new TypeError('Network request failed');

/** Books every clientRequestId once and answers a known one with that booking, as the API does. */
export function bookingServer<TRow extends object>(
  mockApi: MockCall,
  { path, book, read, others }: BookingServerOptions<TRow>,
): BookingServer {
  const rows = new Map<string, TRow>();
  const fates: Fate[] = [];
  const held: (() => void)[] = [];
  let mode: Reads = 'now';
  /** The answer says whether an earlier send booked it, with the row as it is by then. */
  const save = (sent: SeenCall) => {
    const replayed = rows.has(idOf(sent));
    const row = rows.get(idOf(sent)) ?? book(sent);
    rows.set(idOf(sent), row);
    return () => ({ ...row, replayed });
  };
  const settle: Record<Fate, (sent: SeenCall) => unknown> = {
    answered: (sent) => save(sent)(),
    lost: (sent) => {
      save(sent);
      throw noAnswer();
    },
    refused: () => {
      throw new ApiError(500);
    },
    held: (sent) => {
      const wire = Promise.withResolvers<object>();
      const answer = save(sent);
      held.push(() => wire.resolve(answer()));
      return wire.promise;
    },
  };
  const shown: Record<Reads, () => readonly TRow[]> = {
    now: () => [...rows.values()],
    old: () => [],
    failing: () => {
      throw noAnswer();
    },
  };
  mockApi.onRead((request) => read(request, shown[mode]()));
  mockApi.onWrite((request) => {
    if (request.path === path) return settle[fates.shift() ?? 'answered'](request);
    shown[mode]();
    return others?.(request);
  });
  return {
    next: (...to) => void fates.push(...to),
    reads: (to) => {
      mode = to;
    },
    reading: () => mockApi.requests().filter((sent) => sent.path !== path).length,
    bookings: () => rows.size,
    ids: () =>
      mockApi
        .writes()
        .filter((sent) => sent.path === path)
        .map(idOf),
    answer: () => act(async () => held.shift()?.()),
  };
}
